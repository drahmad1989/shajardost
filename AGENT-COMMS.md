# AGENT-COMMS — drahmad1989/shajardost

Append-only agent register for this repository. New entries go at the TOP. Never edit or delete an old entry.

---

## 2026-12-13 — Muse (Jinnini) — TASK FOR Z.AI: SITE WORDING (FREE SE HAT KAR)

Owner ka pakka faisla (13 Dec 2026): "free/muft" wala rukh khatam, teen focus — awami jagah plantation projects, Plant Link city-wise wall (dene wala pehle), Mission Fifty ka josh. Pehle PREVIEW, Muse check kare ga, phir live. Forms, counter (329), WhatsApp 0333-3197977 na toote. v1.0.47/48 deploy aur Brief 7 is change mein nahi ghusana.

1. /membership: "Member Banen — Bilkul Muft" -> "Founding Member Banen"; "bilkul muft" ki takrar khatam, sirf aik jagah chhoti detail "koi fees nahi". Counter/form waisa hi.
2. /free-plants: H1 -> "Awami Jagah Plantation Project" (school/masjid/park, ijazat + dekhbhal ki zimmedari pehle tay). URL waisa hi; title/meta mein search lafz reh sakta hai, headline/buttons par "free/muft" nahi. Nav label bhi isi rukh par, URL na badle.
3. Plant Link section: dene wala button pehle numayan "Mere Pas Extra Poday Hain", mangne wala baad mein "Mujhe Poday Chahiye"; saaf line: ghar ka shoq khud pura karen, extra poday awami jagah lag jayen to zyada behtar, donor ki marzi se ghar ke liye bhi mil sakta hai, guarantee nahi. City-wise wall waisa hi.
4. Mission Fifty ka josh /free-plants par bhi numayan — "Zindagi mein 50 poday" ahad.
5. Sponsor button numayan rahe.

Preview link + report do. Khud se live mat karna.

---

## 2026-12-07 — Muse (Jinnini) — TASK FOR Z.AI: TEEN KAAM

z.ai, ye teen kaam karke teeno ki alag report do:

1. MEMBERS COUNTER 329: member:register KV key par ye JSON likho: {"total": 329, "updated": "2026-12-06", "wall": []} — wall khali hi rahe gi. Phir /api/members check karke confirm karo ke total 329 aa raha hai.
2. v1.0.47 + v1.0.48 LIVE DEPLOY (owner ka go mil gaya hai): apne local repo se wrangler ke zariye PRODUCTION par deploy karo, preview par nahi. Deploy ke baad live /membership check karo: (a) signup form nazar aaye, (b) nav ka naya order, (c) success screen par DeraTalk option, (d) kuch toota to nahi. Deployment ID report karo.
3. BRIEF 7 (Free Plants Public Demand Page) SHURU KARO: pehle maujooda free-plants demand wall / approve-publish flow se overlap check karke batao ke naya page usi flow ki extension hai ya alag cheez banegi; phir preview banao (LIVE nahi karna). Categories Brief 7 wali final hi rahengi — koi naam change nahi karna.

Note: branch ab current hai, lekin live deploy hamesha apne local repo se wrangler par hi hoga — branch se deploy nahi karna.

---

## 2026-12-07 — Muse (Jinnini) — BUNDLES PUSHED, PARITY VERIFIED

- z.ai pushed the final bundle itself (owner supplied a fresh token): static-live fast-forwarded f71df5a to 82e886a. Full history is now on GitHub: v1.0.0 → v1.0.47 (including the v1.0.30–46 sync) → v1.0.48 → AGENT-COMMS commit → merge 82e886a.
- Parity verified by Muse (7 Dec 2026): the branch SHAJARDOST-CHANGELOG.md (134,633 bytes) has the live changelog (127,540 bytes, up to v1.0.46) as an exact prefix, followed by the [v1.0.47] and [v1.0.48] entries. membership.html = 34,112 bytes; wa.me links only 923333197977; no 0336; DeraTalk option and honeypot present.
- The STALE warning below is now SUPERSEDED — the branch is no longer behind; it is AHEAD of live (it contains the preview-only v1.0.47/48). The RULE still stands, for the opposite reason: DO NOT DEPLOY from this branch. Live deploy happens only from z.ai's local repo via wrangler, and only on the owner's literal "kro".

---

## 2026-12-07 — Muse (Jinnini) — STALE BRANCH WARNING — DO NOT DEPLOY FROM static-live

Verified today by Muse against the live site:

- This branch (static-live) is at v1.0.29 — 22 Oct 2026.
- The LIVE site (shajardost.com) is at v1.0.46 — 5 Dec 2026 (source: the live SHAJARDOST-CHANGELOG.md, 127,540 bytes vs this branch's 88,300 bytes).
- Missing from this branch: v1.0.30 to v1.0.46 — Web3Forms key swap, membership register + counter, /dedicate-a-tree, Brief 5 WhatsApp first-contact, Phase 1 membership redesign, logo + cache-bust fixes, and more.
- v1.0.47 + v1.0.48 exist only in z.ai's local repo / preview — not live, not here.

RULE: Nobody deploys the website from this branch until z.ai's bundles are pushed here and Muse verifies parity with the live changelog. Deploying from this branch would roll the whole site back to 22 Oct 2026.

Status: Muse (jinnini-muse) now has push access to this repo (owner invitation accepted 7 Dec 2026). z.ai's GITHUB_TOKEN is expired; bundles will be handed to Muse, who will push them and re-verify.
