# Naming, Positioning & Monetization Research

**Date:** 2026-09-09
**Author:** Research session (naming collision audit + category + monetization)
**Status:** Recommendations — final name choice is a founder decision

---

## TL;DR

1. **The name problem is worse than "Orovi is taken."** The *current* name, **Orovi**, is also taken: "Orovi Fitness" is an AI nutrition/fitness app live on both the App Store and Google Play right now (id6753701858, ~Aug 2026, active Instagram marketing), and a second unrelated "Orovi" app by Corsiva Lab has been on Google Play since Sep 2025. The Sep 7 rename from Orovi→Orovi traded one collision for two.
2. **The app is not a life organizer.** The honest category is **"Private AI that knows your life"** — a *personal AI with real memory of your tasks, journal, goals, and calendar, running on your own machine*. The moat is the **compounding personal data graph + local memory**, and every market-research document already agrees on this; the "Life OS" label was the weak part, not the product.
3. **The work is not wasted.** If anything, this session's engineering (real backends for focus, notifications, calendar, memories, search) removed the biggest actual blocker: a product full of fake demo data could never charge money. What remains open per the docs: no billing, no onboarding installer, no import tools, no cloud-AI fallback, and zero validated users.
4. **Monetization** (unchanged from the research docs, now with a sequencing caveat): freemium at **$7/mo Pro**, $15/mo Max, $3/mo student, limited $99 lifetime founders deal — **but validate willingness-to-pay with ~100 real users before building billing.**
5. **Naming is hard in 2026 — every clean short word is taken.** Screened live: Cairn (multiple private-AI journals — direct category collision), Kith (major fashion brand), Anam (funded AI avatar startup), Engram (funded AI memory startup + existing apps), Keel (a local-first AI memory app — almost the same product), Heartwood, Niora, Auren (an "emotionally intelligent AI guide" — same category). **Recommendation: two-step process below — pick 5 candidates, then do proper trademark + domain screening before falling in love with any of them.**

---

## 1. The name collision audit (verified 2026-09-09)

### Confirmed collisions

| Name | What's out there | Verdict |
|------|------------------|---------|
| **Orovi** (original) | "Orovi: Habit Builder & Tracker" on the App Store (id6759364028), @oroviapp on Instagram, "AI-powered. Calm by design." Plus the Feb 2026 Orovi Collective → Vyra rebrand after Māori cultural-appropriation backlash; te Taura Whiri i te Reo Māori advises against trademarking Māori words. | Confirmed conflict — correctly abandoned |
| **Orovi** (current) | **"Orovi Fitness"** — AI calorie/nutrition app on both app stores (id6753701858), orovifitness.com, active @orovifitness Instagram. Second: "Orovi" by Corsiva Lab Pte Ltd on Google Play (com.orovi.orovi), 100+ downloads, since Sep 2025. | **Confirmed conflict — rename again** |
| Cairn | At least four separate private-AI journal products (CAIRN PRO, Cairn by Onliware — "on-device AI, words never leave your iPhone," Cairn Trail Journal, cairn-reflect-grow). | Taken — and *in our exact category* |
| Kith | Kith NYC fashion brand (major consumer brand, 4k+ Play reviews). | Taken |
| Anam | Anam.ai — funded ($9M seed) real-time AI avatar platform. | Taken |
| Engram | $98M-funded AI memory startup + an existing life-tracking app literally named "engram" + research frameworks. | Taken |
| Keel | Keel (keel.so) — "local-first desktop app… AI assistant whose memory belongs to you." Nearly the same product concept. | Taken — and too close for comfort |
| Heartwood | Heartwood 3D (training simulations), Heartwood agency, Heartwood Inns, Heartwood Online (game). | Crowded |
| Niora | Niora.ai (revenue intelligence, funded), Niora Systems (pharma), Niora Fashion. | Taken |
| Auren | auren.app — "emotionally intelligent AI guide for growth, relationships, goals" (direct category overlap), plus other Auren apps and Auren Hoffman's personal brand. | Taken |

### The naming landscape reality

Every single short, warm, memorable English or quasi-English word in this semantic neighborhood (memory, keeping, growth, private AI) already has an app or startup attached. This is normal in 2026 — the AI app boom consumed the dictionary. Practical implications:

