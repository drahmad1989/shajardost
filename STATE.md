# ShajarDost — Site State (STATE.md)

Last updated: 2026-12-06 (Asia/Karachi) — v1.0.47 preview session

## LIVE (shajardost.com — Cloudflare Pages, direct wrangler deploy)
- Version: **v1.0.46** (logo + cache-bust ?v=2) — deploys: 904c634b (v1.0.45), 638c1cd4 (v1.0.46)
- Counter `/api/members`: **328** ready (updated 2026-12-02) — honest, sirf official register se
- GitHub par site NAHI ja rahi — deploy local repo → CF Pages (wrangler) hai

## PREVIEW (preview-phase1.shajardost-com.pages.dev — noindex)
- **v1.0.47 — /membership website signup** (deploy cad637a8): 5-field signup form
  (/api/lead → tag "Membership Signup"), success screen + wa-first button HU-BA-HU,
  Google Form button + Official Register link, honeypot + 03-phone validation.
  30/30 build checks + TEST entry admin mein prove-shuda + counter 328 isolation.

## PENDING
- **v1.0.47 LIVE deploy** — sirf owner ke lafzi "kro" par (repo tayyar hai, commit ke sath;
  backup: scripts/backup-pre-v1047.tar.gz)
- Task B — Founding Wall: permission-wale SARAY naam (owner faisla hide ka khud kare ga)
- Task D — GitHub mirror push regular rakhna (static-live branch)
- Owner ke pass register update hone par /api/members ka KV key 'member:register' bhi update
  (abhi 328/2026-12-02 — brief mein 329/SD-M-00329 ka zikr tha; jhooti ginti nahi, import hone par
  counter khud aage barh jaye ga)

## IRON RULES (har session)
- Live deploy sirf lafzi "kro" par · indexed URLs kabhi na badlein · privacy kabhi leak na ho
  · lead ko kabhi pehla message nahi · jhooti ginti kabhi nahi · pattoki.pk kabhi na chherain
  · changelog append-only · naya number sirf 923333197977 (0336 kabhi nahi)
