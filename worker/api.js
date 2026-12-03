// Specialty Tracks API — accounts, roles and member records stored in Workers KV (binding SYNC).
//   Admins see and edit every member; members see and edit only their own record.
// KV keys:  u:<capid> account   m:<capid> member record   idx  roster index   cfg:secret  token signing key
const SETUP_HASH = '787d50044ff324ff86f0fe38f85766d664f1298e5863e958aec857d7108eee6e';   // SHA-256 of the one-time setup code (lets the first admin create an account)
const ITER = 20000;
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
async function makeToken(env, u) {
  const body = b64u(enc.encode(JSON.stringify({ c: u.capid, v: u.ver || 1, e: Date.now() + 120 * 864e5 })));
  return body + '.' + await hmac(env, body);
}
async function authUser(request, env) {
  const h = request.headers.get('authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [body, sig] = t.split('.');
  if (!body || !sig || sig !== await hmac(env, body)) return null;
  let p; try { p = JSON.parse(new TextDecoder().decode(unb64u(body))); } catch (e) { return null; }
  if (!p.e || p.e < Date.now()) return null;
  const u = await getJ(env, 'u:' + p.c);
  if (!u || (u.ver || 1) !== p.v || u.disabled) return null;
  return u;
}
const getJ = async (env, k) => { const v = await env.SYNC.get(k); return v ? JSON.parse(v) : null; };
const putJ = (env, k, v) => env.SYNC.put(k, JSON.stringify(v));
const pubUser = u => ({ capid: u.capid, first: u.first || '', last: u.last || '', grade: u.grade || '', role: u.role });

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

  // ---- one-time setup: create (or reset) an admin account with the setup code
  if (seg[0] === 'setup' && method === 'POST') {
    const b = await body();
    if (hex(await crypto.subtle.digest('SHA-256', enc.encode(String(b.code || '').trim().toUpperCase()))) !== SETUP_HASH) return err('That setup code isn’t right.', 403);
    const capid = cleanId(b.capid);
    if (!capid || String(b.password || '').length < 8 || !b.first || !b.last) return err('Enter your CAPID, first and last name, and a password of at least 8 characters.');
    const old = await getJ(env, 'u:' + capid);
    const u = Object.assign({}, old, { capid, first: b.first.trim(), last: b.last.trim(), grade: b.grade || (old && old.grade) || '', role: 'admin', ver: ((old && old.ver) || 0) + 1 }, await pwHash(String(b.password)));
    await putJ(env, 'u:' + capid, u);
    if (!(await env.SYNC.get('m:' + capid))) await putJ(env, 'm:' + capid, newDoc(capid, u));
    await indexSet(env, capid, { first: u.first, last: u.last, grade: u.grade, role: 'admin', login: true });
    return json({ token: await makeToken(env, u), user: pubUser(u) });
  }
  // ---- sign in
  if (seg[0] === 'login' && method === 'POST') {
    const b = await body(), capid = cleanId(b.capid);
    const u = capid && await getJ(env, 'u:' + capid);
    if (!u || u.disabled) return err('CAPID or password is wrong.', 401);
    const h = await pwHash(String(b.password || ''), u.salt);
    if (h.hash !== u.hash) return err('CAPID or password is wrong.', 401);
    return json({ token: await makeToken(env, u), user: pubUser(u), mustChange: !!u.temp });
  }

  const me = await authUser(request, env);
  if (!me) return err('Please sign in again.', 401);

  if (seg[0] === 'me' && method === 'GET') return json({ user: pubUser(me), mustChange: !!me.temp });
  if (seg[0] === 'password' && method === 'POST') {
    const b = await body();
    if (String(b.next || '').length < 8) return err('The new password needs at least 8 characters.');
    if ((await pwHash(String(b.current || ''), me.salt)).hash !== me.hash) return err('Your current password isn’t right.', 403);
    const u = Object.assign({}, me, await pwHash(String(b.next)), { ver: (me.ver || 1) + 1, temp: false });
    await putJ(env, 'u:' + me.capid, u);
    return json({ token: await makeToken(env, u), user: pubUser(u) });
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
      d.id = capid; d.capid = capid; d.updatedAt = Date.now(); d.updatedBy = me.capid;
      const s = JSON.stringify(d); if (s.length > MAX_DOC) return err('This record is too large to save.', 413);
      await env.SYNC.put('m:' + capid, s);
      if (me.role === 'admin' || me.capid === capid) {
        const idx = (await getJ(env, 'idx')) || {}, cur = idx[capid] || {};
        if (cur.first !== d.first || cur.last !== d.last || cur.grade !== d.grade || !idx[capid]) await indexSet(env, capid, { first: d.first, last: d.last, grade: d.grade });
      }
      return json({ member: d });
    }
  }

  // ---- accounts (admins only)
  if (seg[0] === 'users') {
    if (me.role !== 'admin') return err('Only admins can do that.', 403);
    if (method === 'GET') return json({ roster: (await getJ(env, 'idx')) || {} });
    if (method === 'POST') {
      const b = await body(), capid = cleanId(b.capid);
      if (!capid || !b.first || !b.last) return err('Enter the member’s CAPID and first and last name.');
      const old = await getJ(env, 'u:' + capid);
      const u = Object.assign({}, old, { capid, first: b.first.trim(), last: b.last.trim(), grade: b.grade || (old && old.grade) || '', role: b.role === 'admin' ? 'admin' : 'member', disabled: false });
      if (b.password) {
        if (String(b.password).length < 8) return err('The temporary password needs at least 8 characters.');
        Object.assign(u, await pwHash(String(b.password)), { ver: ((old && old.ver) || 0) + 1, temp: true });
      } else if (!old) return err('Set a temporary password for the new account.');
      await putJ(env, 'u:' + capid, u);
      let d = await getJ(env, 'm:' + capid);
      if (!d) { d = newDoc(capid, u); await putJ(env, 'm:' + capid, d); }
      await indexSet(env, capid, { first: u.first, last: u.last, grade: u.grade, role: u.role, login: true });
      return json({ user: pubUser(u), member: d });
    }
    const capid = cleanId(seg[1]);
    if (method === 'DELETE' && capid) {
      if (capid === me.capid) return err('You can’t remove your own account.');
      await env.SYNC.delete('u:' + capid); await env.SYNC.delete('m:' + capid); await indexSet(env, capid, null);
      return json({ ok: true });
    }
  }
  return err('Not found.', 404);
}
