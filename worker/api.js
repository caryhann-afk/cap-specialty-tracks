// Specialty Tracks API — member records stored in Workers KV (binding SYNC).
//   Members sign in with their CAPID and see only their own record.
//   Admins sign in with their CAPID + the admin code and see and edit everyone.
// KV keys:  m:<capid> member record   idx  roster index   cfg:secret  token signing key   cfg:admin  changed admin code
const DEFAULT_CODE_HASH = '787d50044ff324ff86f0fe38f85766d664f1298e5863e958aec857d7108eee6e';   // SHA-256 of the original admin code (until an admin changes it)
const FIRST_ADMIN = '776705';   // owner: can always use admin sync; adds the others in the app
const BUILT_IN_ADMINS = [FIRST_ADMIN, '524438', '775660'];   // Capt Nathaniel J. Wilkie, Squadron Commander; 1st Lt Lawrence G. Wilkes, Education Officer
const ITER = 20000;   // admin code hashing
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DOC = 3 * 1024 * 1024;

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const err = (msg, status = 400) => json({ error: msg }, status);
const cleanId = s => String(s || '').replace(/\D/g, '').slice(0, 9);

async function pwHash(password, saltB64) {
  const salt = saltB64 ? unb64u(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  return { salt: b64u(salt), hash: b64u(bits) };
}
async function secret(env) {
  let s = await env.SYNC.get('cfg:secret');
  if (!s) { s = b64u(crypto.getRandomValues(new Uint8Array(32))); await env.SYNC.put('cfg:secret', s); }
  return s;
}
async function hmac(env, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(await secret(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
async function adminCfg(env) { return (await getJ(env, 'cfg:admin')) || { v: 1 }; }
async function adminList(env) { const a = await getJ(env, 'cfg:admins'); return Array.from(new Set(BUILT_IN_ADMINS.concat(Array.isArray(a) ? a : []))); }
async function codeOk(env, code) {
  code = String(code || '').trim().toUpperCase();
  const c = await adminCfg(env);
  if (c.hash) return (await pwHash(code, c.salt)).hash === c.hash;
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(code))) === DEFAULT_CODE_HASH;
}
async function makeToken(env, capid, role) {
  const p = { c: capid, r: role, e: Date.now() + 120 * 864e5 };
  if (role === 'admin') p.v = (await adminCfg(env)).v;
  const body = b64u(enc.encode(JSON.stringify(p)));
  return body + '.' + await hmac(env, body);
}
async function authUser(request, env) {
  const h = request.headers.get('authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [body, sig] = t.split('.');
  if (!body || !sig || sig !== await hmac(env, body)) return null;
  let p; try { p = JSON.parse(new TextDecoder().decode(unb64u(body))); } catch (e) { return null; }
  if (!p.e || p.e < Date.now()) return null;
  if (p.r === 'admin' && (p.v !== (await adminCfg(env)).v || (await adminList(env)).indexOf(p.c) < 0)) return null;    // code changed or no longer an admin
  if (!(await env.SYNC.get('m:' + p.c))) return null;                      // member was removed
  return { capid: p.c, role: p.r === 'admin' ? 'admin' : 'member' };
}
const getJ = async (env, k) => { const v = await env.SYNC.get(k); return v ? JSON.parse(v) : null; };
const putJ = (env, k, v) => env.SYNC.put(k, JSON.stringify(v));
const pubUser = (d, role) => ({ capid: d.capid, first: d.first || '', last: d.last || '', grade: d.grade || '', role });

async function indexSet(env, capid, entry) {
  const idx = (await getJ(env, 'idx')) || {};
  if (entry) idx[capid] = Object.assign({}, idx[capid], entry); else delete idx[capid];
  await putJ(env, 'idx', idx);
  return idx;
}
function applyOps(doc, ops) {
  for (const op of ops) {
    const p = op.p;
    if (!Array.isArray(p) || p.some(k => typeof k !== 'string' || BAD_KEYS.has(k))) throw new Error('bad path');
    if (!p.length) { if (op.d) throw new Error('bad op'); doc = op.v; continue; }
    let o = doc;
    for (let i = 0; i < p.length - 1; i++) { if (typeof o[p[i]] !== 'object' || o[p[i]] === null || Array.isArray(o[p[i]])) o[p[i]] = {}; o = o[p[i]]; }
    const k = p[p.length - 1];
    if (op.d) delete o[k]; else o[k] = op.v;
  }
  return doc;
}
const canSee = (u, capid) => u.role === 'admin' || u.capid === capid;
const newDoc = (capid, f) => ({ id: capid, capid, last: f.last || '', first: f.first || '', mi: f.mi || '', grade: f.grade || '', charter: f.charter || '', ini: '', pd: {}, quals: [], tracks: {}, sel: [] });

export async function handleApi(request, env, path) {
  if (!env.SYNC) return err('Storage isn’t set up yet (KV binding SYNC is missing).', 503);
  const method = request.method;
  const body = async () => { try { return await request.json(); } catch (e) { return {}; } };
  const seg = path.split('/').filter(Boolean);   // e.g. ['members','776705']

  // ---- sign in: CAPID only for members; CAPID + admin code for admins. Unknown CAPID: give first/last name to create the record.
  if (seg[0] === 'login' && method === 'POST') {
    const b = await body(), capid = cleanId(b.capid);
    if (!capid) return err('Enter your CAPID.');
    const admin = !!String(b.code || '').trim();
    if (admin && !(await codeOk(env, b.code))) return err('That admin sync code isn\u2019t right.', 403);
    if (admin && (await adminList(env)).indexOf(capid) < 0) return err('Admin sync is only for the squadron\u2019s admins. Ask an admin to add your CAPID to the admin list.', 403);
    let d = await getJ(env, 'm:' + capid);
    if (!d) {
      if (!b.first || !b.last) return json({ needName: true }, 404);
      d = newDoc(capid, { first: String(b.first).trim(), last: String(b.last).trim(), grade: b.grade || '' });
      await putJ(env, 'm:' + capid, d);
      await indexSet(env, capid, { first: d.first, last: d.last, grade: d.grade });
    }
    const role = admin ? 'admin' : 'member';
    return json({ token: await makeToken(env, capid, role), user: pubUser(d, role) });
  }

  const me = await authUser(request, env);
  if (!me) return err('Please sign in again.', 401);

  if (seg[0] === 'admins') {
    if (me.role !== 'admin') return err('Only admins can do that.', 403);
    if (method === 'GET') return json({ admins: await adminList(env) });
    if (method === 'POST') {
      const b = await body(); let list = (Array.isArray(b.admins) ? b.admins : []).map(cleanId).filter(Boolean);
      if (list.indexOf(FIRST_ADMIN) < 0) list.unshift(FIRST_ADMIN);
      list = Array.from(new Set(list)).slice(0, 10);
      await putJ(env, 'cfg:admins', list);
      return json({ admins: list });
    }
  }
  if (seg[0] === 'admincode' && method === 'POST') {
    if (me.role !== 'admin') return err('Only admins can do that.', 403);
    const b = await body(), next = String(b.next || '').trim().toUpperCase();
    if (next.length < 8) return err('The admin code needs at least 8 characters.');
    const c = await adminCfg(env), h = await pwHash(next);
    await putJ(env, 'cfg:admin', { v: (c.v || 1) + 1, salt: h.salt, hash: h.hash });
    return json({ token: await makeToken(env, me.capid, 'admin') });
  }

  // ---- member records
  if (seg[0] === 'members') {
    const capid = cleanId(seg[1]);
    if (!capid && method === 'GET') {
      if (me.role !== 'admin') { const d = await getJ(env, 'm:' + me.capid); return json({ members: d ? [d] : [], roster: {} }); }
      const idx = (await getJ(env, 'idx')) || {};
      const docs = (await Promise.all(Object.keys(idx).map(c => getJ(env, 'm:' + c)))).filter(Boolean);
      return json({ members: docs, roster: idx });
    }
    if (!capid || !canSee(me, capid)) return err('You can only see your own record.', 403);
    if (method === 'GET') { const d = await getJ(env, 'm:' + capid); return d ? json({ member: d }) : err('No record for that CAPID.', 404); }
    if (method === 'PATCH') {
      const b = await body(); if (!Array.isArray(b.ops)) return err('Bad data.');
      let d = (await getJ(env, 'm:' + capid)) || newDoc(capid, {});
      try { d = applyOps(d, b.ops); } catch (e) { return err('Bad data.'); }
      d.id = capid; d.capid = capid; d.updatedAt = Date.now(); d.updatedBy = me.capid; d.rev = (d.rev || 0) + 1;
      const s = JSON.stringify(d); if (s.length > MAX_DOC) return err('This record is too large to save.', 413);
      await env.SYNC.put('m:' + capid, s);
      if (me.role === 'admin' || me.capid === capid) {
        const idx = (await getJ(env, 'idx')) || {}, cur = idx[capid] || {};
        if (cur.first !== d.first || cur.last !== d.last || cur.grade !== d.grade || !idx[capid]) await indexSet(env, capid, { first: d.first, last: d.last, grade: d.grade });
      }
      return json({ member: d });
    }
  }

  // ---- adding / removing members (admins only)
  if (seg[0] === 'users') {
    if (me.role !== 'admin') return err('Only admins can do that.', 403);
    if (method === 'POST') {
      const b = await body(), capid = cleanId(b.capid);
      if (!capid || !b.first || !b.last) return err('Enter the member\u2019s CAPID and first and last name.');
      let d = await getJ(env, 'm:' + capid);
      if (d) return err('That CAPID is already on the roster.', 409);
      d = newDoc(capid, { first: String(b.first).trim(), last: String(b.last).trim(), grade: b.grade || '' });
      await putJ(env, 'm:' + capid, d);
      await indexSet(env, capid, { first: d.first, last: d.last, grade: d.grade });
      return json({ member: d });
    }
    const capid = cleanId(seg[1]);
    if (method === 'DELETE' && capid) {
      if (capid === me.capid) return err('You can\u2019t remove your own record.');
      await env.SYNC.delete('m:' + capid); await indexSet(env, capid, null);
      return json({ ok: true });
    }
  }
  return err('Not found.', 404);
}
