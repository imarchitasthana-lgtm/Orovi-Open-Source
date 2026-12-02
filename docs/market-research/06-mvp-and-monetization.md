# Orovi — MVP Definition, Features & Monetization

---

## Update — 2026-09-07: What Shipped vs. What This Document Recommended

| This document's recommendation | Shipped state (2026-09-07) | Gap |
|---|---|---|
| Cut v1 to 4 features (Tasks + Journal + Goals + AI Chat) | 10+ features live (incl. habits, reading, calendar, statistics, voice, automation) | Open — its own "everything app" warning is now the shipped state |
| Cloud AI fallback (called CRITICAL / launch blocker) | Ollama-only; no fallback | Open — privacy stance intact, reach capped accordingly |
| 1-click installer / guided onboarding | Tauri shell scaffolded, hub spawn not yet wired; no onboarding wizard | Open |
| Import tools (Todoist/Notion) | None | Open |
| Free tier + $7/mo pricing | No pricing or payment system at all | Open |
| Weekly AI email | Not built (calm-metrics content series is the substitute) | Open |

**Monetization caveat:** the freemium conversion assumptions (6–12%) have zero in-product evidence — there are no users yet. Note the structural tension in the recommended free tier: "local-only free, cloud sync paid" conflicts with the product's core privacy narrative (this document elsewhere calls cloud sync a trust risk). Validate willingness-to-pay with real users *before* building billing.

---

## 8. MVP Definition

### The Smallest Viable Launch

After analyzing the competitive landscape, target customers, and technical risks, here is the recommended MVP:

---

### MVP Features (Version 1 — Ship These)

#### Feature 1: AI Chat + Personal Memory

| Dimension | Detail |
|-----------|--------|
| **What** | AI chat interface that answers questions about the user's tasks, journal, and goals. Remembers user preferences, past conversations, and personal context. |
| **Why it's in v1** | This is the headline feature. Without it, Orovi is just another productivity app. The AI that "knows you" is the differentiator. |
| **Minimum scope** | Chat over personal data (tasks + journal + goals). Memory for user preferences and key facts. Model-agnostic (Ollama or cloud API). |
| **What to defer** | Complex cross-feature inference, voice, multi-model support, plugin system. |

#### Feature 2: Task Manager

| Dimension | Detail |
|-----------|--------|
| **What** | Core task management: create, organize, prioritize, complete. Natural language input (like Todoist). Smart lists (Today, This Week, Overdue, etc.). |
| **Why it's in v1** | Tasks are the most-used productivity feature. Every target user segment needs task management. |
| **Minimum scope** | CRUD + lists + tags + due dates + priorities + natural language input. No dependencies. No Gantt charts. No team sharing. |

#### Feature 3: Journal

| Dimension | Detail |
|-----------|--------|
| **What** | Daily journal with AI-powered reflection prompts, automatic tagging, and weekly summaries. |
| **Why it's in v1** | Journaling creates the data that powers AI memory. Without journal entries, the AI has nothing to connect. Journal + AI is the "magic" users can't get elsewhere. |
| **Minimum scope** | Daily entry, markdown, auto-save, revision tracking, AI reflection prompts, weekly summary. No image/voice entries yet. No mood tracking. |

#### Feature 4: Goals

| Dimension | Detail |
|-----------|--------|
| **What** | Goal setting with key results, connected to tasks. AI periodically reviews goal progress and suggests adjustments. |
| **Why it's in v1** | Goals give purpose to tasks. The AI can't help users make better decisions without knowing what they're working toward. |
| **Minimum scope** | Goal CRUD, connect tasks to goals, AI progress summaries. No OKR alignment. No team goals. No goal templates. |

---

### Features Explicitly DELAYED to Post-v1

| Feature | Why Delayed | Target Version |
|---------|-------------|----------------|
| **Calendar** | Too complex. Calendar integration requires handling time zones, recurring events, conflicts, external sync (Google/Apple). Defer to v2. | v2 |
| **Habits** | Nice-to-have. Implement as recurring tasks in v1; full habit tracking with streaks in v2. | v2 |
| **Reading Tracker** | Not core to the life OS concept. Low urgency. | v3+ |
| **Personal Notes** | Journal already covers daily notes. General notes are a Notion/Obsidian problem, not a Orovi v1 problem. | v2 |
| **Statistics** | Dashboard of usage data. Valuable but not necessary for launch. Ship as a simple "weekly summary" email instead. | v2 |
| **Multi-device sync** | Cloud sync adds complexity. Ship as local-only for v1; add sync as the first premium feature. | v2 (premium) |
| **Team/Collaboration** | Orovi is personal. Team features dilute the focus and add 10x complexity. | Never? |

---

### Why This MVP Wins

1. **Coherent story:** "Your private AI that knows your tasks, journal, and goals." Four features that reinforce each other. No calendar or habits needed for the narrative to work.

2. **Buildable by a small team:** Tasks + Journal + Goals + AI Chat is ~4–5 months of focused development. The current codebase already has most of this.

3. **Unique in market:** No competitor offers this exact combination with private AI memory. Not even close.

