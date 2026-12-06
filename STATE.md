# ShajarDost — Site State (STATE.md)

Last updated: 2026-12-06 (Asia/Karachi) — v1.0.48 preview session

## LIVE (shajardost.com — Cloudflare Pages, direct wrangler deploy)
- Version: **v1.0.46** (logo + cache-bust ?v=2) — deploys: 904c634b (v1.0.45), 638c1cd4 (v1.0.46)
- Counter `/api/members`: **328** ready (updated 2026-12-02) — honest, sirf official register se
- GitHub par site NAHI ja rahi — deploy local repo → CF Pages (wrangler) hai

## PREVIEW (preview-phase1.shajardost-com.pages.dev — noindex)
- **v1.0.47 — /membership website signup** (cad637a8): 5-field form → /api/lead (tag
  "Membership Signup"), success screen + wa-first button HU-BA-HU, GF button + Official
  Register link, honeypot + 03-phone validation. TEST entry proof-shuda, counter 328 isolation.
- **v1.0.48 — Nav shuffle + DeraTalk option** (1f5fa607): About+Contact → More▾ dropdown;
  Green Scouts+Volunteer → main nav; success screen par "Ya DeraTalk par message karein"
  (page ke mojooda prefilled DeraTalk link ka reuse); mobile .btn wrap fix.
  14/14 checks + TEST entry (SD-8FCB, lead:1796583360234:57fa9fcb) + counter 328.

## PENDING
- **v1.0.47 + v1.0.48 LIVE deploy** — sirf owner ke lafzi "kro" par (repo dono ke sath
  tayyar; backup: scripts/backup-pre-v1048.tar.gz) — live par dono ek sath jayen ge
- **Brief 7 — Free Plants Public Demand Page (RECORDED, shuru nahi kiya)**: public list
  sirf "public ijazat = Haan" entries ki (naam/shehar/sooba/maqsad/type/tadad — phone/email
  kabhi public nahi), filters (category/type/sooba/shehar + search), categories form se
  HU-BA-HU (Maqsad: Ghar/School/Masjid-Madrasa/Qabristan/Park/Hospital/Deegar · Type:
  Saya-dar/Phal-dar/Phool walay/Aam poday/Deegar · Tadad: 1-10/11-50/51-100/100+ · Sooba:
  Punjab/Sindh/KPK/Balochistan/GB/AJK/Islamabad), data Free Plants Google Form se (Muse
  Register/KV export tareeqa report mein batana). NOTE: maujooda free-plants demand wall
  (demands.js approve/publish flow) se overlap check karna hoga. Apni alag preview cycle.
- Task B — Founding Wall: permission-wale SARAY naam (owner faisla hide ka khud kare ga)
- Task D — GitHub push: GITHUB_TOKEN expired (API 401) — naya token den, phir bundle se push
- Owner ke pass register update hone par /api/members ka KV key 'member:register' bhi update
  (abhi 328/2026-12-02 — brief mein 329/SD-M-00329 ka zikr tha; jhooti ginti nahi, import
  hone par counter khud aage barh jaye ga)

## IRON RULES (har session)
- Live deploy sirf lafzi "kro" par · indexed URLs kabhi na badlein · privacy kabhi leak na ho
  · lead ko kabhi pehla message nahi · jhooti ginti kabhi nahi · pattoki.pk kabhi na chherain
  · changelog append-only · naya number sirf 923333197977 (0336 kabhi nahi)
