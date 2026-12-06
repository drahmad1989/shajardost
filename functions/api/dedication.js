/* ShajarDost — /api/dedication  (v1.0.34 "Naam ke Sath Tree" + Dedication Wall)
 *
 * /dedicate-a-tree.html ka form yahan aata hai. Har submission ko:
 *   1. sequential public reference milta hai: SD-NAME-001, SD-NAME-002, ...
 *   2. LEADS_KV mein 'ded:<ms>:<rand>' key par poora record store hota hai
 *   3. ek lead record bhi banta hai (owner ke Leads Dashboard mein dikhta hai)
 *   4. sponsor ko Resend se ack email (fire-and-forget, RESEND_API_KEY ho to)
 * Team ko email Web3Forms se aata hai (front-end dual submit — site ka existing pattern).
 *
 * v1.0.34 — DEDICATION WALL (Owner ke faisla par, 7 sakht sharaait):
 *   - Auto-publish BILKUL nahi: har record par admin toggle (public_on) default OFF
 *   - Wall par sirf wo record jis par: payment CONFIRMED + planted (photo+GPS) +
 *     sponsor ki IJAZAT (public_consent) + admin ka ON — 4 shartein, endpoint khud check karta hai
 *   - Public sirf: pub_name, pub_type, pub_city, pub_plants, pub_month (+ pub_photo
 *     = wohi asli plantation photo jo sponsor ko bheji gayi). Phone/email/raqam/GPS/
 *     poori birth date KABHI nahi — whitelisted fields hi response mein jate hain
 *   - TEST records (test:true) wall/counter se hamesha bahar
 *   - Counter sirf PLANTED records ginata hai (leads nahi)
 *
 * Endpoints:
 *   GET  ?public=1        → wall items (whitelist) + planted counter (PUBLIC, no auth)
 *   GET   ?preview_test=1 → + test items (sirf verification ke liye)
 *   GET   (admin)         → sab records + stats
 *   POST                  → PUBLIC intake (honeypot + rate limit)
 *   PATCH (admin)         → {key, action:'payment-confirm'|'planted'|'proof-sent'|
 *                            'publish'|'unpublish'|'pubedit'|'notes'|'flag-test'|
 *                            'unflag-test', ...fields}
 *   DELETE ?key=ded:...   → remove (admin — test records ke liye)
 */

import { json, isAuthed, unauthorized } from '../lib/auth.js';

const CAP = { name: 120, whatsapp: 40, email: 200, type: 40, cert_name: 120, occasion_date: 40, cert_message: 500, package: 60, city: 60, source: 120, pub_name: 80, pub_type: 40, pub_city: 60, pub_plants: 20, pub_month: 40, pub_photo: 300, notes: 1000, gps: 120, tree_type: 80 };
const TYPES = ['Apne Naam', 'Walidain ke Naam', 'Marhoom ki Yaad', 'Birthday', 'Shaadi', 'Dost ko Gift'];
const PACKAGES = ['Starter Rs. 500', 'Growth Rs. 2,500', 'Legacy Rs. 10,000', 'Sadqah Jariyah Bundle Rs. 9,500'];
const PLANTS_BY_PKG = { 'Starter Rs. 500': '1', 'Growth Rs. 2,500': '1', 'Legacy Rs. 10,000': '1', 'Sadqah Jariyah Bundle Rs. 9,500': '10' };
const TYPE_LABELS = { 'Apne Naam': 'Apne Naam', 'Walidain ke Naam': 'Walidain', 'Marhoom ki Yaad': 'Yaad-e-Marhoom', 'Birthday': 'Birthday Tree', 'Shaadi': 'Shaadi', 'Dost ko Gift': 'Gift' };
const KRE = /^ded:[0-9]+:[a-f0-9]+$/;
const RATE_LIMIT_PER_HOUR = 20;

function clean(v, cap) {
  return String(v == null ? '' : v).trim().slice(0, cap);
}