4. **Viral loop potential:** Journal → AI summary → shareable insight → new user. The weekly AI "you this week" summary is inherently shareable.

5. **Clear upgrade path:** Add Calendar (v2), Habits (v2), Sync (v2 premium), Mobile (v3), and each addition makes the AI smarter without breaking the core.

---

## 6. Missing Features

### Critical Missing Features (Add Before v1 or v2)

#### Feature 1: Cloud AI Fallback (v1 — CRITICAL)

**Why missing:** The current design assumes Ollama. This blocks 80%+ of potential users.

**What to add:** Support for OpenAI API, Anthropic API, or any OpenAI-compatible endpoint. Make this the default. Local AI is an advanced user setting.

**Why it matters:** Without it, only users who can run local LLMs can try the product. That's ~5–10% of the target market. A cloud fallback makes the product accessible to everyone while preserving local AI as the premium differentiator.

#### Feature 2: Import / Migration Tools (v1 — CRITICAL)

**Why missing:** Users have years of data in Todoist, Notion, Apple Reminders, Day One, etc.

**What to add:** 1-click import from Todoist JSON, Notion export, CSV, Apple Reminders.

**Why it matters:** The biggest adoption barrier for a "life OS" is data portability. If users have to start from scratch, most won't. Make migration painless.

#### Feature 3: 1-Click Setup / Guided Onboarding (v1 — IMPORTANT)

**Why missing:** Currently requires environment variables, Supabase setup, Ollama install.

**What to add:** Desktop installer (Electron/Tauri) that handles everything. Or cloud-hosted version with no setup at all.

**Why it matters:** Target users (knowledge workers) are not DevOps engineers. If setup takes more than 5 minutes, conversion drops to near zero.

#### Feature 4: Offline-First Architecture (v2 — IMPORTANT)

**Why missing:** The app probably relies on Supabase for data.

**What to add:** Local SQLite as primary data store. Cloud sync as optional background process.

**Why it matters:** If the app requires internet to load tasks or journal entries, it will lose trust. Local-first is expected for a "private" app.

#### Feature 5: AI-Generated Weekly Summary / Insight Email (v2 — IMPORTANT)

**Why missing:** No external engagement loop.

**What to add:** Weekly email: "Your week in review — tasks completed, journal highlights, goal progress, AI insight."

**Why it matters:** Weekly emails are the single highest-retention tactic for productivity apps (proven by Todoist, Sunsama, Reflect). It brings users back when they've forgotten the app exists.

---

### Nice-to-Have Missing Features (Post-v2)

| Feature | Rationale | Priority |
|---------|-----------|----------|
| **Apple Watch / Wearable integration** | Quick capture, habit reminders | Low |
| **Voice journaling / transcription** | Lowers journaling friction | Medium |
| **IFTTT / Zapier / webhook integration** | Connects Orovi to user's existing toolchain | Medium |
| **Public API** | Enables community integrations | Medium |
| **Browser extension** | Capture links, tasks, highlights from anywhere | Medium |
| **Natural language task creation (Siri/Google Assistant)** | Quick capture | Low |
| **Focus mode / Pomodoro timer** | Common request in productivity apps | Low |
| **Knowledge graph visualization** | Visualize connections between tasks, notes, goals | Medium |

---

## 7. Features to Remove / Deprioritize

### Features That Should Be Cut from v1

| Feature | Current Status | Recommendation | Rationale |
|---------|---------------|---------------|-----------|
| **Reading Tracker** | Planned | **Remove from roadmap entirely** | Not core to the "life OS" concept. It's a niche feature that adds complexity. Better as a community plugin. |
| **Calendar** | Planned | **Delay to v2** | Calendar integration is deceptively complex (time zones, recurring events, external sync, conflicts). It's not needed for the core AI story. |
| **Habits** | Planned | **Delay to v2** | Recurring tasks in v1 cover 80% of habit use cases. Full habit tracking with streaks, charts, and reminders can wait. |
| **Statistics** | Planned | **Delay to v2** | The dashboard of stats is valuable but not for launch. Ship a simple weekly AI email instead. |
| **Personal Notes** | Planned | **Delay to v2** | Journal already covers daily reflection. General note-taking is Obsidian's domain. Don't compete. |
| **Team/Collaboration** | Not planned, but discussed | **Do not build** | Orovi is a *personal* OS. Team features introduce permissions, sharing, conflict resolution, and enterprise sales complexity. Stay focused on the individual. |

### Features That Should Be Removed Entirely

| Feature | Rationale |
|---------|-----------|
| **Reading Tracker** | Too niche. GoodReads/StoryGraph own this. Not related to the AI life OS core. |
| **Team features** | Personal OS ≠ team OS. Don't dilute the brand. |

---

## 9. Monetization

### Business Model Options Evaluated

#### Option A: Freemium Monthly Subscription (RECOMMENDED)

