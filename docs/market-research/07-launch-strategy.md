# Orovi — Launch Strategy & Final Verdict

---

## Update — 2026-09-07: Funnel Reality & Revised Launch Framing

- **Zero real users to date.** As of 2026-09-07, no non-founder user has completed signup → device handshake → first journal entry. The Phase 1 closed-beta plan (200–500 users, NPS, interviews) was never executed; the shipped launch kit (`docs/Marketing.md`, `docs/Launch-Report.md`) is a $0 organic spike (X, Reddit, Product Hunt) with no beta loop behind it.
- **Reframe the launch as validation, not distribution.** Before scaling channels, target 20–100 handshakes and measure time-to-first-journal-entry, AI-chat-per-week, and 7-day retention. Those three numbers tell you more than a Product Hunt spike.
- **Preconditions before any public marketing to 16–24s + family members:** age-gating, family-consent flow, and a written AI-safety stance — the category's regulatory precedents (Replika FTC complaint, Character.AI lawsuits / Senate inquiry) make this non-negotiable, not a nice-to-have.
- **Final-verdict amendment:** the honest 2026-09-07 answer to "would I build this company?" is *only with demand validation first*. The four bets in the closing assessment still hold directionally, with one correction (local AI quality has improved but still trails frontier models on the core journal-coaching loop) and one missing bet (that people will pay for local-first at all — currently unproven, ecosystem-wide).

---

## 14. Launch Strategy

### Phase 0: Pre-Launch (Now → 4 weeks before public launch)

#### Build the Audience

| Channel | Action | Goal |
|---------|--------|------|
| **Hacker News** | Share technical blog posts about the architecture (local AI, cross-feature data model, security middleware) | 100+ interested developers |
| **GitHub** | Open-source the core (MIT/Apache license) with excellent README, contributing guide | Early stars, contributors |
| **Reddit** | r/selfhosted, r/privacy, r/productivity, r/ADHD, r/ollama — share progress, ask for feedback | 200+ community members |
| **X/Twitter** | Daily build-in-public thread | 500+ followers |
| **Blog** | Technical blog: "Building a private AI life OS" series | SEO, credibility |
| **Product Hunt** | Register interest, network with makers | Launch audience |
| **Discord / Slack** | Create community server | Day-1 testers |

#### Build the Product (Concurrent)

| Deliverable | Timeline |
|-------------|----------|
| MVP (Tasks + Journal + Goals + AI Chat) | Beta in 8 weeks |
| Cloud AI fallback (OpenAI/Anthropic API) | Week 10 |
| Import tools (Todoist, Notion, Markdown) | Week 10 |
| Guided onboarding wizard | Week 12 |
| Weekly email digests | Week 12 |
| Pricing page + payment integration | Week 14 |

---

### Phase 1: Closed Beta (4 weeks)

#### Beta User Recruitment

**Target: 200–500 beta users**

Recruit from:
- r/selfhosted + r/privacy + r/productivity (Reddit)
- HN commenters on related threads
- Ollama community (Discord, GitHub)
- Apply by TechCrunch / productivity newsletters
- Direct outreach to 50 power users (Obsidian forum, Capacities community, Reflect users)

**Beta requirements:**
- Sign NDA (optional — helps with feedback quality)
- Complete onboarding survey
- Use the product for 2 weeks minimum
- Submit feedback via in-app feedback button
- Join Discord for community feedback

**Beta incentive:**
- 1 year free Pro tier after launch
- "Founding Member" badge in-app
- Direct line to the development team

#### Beta Feedback Loops

| Loop | Frequency | Method |
|------|-----------|--------|
| In-app feedback | Every time user performs an action | Simple "Was this helpful?" + optional text |
| Weekly NPS survey | Weekly | Email survey (1 question: "Would you be disappointed if Orovi shut down?") |
| User interviews | 5 per week | 30-min video calls with users who have high engagement |
| Usage analytics | Continuous | Track feature usage, churn triggers, session length |
| Bug reports | Continuous | Automated error tracking + user-submitted |