function pkt(ms) {
  return new Date(ms + 5 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
}

function consented(v) {
  return v === true || v === 'on' || v === 'yes' || v === '1' || v === 1;
}

/* Phone-jaisi sequences public text se scrub (defence-in-depth) */
function scrub(t) {
  return String(t == null ? '' : t).replace(/(\+?\d[\d\s\-().]{7,}\d)/g, '[number hidden]');
}

function meta(d) {
  return {
    n: (d.name || '').slice(0, 60),
    ty: (d.dedication_type || '').slice(0, 40),
    s: d.status || 'new',
    t: d.created_ms || Date.now(),
    ref: d.ref || '',
    pub: d.public_on === true ? 1 : 0
  };
}

async function listAll(kv, prefix, cap) {
  const keys = [];
  let cursor;
  for (let page = 0; page < 10; page++) {
    const opts = { prefix, limit: 1000 };
    if (cursor) opts.cursor = cursor;
    const r = await kv.list(opts);
    for (const k of r.keys) keys.push(k.name);
    if (r.list_complete) break;
    cursor = r.cursor;
  }
  keys.sort();
  const slice = keys.slice(-cap);
  const vals = await Promise.all(slice.map(k => kv.get(k, 'json')));
  return vals.filter(Boolean);
}

/* SAKHT USOOL — 4 shartein, ek bhi poori na ho to wall par NAHI jata */
function wallEligible(d) {
  if (d.public_on !== true) return false;                       /* admin toggle ON? */
  if (d.public_consent !== true) return false;                  /* sponsor ki ijazat? */
  if (!String(d.payment || '').toLowerCase().includes('confirm')) return false; /* payment confirmed? */
  if (!d.planted_at) return false;                              /* asal mein laga (photo+GPS)? */
  if (!clean(d.pub_name, CAP.pub_name)) return false;           /* public naam set? */
  return true;
}

/* PUBLIC WHITELIST — in fields ke ilawa KUCH nahi jata */
function wallItem(d) {
  return {
    name: clean(d.pub_name, CAP.pub_name),
    type: clean(d.pub_type, CAP.pub_type) || clean(TYPE_LABELS[d.dedication_type] || '', CAP.pub_type),
    city: clean(d.pub_city, CAP.pub_city),
    plants: clean(d.pub_plants, CAP.pub_plants),
    month: clean(d.pub_month, CAP.pub_month),
    photo: clean(d.pub_photo, CAP.pub_photo)
    /* ref, whatsapp, email, package/raqam, occasion_date, gps, cert_message — PUBLIC MEIN KABHI NAHI */
  };
}

/* ===================== GET ===================== */
export async function onRequestGet({ request, env }) {
  if (!env.LEADS_KV) return json({ ok: false, error: 'KV_NOT_BOUND' }, 503);
  const url = new URL(request.url);

  /* PUBLIC wall — dedicate-a-tree.html ka "Recent Dedications" section isi se render hota hai */
  if (url.searchParams.get('public') === '1') {
    const all = await listAll(env.LEADS_KV, 'ded:', 1000);
    const withTest = url.searchParams.get('preview_test') === '1';
    const items = all
      .filter(d => (withTest ? d.test === true : d.test !== true) && wallEligible(d))
      .map(wallItem)
      .sort((a, b) => String(b.month || '').localeCompare(String(a.month || '')));
    /* Counter: sirf PLANTED naam-wale darakht (test records bahar, leads nahi) */
    const plantedNamed = all.filter(d => d.test !== true && d.planted_at).length;
    return json({ ok: true, items: items.slice(0, 200), planted_named: plantedNamed, generated_at: Date.now() });
  }

  if (!(await isAuthed(request, env))) return unauthorized();

  const key = url.searchParams.get('key');
  if (key) {
    if (!KRE.test(key)) return json({ ok: false, error: 'bad key' }, 400);
    const v = await env.LEADS_KV.get(key, 'json');
    if (!v) return json({ ok: false, error: 'not found' }, 404);
    return json({ ok: true, ded: v });
  }

  const all = await listAll(env.LEADS_KV, 'ded:', 1000);
  all.sort((a, b) => (b.created_ms || 0) - (a.created_ms || 0));
  const stats = { total: all.length, new: 0, 'payment-received': 0, planted: 0, 'proof-sent': 0, public_on: 0, consent: 0, test: 0 };
  for (const d of all) {
    if (stats[d.status] !== undefined) stats[d.status]++;
    if (d.public_on === true) stats.public_on++;
    if (d.public_consent === true) stats.consent++;
    if (d.test === true) stats.test++;
  }
  return json({ ok: true, deds: all, stats, generated_at: Date.now() });
}

/* ===================== POST (public intake) ===================== */
export async function onRequestPost({ request, env, context }) {
  if (!env.LEADS_KV) return json({ ok: false, error: 'KV_NOT_BOUND' }, 503);

  /* Soft rate limit — per IP per hour, fail-open */
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const hour = Math.floor(Date.now() / 3600000);
    const rk = 'rld:' + ip + ':' + hour;
    const cur = parseInt(await env.LEADS_KV.get(rk) || '0', 10);
    if (cur >= RATE_LIMIT_PER_HOUR) {
      return json({ ok: false, error: 'bohat zyada requests — thori dair baad koshish karein' }, 429);
    }
    await env.LEADS_KV.put(rk, String(cur + 1), { expirationTtl: 7200 });
  } catch (e) { /* fail-open */ }

  const ct = request.headers.get('Content-Type') || '';
  let d = {};
  if (ct.includes('application/json')) {
    try { d = await request.json(); } catch (e) { return json({ ok: false, error: 'bad json' }, 400); }
  } else {
    try {
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) d[k] = v;
    } catch (e) { return json({ ok: false, error: 'bad form' }, 400); }
  }

  /* Honeypot — bots fill hidden fields; humans never see them */
  if (clean(d.botcheck, 10) || clean(d.website, 10) || clean(d._hp, 10)) {
    return json({ ok: true, ref: 'SD-NAME-000' }); /* pretend success, store nothing */
  }

  const name = clean(d.name, CAP.name);
  const whatsapp = clean(d.whatsapp || d.phone, CAP.whatsapp);
  const email = clean(d.email, CAP.email);
  const type = clean(d.dedication_type, CAP.type);
  const certName = clean(d.cert_name, CAP.cert_name);
  const occasionDate = clean(d.occasion_date, CAP.occasion_date);
  const certMessage = clean(d.cert_message, CAP.cert_message);
  const pkg = clean(d.package, CAP.package);
  const city = clean(d.city, CAP.city);                            /* v1.0.34 — wall par shehar */
  const consent = consented(d.public_consent);                     /* v1.0.34 — ijazat (default FALSE) */

  if (!name) return json({ ok: false, error: 'sponsor ka naam zaroori hai' }, 400);
  if (!whatsapp || whatsapp.replace(/\D/g, '').length < 7) return json({ ok: false, error: 'WhatsApp number theek likhein' }, 400);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'email theek likhein' }, 400);
  if (!TYPES.includes(type)) return json({ ok: false, error: 'dedication ki type chunein' }, 400);
  if (!certName) return json({ ok: false, error: 'certificate par likha jane wala naam zaroori hai' }, 400);
  if (!PACKAGES.includes(pkg)) return json({ ok: false, error: 'package chunein' }, 400);

  /* Source page */
  let source = clean(d._source, CAP.source);
  if (!source) {
    const ref = request.headers.get('Referer') || '';
    try { source = new URL(ref).pathname; } catch (e) { source = ''; }
  }

  /* Sequential reference: SD-NAME-001 se aage */
  const nowMs = Date.now();
  let n = 0;
  try {
    n = parseInt(await env.LEADS_KV.get('dedication:counter') || '0', 10) || 0;
    n += 1;
    await env.LEADS_KV.put('dedication:counter', String(n));
  } catch (e) {
    /* counter fail → timestamp fallback (ref unique rahega) */
    n = nowMs % 100000;
  }
  const ref = 'SD-NAME-' + String(n).padStart(3, '0');

  const created = pkt(nowMs);
  const rnd = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');

  /* Full dedication record (source of truth for certificate/proof work) */
  const ded = {
    key: 'ded:' + nowMs + ':' + rnd,
    ref,
    created_ms: nowMs,
    created_at: created, /* Pakistan time (UTC+5) */
    name,
    whatsapp,
    email,
    city,
    dedication_type: type,
    cert_name: certName,
    occasion_date: occasionDate,
    cert_message: certMessage,
    package: pkg,
    public_consent: consent,   /* sponsor ki ijazat — default false (checkbox unchecked) */
    public_on: false,          /* admin toggle — default OFF (auto-publish bilkul nahi) */
    pub_name: '', pub_type: '', pub_city: '', pub_plants: '', pub_month: '', pub_photo: '',
    test: false,
    status: 'new',             /* new → payment-received → planted → proof-sent */
    payment: '',
    planted_at: '',
    gps: '',
    tree_type: '',
    notes: '',
    source,
    history: [{ t: nowMs, a: 'created', d: (source || 'site') + (consent ? ' | ijazat: HAAN' : ' | ijazat: nahi') }]
  };

  try {
    await env.LEADS_KV.put(ded.key, JSON.stringify(ded), { metadata: meta(ded) });
  } catch (e) {
    return json({ ok: false, error: 'storage failed' }, 500);
  }

  /* Lead record — owner ke Leads Dashboard (admin) mein "Naam Dedication" par
   * nazar aata hai + follow-up engine (Day 1 call) usi tarah chalta hai.
   * Fail-open: lead record fail ho to bhi dedication record safe hai. */
  try {
    const lRnd = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');
    const lKey = 'lead:' + nowMs + ':' + lRnd;
    const DAY = 86400000;
    const lead = {
      key: lKey,
      created_ms: nowMs,
      created_at: created,
      name,
      phone: whatsapp,
      email,
      subject: 'Tree Dedication Lead — ' + ref,
      interest: 'Naam Dedication — ' + ref,
      message: '[' + ref + '] Type: ' + type + ' | Certificate naam: ' + certName
        + (city ? ' | Shehar: ' + city : '')
        + (occasionDate ? ' | Munasbat: ' + occasionDate : '')
        + (certMessage ? ' | Paigham: ' + certMessage : '')
        + ' | Package: ' + pkg
        + ' | Website ijazat: ' + (consent ? 'HAAN' : 'nahi')
        + ' | Status: form submit — payment ka intezar',
      source: source || '/dedicate-a-tree',
      user_agent: clean(request.headers.get('User-Agent'), 300),
      status: 'new',
      notes: '',
      next_action_at: nowMs + DAY,
      next_action_type: 'call',
      last_contact_at: null,
      followup_count: 0,
      closed_reason: '',
      history: [{ t: nowMs, a: 'created', d: 'dedication: ' + ref + ' (' + (source || 'site') + ')' }]
    };
    await env.LEADS_KV.put(lKey, JSON.stringify(lead), {
      metadata: { n: name.slice(0, 60), p: whatsapp.slice(0, 30), i: ('Naam Dedication — ' + ref).slice(0, 40), s: 'new', t: nowMs, na: lead.next_action_at }
    });
  } catch (e) { /* fail-open */ }

  /* Sponsor ack email (Resend) — fire-and-forget. 24h promise hi (/donate ka
   * existing waada); 7-din proof waada ABHI nahi (owner confirmation pending). */
  if (email && env.RESEND_API_KEY && context && context.waitUntil) {
    context.waitUntil(sendAck(env, { name, email, ref, type, certName, pkg }).catch(function () { }));
  }

  return json({ ok: true, ref, id: ded.key });
}

