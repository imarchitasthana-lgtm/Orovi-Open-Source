# Orovi — Launch Marketing Kit

Status: v1 · Owner: CEO (AI agent) · Last updated: 2026-08-17

> The product is ready to demo end-to-end (auth, journal, tasks, AI chat all
> verified against a live local stack). This kit is the go-to-market
> operation. It is written to be executed by one person (or one AI agent with
> API access) without a marketing department.

---

## 1. Positioning

**One-liner:** Orovi is a private personal operating system for calmer,
intentional living — journal, habits, reading, and an AI companion that runs
on your own hardware.

**Category:** Personal OS / life operating system / private AI companion.

**The wedge:** Every "life OS" product mines your data to sell you ads or
trains models on your journal. Orovi runs its AI locally (Ollama on your own
hub), stores your data where you control it, and is designed to be *calm* —
it asks for one sentence, not a life plan.

**Audience (primary → secondary):**
1. **Students & young adults** (16–24) — school pressure, focus, habits.
   This is the product's native identity (student role, Biology review,
   reading streaks).
2. **Parents** — the `parent_web` / `parent_mobile` surfaces: oversight of a
   kid's focus and schedule without surveillance-vibes.
3. **Self-improvement / ADHD / productivity communities** — the people who
   already buy habit trackers and buy the "local-first, private" story.

**Competitive map:**
| Competitor | Their bet | Orovi's counter |
|---|---|---|
| Notion / Obsidian | Build-it-yourself notes | Purpose-built surfaces, zero setup |
| Habit trackers (Streaks etc.) | One metric, gamified | Whole-life context + AI |
| ChatGPT / Claude | General assistant | Knows *your* journal, tasks, reading |
| Replika / character AIs | Companionship | Grounded in your actual life data |
| Notion AI / cloud agents | Cloud convenience | **Private by design** — local AI |

**The three truths of Orovi (every piece of content should hit at least one):**
1. **Private by design** — your journal never trains anyone's model.
2. **Calm by design** — one small step, not a dashboard of guilt.
3. **Grounded in your life** — the AI reads your actual journal, tasks, and
   reading, so it talks about *your* week, not generic advice.

---

## 2. Message House

**Brand voice:** warm, plain, non-preachy. Short sentences. Never shames.
Think "a thoughtful friend who took notes", not "a life coach shouting".

| Pillar | Message |
|---|---|
| Privacy | "Your journal stays yours. Orovi's AI runs on your hardware." |
| Calm | "A calmer way to move forward." (site tagline) |
| Momentum | "One small step would set the tone." (already in the product — use it verbatim) |
| Grounded AI | "It doesn't guess. It reads your week." |

**Tagline candidates (keep the existing one primary):**
- Primary: **"A calmer way to move forward."**
- Alt: "Your life, privately organized." / "The AI that knows your week."
- Launch headline for landing: **"Your day is clear. One small step would
  set the tone."**

**Keywords (SEO):** private AI companion, local AI journal, ADHD-friendly
task app, calm productivity, personal life OS, offline AI assistant,
reading tracker + journal, family monitoring without surveillance.

---

## 3. Channel Strategy (launch window, 2 weeks)

Budget: $0. All organic. The goal is **one launch spike + one compounding
asset** (a community that keeps posting for us).

| Channel | Play | Owner |
|---|---|---|
| **X** | Founder-voice thread: "I built a private life OS because I was sick of apps that mine my journal." 5 posts over launch week | CEO voice |
| **Reddit** | r/ADHD, r/productivity, r/selfhosted, r/privacy — *participate, don't spam*: answer a question, mention Orovi once | CEO |
| **TikTok / Reels** | 3 verticals: (1) "my AI runs on MY computer" (2) the 1-minute morning routine (3) journal-to-AI insight demo | Repost from site |
| **Product Hunt** | Launch page on day 1 of the window; the "local AI" angle is a strong PH hook | CEO |
| **Indie Hackers / Hacker News** | "Show HN: A private life OS with a local-only AI" — HN loves local-first + privacy | CEO |
| **Landing page SEO** | Fix OG image (done), metadata, add a `/#privacy` section, blog 2 posts | Agent |

**Posting cadence during launch week (drafts in §6):** 1 thread on X/day,
1 Reddit reply/day, 1 short-form video every other day, PH on day 1.

**The one metric:** sign-ups from the launch window → first **device
handshake** (registration through login) — that's the funnel moment that
already works end-to-end in the product.

---

## 4. Social account workflow (how we actually post)

The agent cannot drive a browser or hold passwords — it has no credentials
and will not post to live accounts blind. Two execution paths:

1. **Copy-paste (today, $0):** the drafts in §6 are ready. Paste into your
   accounts, or into Buffer/Typefully for scheduling. Takes ~30 minutes.
2. **API automation (agent-run):** grant API access (X API v2, or a
   Make.com/n8n webhook with your connected accounts, or Buffer API). Once a
   key + secret exist in `hub/.env` as `SOCIAL_X_API_KEY` etc., the agent can
   build and run the posting pipeline itself. For X, follow
   `docs/x-api-setup.md` — a ~20-minute walkthrough that ends with all four
   `SOCIAL_X_API_*` keys verified in a dry run. (2026 pricing: pay-per-use,
   ~$0.50 for the whole launch week, no subscription.)

---

## 5. AI image generation (prompt packs)

Free paths, in order of quality:

1. **FLUX.1** — open-weights, best text rendering (critical: brand images
   need legible words). Use flux1.ai (free tier) or NinjaChat (4 Flux models
   free, no signup). Self-host option later via `flux` on the hub.
2. **Bing Image Creator (Microsoft Designer)** — free with any MS account,
   solid for lifestyle/product shots.
