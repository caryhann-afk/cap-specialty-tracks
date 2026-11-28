// Cloudflare Pages Function: stores one sync record per sync code in Workers KV.
// Needs a KV namespace bound to this Pages project with the variable name SYNC.
//   GET  /api/sync/<code>  -> { data: { members, deleted }, updated }
//   PUT  /api/sync/<code>  body { members, deleted }
const CODE = /^[A-HJKMNP-Z2-9]{20}$/;
const MAX = 10 * 1024 * 1024;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function onRequest({ request, env, params }) {
  const code = String(params.key || '');
  if (!CODE.test(code)) return json({ error: 'That is not a valid sync code.' }, 400);
  if (!env.SYNC) return json({ error: 'Sync storage isn’t set up yet (KV binding SYNC is missing).' }, 503);
  const key = 'tracks:' + code;

  if (request.method === 'GET') {
    const v = await env.SYNC.get(key);
    if (v === null) return json({ error: 'not found' }, 404);
    return new Response(v, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  if (request.method === 'PUT') {
    const body = await request.text();
    if (body.length > MAX) return json({ error: 'Records are too large to sync.' }, 413);
    let d; try { d = JSON.parse(body); } catch (e) { return json({ error: 'Bad data.' }, 400); }
    if (!d || typeof d.members !== 'object' || Array.isArray(d.members)) return json({ error: 'Bad data.' }, 400);
    const updated = Date.now();
    await env.SYNC.put(key, JSON.stringify({ data: { members: d.members, deleted: d.deleted || {} }, updated }));
    return json({ ok: true, updated });
  }
  return json({ error: 'Method not allowed.' }, 405);
}