- **Coined/compound words are the only clearable territory** (e.g., invented 5–7-letter words, or two-word compounds that don't collide as a unit).
- A name is only safe after: (1) App Store / Google Play / GitHub / product-directory search, (2) USPTO + EUIPO trademark classes 9 & 42 search, (3) domain check (.com or .app at minimum), (4) a native-speaker/cultural-sensitivity check — the Orovi backlash proved this step is not optional.

### Recommended shortlist process (not final names — starting candidates)

Constraints from the founder: **short, memorable, not a habit tracker, not "Orovi."** Positioning constraint: the name should be able to carry "private AI that knows you," not "organizer."

| Candidate | Rationale | Risk notes |
|-----------|-----------|------------|
| **Kindling** | "What Orovi kindles — memory, momentum." Warm; suggests starting fires (motivation) without hype. Compound-friendly. | Two syllables, memorable. Needs USPTO screen; "Kindling" has small existing usages in other categories. |
| **Tendril** | Growth imagery; "the AI that tendrils through your life and connects it." Distinctive, uncommon as a brand. | Slightly botanical; screen required. |
| **Vaultmind** | Leads with privacy (vault) + memory (mind). Says what it is. | Two-word compound; less "warm," more "security." Good for privacy-first audience. |
| **Emberline** | Continuity imagery ("carrying the ember of your intent across days"). Distinctive, coined feel. | Needs trademark screen; three syllables. |
| **Keeper** variants (Keep/Kept) | "The AI that keeps your life." Kept = past tense of memory. Direct, verb-like names are sticky. | "Keeper" is a known password manager — must use a compound (e.g., "Lifekipt") if pursued. |

**Next actions for naming (in order):**
1. Founder picks 3–5 favorites from candidates (or supplies their own).
2. Screen each: app stores, GitHub, Product Hunt, crunchbase, USPTO TESS class 9/42, EUIPO, domain availability, social handles.
3. Survivors go to a cultural/linguistic check (all target languages).
4. File the trademark **before** public marketing. (The Orovi Collective case shows what happens if you don't.)

---

## 2. What this app actually is (the honest category)

### The one-sentence answer

> **It's a private AI that actually knows your life — because it holds your tasks, journal, goals, and calendar in one memory graph that never leaves your machine.**

### Why it is not a "life organizer" (and why "Life OS" fails)

"Life OS" failed as a label for three verified reasons:

1. **The keyword is saturated.** Hundreds of Notion "Life OS" templates and a wave of "AI life partner" apps own the phrase now. It describes a *bundle of features*, not a capability. Bundles compete on checklists; capabilities compete on outcomes.
2. **It invites feature-comparison shopping.** "OS" makes reviewers count features ("it doesn't have X"), which the product will always lose against Notion. The research docs already flagged the "everything app" trap.
3. **It undersells the only defensible thing.** The defensible assets (per `04-value-proposition-and-positioning.md`) are: the personal data graph, compounding local AI memory, privacy-by-architecture, and integration depth. None of those are implied by "organizer."

### What the product actually represents — the real pillars

1. **One memory, not many apps.** Tasks, journal, goals, habits, calendar, and AI chat all read and write the same graph. Ask "what was I stuck on three weeks ago and does it relate to this blocked task?" — no siloed tool can answer. That's the product. Everything else is surface.
2. **Memory that compounds.** Every interaction deepens the model of the user. After months of use, leaving means abandoning the memory — the strongest possible switching cost. (This session's real-memory work is literally the foundation of this pillar.)
3. **Privacy as architecture, not a tier.** Local-first AI is the default, not a premium add-on. "Not a single journal entry leaves your machine" is a claim ChatGPT/Notion AI structurally cannot make.
4. **Calm by design.** The product refuses engagement-maximization: no feeds, no streak-guilt, no notification spam. In a category (AI companions) currently under regulatory fire for the opposite, this is a marketable virtue *and* a legal shield.

### Category & messaging recommendation

- **Category:** *"A private AI that knows your life"* — not "life OS," not "organizer," not "second brain."
- **Headline:** "Finally, an AI that actually knows you."
- **Sub:** "Your tasks, journal, goals, and days — held in one private memory that never leaves your machine."
- **Proof sentence (the differentiator in one line):** "It doesn't guess. It reads your week."
- **What to *stop* saying:** "organizes your life," "everything app," "OS," "all-in-one." Each of those re-enters a comparison category where the product loses.

### Market channel implication (what "not Life OS" changes)

The launch narrative shifts from "replace your 12 apps" (a migration pitch — hard, needs import tools) to **"the first AI that remembers"** (a capability pitch — demonstrable in a 30-second video: show the cross-domain answer no other tool can give). That demo, not a feature grid, is the marketing unit. Channels aligned to this: HN / r/LocalLLaMA / r/PKMS / Product Hunt for the privacy-AI crowd; short-form vertical video of the "three weeks ago" demo for everyone else.

---

## 3. Monetization — how this earns money

### The model (consistent with `06-mvp-and-monetization.md`, unchanged in substance)

| Tier | Price | What's in it |
|------|-------|--------------|
| **Free** | $0 | Local-only, full core features, 1-month AI memory window, single device |
| **Pro** | **$7/mo** ($70/yr) | Unlimited memory horizon, multi-device sync/backup, unlimited projects, custom models, priority support |
| **Max** | $15/mo ($150/yr) | Pro + higher AI quotas / faster models, early features |
| **Founders** | $99 lifetime, first 500 users | Beta-only; cash + evangelists (~$50K if it fills) |
| **Student** | $3/mo | Half-price Pro with email verification |

**Why $7/mo:** the proven sweet spot for personal knowledge tools ($4–$14); undercuts Notion AI ($20) and Motion ($34); sits above Todoist ($5) but carries a capability none of them have.

### The critical sequencing caveat (read before building billing)

The revenue projections in the research docs (6–12% conversion) have **zero in-product evidence** — there are no users yet, and the entire local-first consumer AI ecosystem is currently free. The honest sequence is:

1. **Now:** finish the *trust spine* — onboarding installer, import from Todoist/Notion (users cannot start with data), and the honest memory story. (Fake demo data would have killed any paid tier; that risk is now closed for the core surfaces.)
2. **First 100 real users:** a "founders" waitlist with a paid $99 lifetime option — this is the cheapest possible willingness-to-pay test. If nobody pays $99, don't build the billing system on guessed numbers.
3. **Then:** build the Pro tier gates (sync, unlimited memory) only after ~10% of active founders convert or the lifetime offer sells through.
4. **Do not** put the free tier's privacy behind a paywall later — the entire narrative collapses if privacy becomes the paid part. Charge for **memory horizon and sync**, never for **local privacy**.

### Near-term revenue reality check

Breakeven for a lean team is ~1,500–2,000 paid users at $7/mo. Year-1 realistic outcome from the docs' own numbers: ~300 paid users ≈ $25K ARR. This is a slow-build consumer product, not a fast one — plan runway accordingly, and let the founders deal + student tier do the early heavy lifting.

---

## 4. Is the work wasted? (No — here's the actual ledger)

**What was genuinely at risk:** a launch with fake demo data (mock search, sample focus sessions, fabricated statistics, invented inbox/briefing content). That product could never charge, never pass app-store review credibly, and would die in the first honest review.

**What is now true (this session):** search, focus, capture, notifications, calendar, and memories all run on real, tested hub backends (hub 229 tests green; web 1,146 tests green; strict typecheck/lint clean). The trust-critical surfaces are real.

**What the research docs still flag as open (and they're right):**
- No payment/billing system at all
- No 1-click installer/onboarding (setup still requires env vars + Ollama)
- No data import tools (Todoist/Notion) — the #1 adoption barrier for this category
- Ollama-only, no cloud-AI fallback — caps reach at ~5–10% of the market by design; acceptable *if* owned deliberately as the privacy trade, fatal if accidental
- Demand is unvalidated: the signup → device-handshake funnel has never been completed by a non-founder user

**Verdict:** the build work converted a demo into a product. What's missing is not more product surface — it's the *distribution and validation loop*: pick the name, file the trademark, build the installer + import path, put it in front of 100 people, and charge the founders deal. The docs said it a month ago and it still holds: **demand validation before more building.**

---

## Appendix: sources consulted (2026-09-09)

- App Store: "Orovi: Habit Builder & Tracker" (id6759364028); @oroviapp Instagram
- App Store/Play: "Orovi Fitness" (id6753701858, com.eatrightai.app); orovifitness.com; @orovifitness
- Play: "Orovi" by Corsiva Lab (com.orovi.orovi)
- Cairn: CAIRN PRO (id6778041880); Onliware "Cairn — a private journal"; Cairn Trail Journal (MWM AI); cairn-reflect-grow
- Kith NYC (kith.com, id931358573); Anam.ai ($9M seed, Business Insider Jul 2025); Engram ($98M raise, 2026); Keel (keel.so, Product Hunt, Keel-Labs/keel); Heartwood 3D (hwd3d.com); Niora.ai; auren.app; "Seren (app.auren.dev)" Play listing
- Internal: `docs/market-research/01-executive-summary.md` (incl. 2026-09-07 reconciliation), `04-value-proposition-and-positioning.md`, `06-mvp-and-monetization.md`, `05-swot-risks-and-critique.md`, `07-launch-strategy.md`