| Tier | Price | Features |
|------|-------|----------|
| **Free** | $0 | Local-only, limited AI memory (1 month), 5 projects, basic AI chat |
| **Pro** | $7/mo ($70/yr) | Cloud sync, full AI memory, unlimited projects, custom models, advanced AI (GPT-4/Claude) |
| **Max** | $15/mo ($150/yr) | Everything in Pro + priority AI (faster cloud models), AI API usage quota, early access features, email support |

**Why this wins:**
- Free tier lowers barrier to entry (critical for adoption)
- $7/mo is the sweet spot below Notion AI ($20/mo) and Motion ($34/mo)
- Cloud sync is a clear upgrade reason (like Obsidian Sync at $5/mo)
- Annual discount ($70/yr = $5.83/mo) improves retention
- Proven model: Notion, Todoist, Reflect, Obsidian all use similar tiers

**Revenue projections at $7/mo:**

| Stage | Free Users | Paid Users | MRR | ARR |
|-------|-----------|-----------|-----|-----|
| Year 1 (end) | 5,000 | 300 (6% conversion) | $2,100 | $25,200 |
| Year 2 (end) | 25,000 | 1,500 (6% conversion) | $10,500 | $126,000 |
| Year 3 (end) | 100,000 | 6,000 (6% conversion) | $42,000 | $504,000 |
| Year 3 Optimistic | 100,000 | 12,000 (12% conversion) | $84,000 | $1,008,000 |

*This assumes 6–12% conversion (Obsidian is ~5%; Notion is ~4%). Higher conversion is possible with aggressive premium gating.*

---

#### Option B: Simple One-Time Purchase

| Tier | Price | Rationale |
|------|-------|-----------|
| Standard | $49 | One version, no updates |
| Pro | $99 | Lifetime updates |

**Why this doesn't win:**
- Requires constant new sales for revenue
- No recurring revenue to fund development
- Users expect updates, creating ongoing cost
- Low ARPU compared to subscription over 3 years ($49 vs $252 at $7/mo)
- **Only viable for very mature products with large user bases** (e.g., Things 3)

---

#### Option C: Lifetime License

| Tier | Price | Rationale |
|------|-------|-----------|
| Lifetime | $199 | One-time payment, all future updates |

**Why this doesn't win (for now):**
- Good for initial cash infusion but cannibalizes subscription revenue
- Better as a limited-time "founding members" offer during beta
- Long-term viability requires enough new users to offset lifetime users

**Revised approach:** Offer Lifetime as a $149 beta-only price for first 500 users. Generates initial cash + evangelists. Then switch to pure subscription.

---

#### Option D: Self-Hosted Premium

| Tier | Price | Features |
|------|-------|----------|
| Self-hosted Free | $0 | All features, community support |
| Self-hosted Pro | $9/mo | Commercial license, priority support, deployment assistance |

**Why consider it:**
- Serves the privacy-maximalist segment (15% of users?)
- Aligns with the local AI narrative
- Reduces hosting costs (users host themselves)

**Why not primary:** Small revenue stream. High support burden. Use as positioning, not primary revenue.

---

#### Option E: Enterprise

| Tier | Price | Rationale |
|------|-------|-----------|
| Enterprise | Custom ($15–$25/user/mo) | SSO, audit logs, team sync, compliance documentation |

**Why delay it:**
- Enterprise sales cycles are 6–18 months
- Requires team features that aren't built
- Better to prove individual value first
- **Consider in Year 2–3**

---

#### Option F: Student Pricing

| Tier | Price | Rationale |
|------|-------|-----------|
| Student | $3/mo ($30/yr) | 50% off Pro. Hook students early. |

**Why include it:**
- Students are the future knowledge workers
- Low willingness to pay now, high LTV
- Proven funnel for Notion, Todoist, Obsidian
- Easy to offer (email verification)

---

### Recommended Monetization Strategy

**Go with Option A (Freemium Subscription) + Student pricing + Limited Lifetime Founders offer.**

| Component | Detail |
|-----------|--------|
| **Primary model** | Monthly/yearly subscription |
| **Free tier** | Generous but limited (local-only, 1 month memory, 5 projects) |
| **Pro tier** | $7/mo or $70/yr (cloud sync, full memory, unlimited) |
| **Max tier** | $15/mo (advanced AI, faster models, early access) |
| **Founders deal** | $99 lifetime (first 500 users — creates evangelists) |
| **Student** | $3/mo or $30/yr (half Pro, email verification) |
| **Enterprise** | Not yet. Evaluate in Year 2. |

**Why this specific combination:**

1. **$7/mo is the pricing "sweet spot."** Below Notion AI ($20) and Motion ($34). Above Todoist ($5). Matches Reflect ($10) while offering more features. Psychological barrier at $10 is real — $7 feels like a deal.

2. **Annual discount creates retention.** Users who pay $70/yr are far less likely to churn than month-to-month subscribers.

3. **Founders lifetime deal creates early revenue + evangelists.** $99 × 500 = ~$50K seed funding. And those 500 users will tell everyone.

4. **Student pricing is a funnel investment.** Acquire future knowledge workers early. Low conversion but high LTV.

5. **Cloud sync as upgrade trigger.** Local users eventually want multi-device. That's the natural upgrade path.