**Key metrics to track:**
- Daily Active Users (DAU) / Weekly Active Users (WAU)
- Time-to-first-journal-entry
- Tasks created per day
- AI chat interactions per week
- 7-day and 30-day retention
- NPS Score

---

### Phase 2: Public Launch (Day 0)

#### Launch Channels (Ranked by Expected Impact)

| Channel | Strategy | Expected Users |
|---------|----------|---------------|
| **Product Hunt** | Launch with video demo, developer story, community support | 500–2,000 signups |
| **Hacker News** | "Show HN: My open-source AI personal OS" post (organic, not promotional) | 1,000–5,000 visitors |
| **Reddit** | Posts in r/selfhosted, r/productivity, r/privacy, r/ADHD | 500–2,000 signups |
| **X/Twitter** | Build-in-public tweetstorm + influencers in privacy/productivity space | 200–1,000 signups |
| **Blog / Newsletter** | Launch post + pitch to productivity newsletters (Morning Brew, Product Hunt Daily) | 500–2,000 signups |
| **GitHub** | Release v1.0.0 on GitHub with release notes | Stars, contributors |

#### Launch Day Checklist

- [ ] Pricing page live and tested
- [ ] Payment system working (Stripe)
- [ ] Onboarding flow tested with 5 fresh users
- [ ] Server monitoring in place
- [ ] Support email monitored
- [ ] Community Discord/Server open
- [ ] Bug tracker active
- [ ] Changelog published
- [ ] Documentation live
- [ ] Import tools working
- [ ] 50 "Founders Lifetime" spots available at $99

---

### Phase 3: Post-Launch (First 90 Days)

#### First 1,000 Users Strategy

| Milestone | Goal | Tactic |
|-----------|------|--------|
| 100 users | Validate product works for others | Friends, family, beta community, Discord |
| 250 users | First paid conversions | Offer Founders Lifetime ($99) — limited to first 250 |
| 500 users | Organic growth begins | Reddit/HN posts, feature requests implemented publicly |
| 1,000 users | Product-market fit signal | 7-day retention > 40%, NPS > 30 |

#### Community Building

| Activity | Frequency | Detail |
|----------|-----------|--------|
| Public changelog | Weekly | Every feature, bug fix, and decision documented |
| Feature voting | Ongoing | Public roadmap where users vote on priorities |
| Office hours | Bi-weekly | Live stream building + Q&A |
| User spotlights | Weekly | Share how a user uses Orovi |
| Discord/Server | Always-on | Community support + discussion |

#### Retention Loops

| Loop | Trigger | Effect |
|------|---------|--------|
| Daily journal reminder | Email or notification at user's preferred time | Forms journaling habit |
| Weekly AI summary | Sunday evening email: "Your week in AI" | Brings user back; shareable |
| Task deadline notifications | Customizable push | Keeps task management active |
| AI "check-in" | Every 3 days of inactivity: "You haven't journaled in 3 days. Want a prompt?" | Re-engagement |

---

### Path to First Paying Customers

| Milestone | Conversion % | Cumulative Paid |
|-----------|-------------|----------------|
| 1,000 total users | 5% convert to Pro ($7/mo) | 50 paid users = $350 MRR |
| 5,000 total users | 6% convert | 300 paid = $2,100 MRR |
| 10,000 total users | 6% convert | 600 paid = $4,200 MRR |
| 25,000 total users | 8% convert (improved product) | 2,000 paid = $14,000 MRR |

**Breakeven at ~$14K MRR** (lean team of 3: $250K/yr burn = ~$21K/mo). Breakeven within 18 months at 25K users.

---

## 15. Final Verdict

### Would I Build This Company?

**Yes, but with significant caveats.**

### Why I Would Build It

1. **The market gap is real.** No competitor offers the combination of: (a) integrated cross-feature data model, (b) private local AI, and (c) long-term AI memory. This is a genuine white space. The competitive analysis gap map confirms this.

2. **The timing is right.** The privacy backlash against cloud AI is peaking. 71% of users expect AI to compromise their data. A product that offers genuine private AI, not just marketing privacy, has a window of opportunity.