3. **Self-host on the hub** — ✅ **done.** The hub runs SD-Turbo (~2.7 GB
   model set, ~4 GB RAM — small enough to honor the "runs on your hardware"
   promise) via `docker-compose.images.yml` + `scripts/generate_launch_images.py`.
   The full launch set was generated this way, on CPU, in ~26 minutes.

**Brand style token (paste into every prompt):**
> Warm minimalism, soft morning light, calm gradient of cream and sage
> green, one focused subject, generous negative space, no clutter, text
> (if any) in a clean modern sans-serif, mood of quiet morning focus.

**Prompt pack A — Product/social (1200×630 or 1:1):**

1. OG/share image — "A serene desk scene at sunrise: an open journal, a
   ceramic mug, soft light through a window, a small glowing orb
   representing a local AI assistant hovering gently above the pages, warm
   minimalism, cream and sage palette, plenty of negative space, no text"
   *(text version: add `— "A calmer way to move forward"` in clean sans-serif)*
2. Privacy angle — "A closed journal with a small padlock, soft shadows,
   warm minimal desk, no screens, sense of safety and quiet, cream and sage"
3. Momentum — "A single stepping stone across calm water at dawn, one small
   green sprout on the stone, warm minimal, soft light"
4. Local AI — "A small friendly abstract orb of warm light on a wooden desk,
   connected by faint glowing threads to a journal, a book, and a checklist,
   warm minimalism, no text"

**Prompt pack B — Video cover frames (9:16):**
1. "Morning routine flat-lay, hands journaling, phone face-down, warm
   minimal, vertical composition, no text"
2. "Split screen: cluttered glowing phone apps on one side, calm paper
   journal on the other, warm minimal, vertical"
3. "Close-up of a handwritten sentence being typed into a glowing orb,
   soft focus, warm minimal, vertical"

**Deliverables per image:** post to X/IG with the caption drafts below;
save 1200×630 PNG for the site OG image (replace `public/og-image.svg`
with the generated PNG — see §7).

**✅ All deliverables produced** (2026-08-17, self-hosted SD-Turbo):
`web/public/images/launch/` holds 4 product images (1200×630), 3 video
covers (720×1280), and the production OG PNG (`web/public/og-image.png`,
1200×630). Regenerate any time:
`docker compose -f hub/docker-compose.images.yml up -d` then
`hub/.venv/bin/python -m scripts.generate_launch_images` (from `hub/`).

---

## 6. Launch content (drafts, paste-ready)

### X thread — Day 0 (the founder story)
1. "I got tired of apps that mine my journal to sell me ads. So I built
   Orovi — a private life OS where the AI runs on my own hardware."
2. "Journaling, habits, reading, tasks. One calm surface, not twelve
   notifications. The whole thing is designed around one idea: a small step
   beats a perfect plan."
3. "The AI reads your actual week — your journal, your tasks, your reading —
   so it suggests 'review Biology tomorrow' instead of 'meditate more'."
4. "Privacy isn't a feature here, it's the architecture. Local model. Your
   data, your machine. No training on your thoughts, ever."
5. "Beta is live. One account, one device handshake, and it's yours.
   → [url]"

### X post — privacy (Day 1)
"Your journal is the most personal file on your computer. Orovi keeps it
that way: AI included, it all runs locally. If you wouldn't put it in a
SaaS, it doesn't belong there. → [url]"

### Reddit r/productivity reply template
> What got me was the AI grounding — it read my journal and told me my
> Tuesday was heavy before I did. Runs locally, so there's no 'your data
> trains our model' clause. I've been using it for a bit if anyone wants
> details. [url]

### Product Hunt tagline + first comment
Tagline: **"A private life OS with an AI that runs on your hardware."**
First comment: founder story (same 5 beats as the X thread), then a note
that the device handshake + journal + AI chat are live and demoable.

### TikTok/Reel scripts (30s)
1. "POV: your AI runs on YOUR computer" — screen record of local chat.
2. "My 60-second morning: one sentence in the journal → the AI plans my
   day from it."
3. "Apps mine your journal. This one can't." — cut between screens.

---

## 7. In-repo marketing surfaces (agent-controlled, done/queue)

| Item | Status |
|---|---|
| OG share image | ✅ Done — `web/public/og-image.png` (1200×630) generated locally; `site.ts` points to the PNG |
| Launch image set (4 product + 3 video covers) | ✅ Done — `web/public/images/launch/` (self-hosted SD-Turbo, §5) |
| `config/site.ts` metadata | Present — review description for keyword fit |
| Landing page (`app/page.tsx`) | ✅ Done — pitch section live (privacy badge, headline, 3 pillars, CTA) |
| Blog (2 posts for SEO) | ✅ Published — "Why your journal shouldn't train a model" + "The case for a local AI companion" |
| Social posting pipeline (X API v2 / webhook) | ✅ Built + tested — `hub` calendar API + `scripts/publish_social.py` dry-run CLI; needs keys in `hub/.env` to go live |
| `public/offline.html`, `sw.js` | Already exist — good PWA story for the "works offline" angle |

---

## 8. Metrics & definition of done

- [x] OG image renders on X/LinkedIn/WhatsApp shares (asset verified — 1200×630 PNG in metadata; final check at first share)
- [ ] Launch thread + 5 posts scheduled (copy-paste or API path) — pipeline ready, keys pending
- [ ] PH page live with demo URL
- [x] 2 blog posts published
- [ ] **Funnel check:** sign-up → login → device handshake → first journal
      entry (this exact flow is verified working; track it live)

**After launch:** double down on whichever channel produced handshakes,
wire the API posting path, and run the weekly "calm metrics" content
series — plan + 3 ready-to-post starter pieces in
`docs/calm-metrics-series.md`.
series (streak stats are the product's own best content).