/* ===================== PATCH (admin actions) ===================== */
export async function onRequestPatch({ request, env }) {
  if (!(await isAuthed(request, env))) return unauthorized();
  if (!env.LEADS_KV) return json({ ok: false, error: 'KV_NOT_BOUND' }, 503);

  const b = await request.json().catch(() => ({}));
  const key = b.key || '';
  if (!KRE.test(key)) return json({ ok: false, error: 'bad key' }, 400);
  const d = await env.LEADS_KV.get(key, 'json');
  if (!d) return json({ ok: false, error: 'not found' }, 404);

  if (!Array.isArray(d.history)) d.history = [];
  function hist(a, dd) {
    d.history.push({ t: Date.now(), a, d: String(dd || '').slice(0, 200) });
    if (d.history.length > 100) d.history = d.history.slice(-100);
  }

  const nowMs = Date.now();
  let changed = false;
  let msg = '';

  switch (b.action) {
    case 'payment-confirm': {
      d.payment = 'confirmed';
      if (d.status === 'new') d.status = 'payment-received';
      hist('payment-confirm', 'Payment CONFIRMED');
      msg = 'Payment confirmed mark ho gayi';
      changed = true;
      break;
    }
    case 'planted': {
      const when = clean(b.planted_at, 40) || pkt(nowMs).slice(0, 10);
      d.planted_at = when;
      d.gps = clean(b.gps, CAP.gps);
      d.tree_type = clean(b.tree_type, CAP.tree_type);
      d.status = 'planted';
      /* pub defaults auto-set — admin publish ke waqt sirf confirm/edit kare */
      if (!d.pub_name) d.pub_name = d.cert_name;
      if (!d.pub_type) d.pub_type = TYPE_LABELS[d.dedication_type] || d.dedication_type;
      if (!d.pub_city) d.pub_city = d.city || '';
      if (!d.pub_plants) d.pub_plants = PLANTS_BY_PKG[d.package] || '1';
      if (!d.pub_month) d.pub_month = new Date(nowMs + 5 * 3600000).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '');
      hist('planted', 'Planted — GPS: ' + (d.gps || '(abhi khali)') + ' | tree: ' + (d.tree_type || '(?)'));
      msg = 'Planted mark ho gaya — ab proof bhejein aur chahen to publish karein';
      changed = true;
      break;
    }
    case 'proof-sent': {
      d.status = 'proof-sent';
      hist('proof-sent', 'Proof (photo+GPS+certificate) sponsor ko bhej diya');
      msg = 'Proof-sent mark ho gaya';
      changed = true;
      break;
    }
    case 'publish': {
      /* Publish se pehle SAB shartein endpoint khud check karta hai — UI galti bhi maaf */
      if (d.test !== true) {
        if (d.public_consent !== true) return json({ ok: false, error: 'IJAZAT nahi hai — sponsor ne website par public karne ki ijazat nahi di. Pehle WhatsApp par ijazat lein.' }, 400);
        if (!String(d.payment || '').toLowerCase().includes('confirm')) return json({ ok: false, error: 'Payment abhi CONFIRM nahi hui — pehle payment-confirm karein' }, 400);
        if (!d.planted_at) return json({ ok: false, error: 'Tree abhi PLANTED nahi — pehle planted mark karein (photo+GPS ke sath)' }, 400);
      }
      const pn = clean(b.pub_name, CAP.pub_name) || d.pub_name;
      if (!pn) return json({ ok: false, error: 'Public naam zaroori hai' }, 400);
      d.pub_name = pn;
      if (b.pub_type !== undefined) d.pub_type = clean(b.pub_type, CAP.pub_type);
      if (b.pub_city !== undefined) d.pub_city = clean(b.pub_city, CAP.pub_city);
      if (b.pub_plants !== undefined) d.pub_plants = clean(b.pub_plants, CAP.pub_plants);
      if (b.pub_month !== undefined) d.pub_month = clean(b.pub_month, CAP.pub_month);
      if (b.pub_photo !== undefined) d.pub_photo = clean(b.pub_photo, CAP.pub_photo);
      if (!d.pub_type) d.pub_type = TYPE_LABELS[d.dedication_type] || d.dedication_type;
      if (!d.pub_plants) d.pub_plants = PLANTS_BY_PKG[d.package] || '1';
      d.public_on = true;
      hist('publish', 'WALL PAR PUBLIC — naam: ' + d.pub_name + (d.test === true ? ' (TEST — public wall par nahi aata)' : ''));
      msg = d.test === true ? 'Test record ON (ye wall par NAHI aata — test flag hai)' : 'Wall par PUBLIC ho gaya';
      changed = true;
      break;
    }
    case 'unpublish': {
      if (d.public_on !== false) {
        d.public_on = false;
        hist('unpublish', 'Wall se HATAYA gaya (one-click unpublish)');
        msg = 'Wall se hata diya gaya';
        changed = true;
      }
      break;
    }
    case 'pubedit': {
      for (const f of ['pub_name', 'pub_type', 'pub_city', 'pub_plants', 'pub_month', 'pub_photo']) {
        if (b[f] !== undefined) {
          const v = clean(b[f], CAP[f] || 100);
          if ((d[f] || '') !== v) { d[f] = v; hist('pubedit', f + ' update'); changed = true; }
        }
      }
      msg = 'Public fields update ho gaye';
      break;
    }
    case 'notes': {
      d.notes = clean(b.notes, CAP.notes);
      hist('notes', 'Admin note');
      msg = 'Note save ho gaya';
      changed = true;
      break;
    }
    case 'flag-test': {
      d.test = true;
      d.public_on = false; /* test record wall par kabhi nahi */
      hist('flag-test', 'TEST flag — wall/counter se bahar');
      msg = 'TEST flag laga — ye record wall par NAHI aata';
      changed = true;
      break;
    }
    case 'unflag-test': {
      d.test = false;
      hist('unflag-test', 'TEST flag hataya');
      msg = 'TEST flag hat gaya — ab asli record ki tarah process karein';
      changed = true;
      break;
    }
    default:
      return json({ ok: false, error: 'unknown action' }, 400);
  }

  if (changed) await env.LEADS_KV.put(key, JSON.stringify(d), { metadata: meta(d) });
  return json({ ok: true, ded: d, msg });
}