3. **The technical foundation is solid.** The existing codebase shows good engineering practices: type safety, comprehensive testing, thoughtful database design (content_format discriminator, revision tracking, extraction pipeline), security middleware. This is not a toy.

4. **The traction path is clear.** Open-core + freemium + Build in Public is a proven playbook (Obsidian, VS Code, Supabase, Sentry). The audience for local AI and privacy tools is engaged and vocal.

### Why I Might Not Build It

1. **The scope creep risk is existential.** Every feature added is a feature that must be maintained. The current roadmap (10 features) is unsustainable for a small team. Discipline is the only thing that matters.

2. **The local AI dependency blocks mass adoption.** Without a cloud AI fallback, the addressable market is too small to sustain a business. This is fixable, but it's not just a feature — it's a fundamental architecture decision.

3. **The "life OS" category may not exist.** It's possible that users genuinely don't want an integrated life OS. They may prefer best-in-class single-purpose tools (Todoist for tasks, Day One for journaling, ChatGPT for AI chat). The "everything app" has failed many times before.

4. **Enterprise AI players are coming.** Microsoft Copilot + Graph, Google Gemini + Workspace, Apple Intelligence — these have the distribution to own the "AI over your personal data" narrative. An independent tool can win on privacy and focus, but the distribution gap is enormous.

5. **It's a lifestyle business, not a VC-scale business.** And that's OK. But the founder should go in with eyes open: this is likely a $1–$5M ARR business, not a $100M ARR SaaS. If the goal is a sustainable independent product, great. If the goal is a VC-funded unicorn, reconsider.

### What I Would Change Before Investing

**Must-haves before deploying capital:**

| Change | Why | Effort |
|--------|-----|--------|
| **Add cloud AI fallback** | Opens market from 5% to 100% of target users. Non-negotiable. | 2–3 weeks |
| **Cut scope to 4 features** | Tasks + Journal + Goals + AI Chat. Nothing else for v1. | Decision only |
| **Add 1-click desktop installer** | Removes the biggest adoption barrier. | 3–4 weeks (Tauri/Electron) |
| **Add import tools (Todoist, Notion)** | Removes the second biggest adoption barrier. | 2 weeks |
| **Ship free tier** | Drive adoption. Make cloud sync the upgrade. | 1 week |
| **Price at $7/mo** | Aligned with market. Undercut incumbents. | 1 day |

**Nice-to-haves before significant investment:**

| Change | Why | Effort |
|--------|-----|--------|
| Public API | Community integrations | 4+ weeks |
| Weekly email digests | Retention loop | 1 week |
| Obsidian plugin (export/import) | Interop with existing ecosystems | 1 week |
| Mobile web support | Reach phone users (not native, just responsive) | 1 week |

---

### The Three Highest-Priority Recommendations (Restated)

| Priority | Recommendation | Why It's #1 |
|----------|---------------|-------------|
| **#1** | **Add cloud AI fallback BEFORE public launch.** | The product is currently inaccessible to 80%+ of potential users. Nothing else matters if people can't try it. |
| **#2** | **Cut scope to 4 features for v1. Ship Tasks + Journal + Goals + AI Chat.** | 10 mediocre features will fail. 4 excellent, integrated features can win. Scope discipline is the only chance. |
| **#3** | **Make the free tier generous and local-only. Charge for cloud sync.** | This is the proven open-core model (Obsidian, VS Code). Local users get a great product. Heavy users pay for convenience. Conversion happens naturally. |

---

### Closing Assessment

Orovi is a bet on a future where:

1. Users increasingly value AI privacy ✓ (trend is favorable)
2. Users want fewer, more integrated tools rather than many siloed ones ✓ (fragmentation fatigue is real)
3. Local AI quality continues to improve ✓ (Ollama, Llama 4, Mistral — getting better every quarter)
4. A small team can out-execute large incumbents through focus and taste ✓ (it has happened before)

The bet is **plausible and worth taking**, but only with the discipline to be a focused, privacy-first AI productivity tool, not a sprawling "life OS."

Win by being: **private, integrated, and AI-native.** 

Lose by being: **everything to everyone.**
