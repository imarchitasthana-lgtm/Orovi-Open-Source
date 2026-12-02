# Orovi — "Calm Metrics" Content Series

Status: v1 · Owner: CEO (AI agent) · Created: 2026-08-17

> The compounding asset. One launch spike gets attention; a weekly series
> that keeps publishing keeps the attention. Marketing.md §8: *"start the
> weekly 'calm metrics' content."* This document is that series.

---

## 1. Why "calm metrics"

Productivity content is a doom scroll: streaks that shame, dashboards of
guilt, "hustle harder" energy. Orovi's counter-positioning (Marketing.md
§1) is *calm by design* — one small step, not a life plan.

**Calm metrics is the content form of that product decision.** Every piece
is built from a real Orovi signal, framed as *data, not judgment*. The
series earns trust by being visibly true to the product: the numbers are
small, warm, and human — the opposite of the 10x-grind genre.

**Voice (from Marketing.md §2):** warm, plain, non-preachy. Short
sentences. Never shames. "A thoughtful friend who took notes."

**The recurring line (use verbatim in every piece):** *"One small step
would set the tone."*

---

## 2. Cadence & format

- **Weekly, every Sunday evening** (the natural reflection moment — the
  product's own evening-review rhythm).
- **One anchor piece per week**, rotating formats so no single channel
  burns out:

| Week | Format | Channel | Core signal |
|---|---|---|---|
| W1 | X thread (3 posts) | X | One-sentence journal → day plan |
| W2 | Blog essay (~700 words) | Site blog / LinkedIn | Momentum bands ("quiet lately is data, not shame") |
| W3 | 30s Reel/TikTok script | TikTok / Reels / Shorts | Streak visual ("12 days, one sentence at a time") |
| W4 | X thread | X | Goal progress from milestones |
| W5 | Blog essay | Site blog | What a local AI companion actually remembers |
| W6 | 30s Reel/TikTok script | TikTok / Reels / Shorts | The offline-first morning |
| W7 | X thread | X | Task completion: done beats perfect |
| W8 | Blog essay (series recap) | Site blog / LinkedIn | What calm metrics taught us |

**The 8-week arc:** weeks 1–4 establish the *patterns* (journal → plan →
streak → goal), weeks 5–8 deepen with *privacy and memory* — the moat.
After week 8, repeat the arc with new numbers.

---

## 3. The data hooks (what feeds each piece)

Every piece cites a **real product signal** — no invented statistics.
Source surfaces (all live in the product today):

| Signal | Where it lives | How to use it |
|---|---|---|
| One-sentence journal entry | Journal surface | The Week in One Sentence (W1) |
| Day plan derived from that sentence | AI chat / dashboard | "It read my sentence and planned Tuesday" (W1) |
| Goal `progress_percent` | Hub `goal_service` rollup from milestones | "12 → 47% this month" (W4) |
| Momentum band | Analytics: `quiet_lately · steady · strong_cadence · peak_momentum` | Band explainer (W2) |
| Reading/journal streak | Dashboard streak | "12 day streak" visual (W3) |
| Task completion | Tasks surface | "Done beats perfect" (W7) |
| Local-model memory | AI chat / memory timeline | "It remembered what I wrote in March" (W5) |

**Privacy rule (non-negotiable):** never show a real user's raw data.
Numbers are either (a) the author's own demo-account numbers, clearly
labelled, or (b) aggregated/invented-but-plausible figures framed as
illustrative. The series' credibility comes from the *shape* of the data
matching the product, not from exposing anyone's journal.

**Wiring (built):** `hub/scripts/calm_metrics.py` renders the weekly card
from the local SQLite DB directly — no server needed. Run each Sunday
from `hub/`: `.venv/bin/python -m scripts.calm_metrics` (add `--json` for
raw numbers, `--week-end YYYY-MM-DD` to backdate, `--profile <email>` to
pick an account). Unit-tested (5 tests) against a fake store.

---

## 4. Starter pieces (ready to post)

### Piece 1 — X thread (W1): "The week in one sentence"

1. "A week of journaling is a week of one-sentence days. That's it. That's
   the whole method."
2. "Sunday: 'Heavy week, but I cleared Biology.' Monday the AI read that
   sentence and planned the day around it. No forms, no life plan."
3. "Calm metrics idea: your week is one sentence. If you can write it,
   you lived it on purpose. One small step would set the tone. [url]"

### Piece 2 — blog essay (W2): "Quiet lately is data, not shame"

> Draft ~700 words. Hook: "Your goal ring didn't move this week. Orovi
> has a word for that, and it isn't 'failure'." Body: explain the four
> momentum bands (`quiet_lately`, `steady`, `strong_cadence`,
> `peak_momentum`) as a thermometer, not a report card; the reframe —
> a quiet week is information about *load*, not character; the one-question
> response ("What's one small step that would set the tone?"). Close with
> the local-AI payoff: the coach suggests the step because it read your
> week, not because it wants your streak. Cross-link to "Why your journal
> shouldn't train a model."

### Piece 3 — Reel script (W3): "12 days, one sentence at a time"

> 30s vertical. Visual: the streak counter (12 days) with journal lines
> fading in one by one. Voiceover: "Twelve days. Twelve sentences. No
> guilt, no streaks that punish — just a record of showing up." Cut to the
> AI planning the day from the latest sentence. End card: "A calmer way
> to move forward." Caption: "Your streak should feel like this. [url]"

---

## 5. Definition of done

- [ ] Week 1 piece posted (X thread) — the API path or copy-paste
- [ ] 4 consecutive weekly pieces published across ≥2 channels
- [ ] One engagement signal trending (replies > likes is the goal for the
      thread format; time-on-page for essays)
- [ ] The recurring line appears verbatim in every piece (brand recall)
- [ ] Series recap (W8) links back to all prior pieces (compounding)

**After 8 weeks:** double down on the format that produced handshakes —
the funnel metric that matters is sign-up → device handshake → first
journal entry, not follower count.
