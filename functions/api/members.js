/* ShajarDost — /api/members  (v1.0.36 Membership — Founding 1,000)
 *
 * READ-ONLY public endpoint. Koi intake NAHI — registration sirf official Google Form
 * par hoti hai (Muse ka membership register). Ye endpoint sirf wo data dikhata hai jo
 * register se LEADS_KV key 'member:register' mein likha jata hai.
 *
 * Data source (schema):
 *   { "total": <number>, "updated": "YYYY-MM-DD", "wall": [ {m, name, city, joined} ] }
 *   - total  = register ke asli members ki ginti (jaisi Sheet mein hai waisi hi)
 *   - wall   = SIRF ijazat (consent) wale members ke naam — import wala filter kar ke likhta hai
 *   - defence-in-depth: endpoint bhi sirf whitelisted fields (m/name/city/joined) hi bahar bhejta hai
 *
 * Response:
 *   - key mojood nahi / total number nahi → { ok:true, ready:false }
 *     (page par tab "Founding 1,000 — registration jaari hai" fallback text rehta hai)
 *   - key mojood → { ok:true, ready:true, total, updated, wall:[...] }
 *
 * Jhooti ginti mumkin hi nahi: jo number key mein hai wahi number site par dikhta hai.
 * Cache: no-store — register update hote hi counter naya number dikha deta hai.
 */

const WALL_FIELDS = ['m', 'name', 'city', 'joined'];
const JH = { 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' };

export async function onRequestGet({ env }) {
  if (!env.LEADS_KV) return new Response(JSON.stringify({ ok: false, error: 'KV_NOT_BOUND' }), { status: 503, headers: JH });
  let reg = null;
  try { reg = await env.LEADS_KV.get('member:register', 'json'); } catch (e) { reg = null; }
  if (!reg || typeof reg.total !== 'number' || !isFinite(reg.total)) {
    return new Response(JSON.stringify({ ok: true, ready: false }), { headers: JH });
  }
  const wall = Array.isArray(reg.wall) ? reg.wall
    .filter((w) => w && w.name && String(w.name).trim().length)
    .slice(0, 1000)
    .map((w) => {
      const o = {};
      for (const f of WALL_FIELDS) {
        if (w[f] != null && String(w[f]).trim().length) o[f] = String(w[f]).trim().slice(0, 80);
      }
      return o;
    }) : [];
  return new Response(JSON.stringify({
    ok: true,
    ready: true,
    total: reg.total,
    updated: String(reg.updated || '').slice(0, 40),
    wall
  }), { headers: JH });
}