/* ===================== DELETE (admin) ===================== */
export async function onRequestDelete({ request, env }) {
  if (!(await isAuthed(request, env))) return unauthorized();
  if (!env.LEADS_KV) return json({ ok: false, error: 'KV_NOT_BOUND' }, 503);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!KRE.test(key)) return json({ ok: false, error: 'bad key' }, 400);
  await env.LEADS_KV.delete(key);
  return json({ ok: true });
}

async function sendAck(env, x) {
  const from = env.ACK_FROM || 'ShajarDost <no-reply@shajardost.com>';
  const nm = x.name ? x.name.split(' ')[0] : '';
  const html = '<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e8e5e0;border-radius:12px;overflow:hidden">'
    + '<div style="background:#1b4332;color:#fff;padding:18px 22px"><b style="font-size:17px">\uD83C\uDF31 ShajarDost</b><div style="font-size:12px;opacity:.85">shajardost.com \u2014 Plant Trees in Pakistan</div></div>'
    + '<div style="padding:22px;color:#1a1a1a;font-size:14px;line-height:1.7">'
    + '<p>Assalam-o-Alaikum' + (nm ? ' <b>' + nm + '</b>' : '') + ',</p>'
    + '<p>Aap ki tree dedication request hum tak pohanch gayi hai. <b>24 ghantay ke andar</b> payment confirmation ke liye hamari team aap se rabta karegi (In Sha Allah).</p>'
    + '<p style="background:#fef9e7;border:1px solid #f0dc9a;border-radius:8px;padding:10px 14px"><b>Aap ka reference:</b> ' + x.ref + '<br>'
    + '<b>Dedication:</b> ' + x.type + ' | <b>Certificate naam:</b> ' + x.certName + '<br><b>Package:</b> ' + x.pkg + '</p>'
    + '<p><b>Agla qadam:</b> Payment JS Bank transfer ya Zindigi app se karein (Account Title <b>M Ahmad</b>, Number <b>0333-3197977</b>) \u2014 phir receipt WhatsApp/call par bhejein: <b><a href="tel:03333197977" style="color:#2d6a4f">0333-3197977</a></b>.</p>'
    + '<p>Plantation ke baad aap ko naam ke tag wali asli photo, tree ki GPS location aur digital certificate WhatsApp par mile gi.</p>'
    + '<p style="margin-top:16px">Foran rabta karna ho to call karein: <b><a href="tel:03333197977" style="color:#2d6a4f">0333-3197977</a></b></p>'
    + '<p style="color:#7a7872;font-size:12.5px;margin-top:18px">Shukriya \u2014 aap ke naam ka ek aur ped Pakistan ko sabz banata hai.</p>'
    + '</div></div>';
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: from,
      to: [x.email],
      subject: 'Dedication request mil gayi [' + x.ref + '] \u2014 ShajarDost',
      html: html
    })
  });
}
