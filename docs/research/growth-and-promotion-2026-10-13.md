# Orovi: product improvements and promotion plan

Research checked October 13, 2026. This is a proposed plan grounded in the current code and public product/platform documentation. Channel fit and growth targets are hypotheses, not measured Orovi results.

## What to sell

Describe a useful result: **Connect your goals to this week, choose what matters today, and keep evidence of your progress.** Show a real example of that loop. “Personal Growth OS” can name the product, but a visitor should not need to understand that phrase before understanding its value.

Keep Orovi broad across life areas. Test two concrete marketing examples first: a student balancing coursework and a personal project, and an independent creator finishing a portfolio. Those examples make the product easier to demonstrate without restricting its scope or claiming that either audience has been validated.

The release candidate already includes goals, weekly outcomes, daily priorities, evidence, reviews, task checklists/dependencies/recurrence/recovery, calendar export, journal, and optional cloud AI. Do not market these as new ideas that still need building. Calendar OAuth and personal provider keys depend on hosted credentials; their presence in the code does not establish live readiness. The release branch must pass hosted verification before a public launch campaign.

## Improvements worth prioritizing

| Order | Improvement | Current basis and next useful change | What would show it helped |
| --- | --- | --- | --- |
| 1 | A first useful day in five minutes | Setup and Growth Graph exist. Test whether a new user can choose one goal, one weekly outcome and one linked task without explanation. Keep every optional step skippable. | Time to the first saved connected action; specific points where users stop. |
| 2 | Show why a priority fits today | Today already explains priorities and uses estimated capacity. Bring permitted calendar events into this calculation, with a visible last-sync time and a clear stale-data state. | Fewer suggested actions that users say cannot fit their day. |
| 3 | Carry learning into the next week | Weekly review exists. Let a user explicitly carry unfinished outcomes forward, adjust scope, and compare their reflection with actual saved evidence. | Users complete a review and make a deliberate next-week decision. |
| 4 | Fast capture on a phone | Tasks, notes and inbox tools exist. Test capture during a busy day; reduce the number of taps to save a thought and link it to a goal later. | Successful capture and retrieval on a phone; fewer abandoned saves. |
| 5 | Honest progress instead of a busy dashboard | Evidence and activity are already distinct. Keep completed tasks separate from outcomes; expose missing measurements rather than presenting a score with no basis. | Users can explain what changed and identify a next step. |
| 6 | Sustainable, understandable AI | Context controls and personal keys exist. Explain which sources are included on each request and provide readable unavailable/limit states. Keep all actions user-controlled. | Useful answers, no surprising context sharing, and known provider cost per useful session. |

Todoist now documents viewing Google/Outlook events alongside tasks and syncing time-blocked tasks on all its plans. Calendar visibility is therefore a practical expectation to test, rather than a unique advantage to claim. Orovi's proposed distinction is linking that schedule to goals, weekly outcomes and evidence. [Todoist calendar documentation](https://www.todoist.com/help/articles/use-the-calendar-integration-rCqwLCt3G)

Todoist also offers a weekly review template. Review support alone does not distinguish Orovi; the opportunity is carrying a user's decisions into the following week without making them rebuild the plan. [Todoist weekly review template](https://www.todoist.com/templates/gtd-weekly-review)

## Where to promote it

| Priority | Website or app | What to share | Timing and limitations |
| --- | --- | --- | --- |
| First | Instagram Reels and Stories | A 25–40 second screen recording: one goal → weekly outcome → Today → evidence. Lead with a recognisable situation, such as balancing classes and a portfolio. | Use original recordings and one clear beta call to action. This is a channel experiment, not a forecast of reach. |
| First | TikTok; reuse the demo on YouTube Shorts | “My to-do list was busy, but my project wasn't moving.” Show how a saved outcome turns into a concrete daily action. | Test hooks and examples. Do not buy ads until people can enter and use the product successfully. |
| First | A small student/creator Discord community or campus club | Offer a one-week planning trial and ask where the workflow becomes confusing. | Get the community organiser's permission; contribute in the relevant channel. Ten suitable testers are more useful initially than broad, unqualified traffic. |
| Second | r/ProductivityApps and other explicitly permitted feedback threads | A short demo, an honest beta label, a clear description of the intended user, and one focused feedback question. | The public rules page did not expose readable requirements in this research. Verify rules with moderators before posting; do not assume general productivity communities permit promotion. |
| Second | Indie Hackers | A concrete build story and a request for feedback on the goal-to-week workflow. | Useful for founder/product feedback; do not assume makers are the strongest paying audience. |
| Later | Product Hunt | A working product page, real screenshots, short demo, clear tagline, and a maker comment explaining the problem. | Launch after hosted signup, saves and the main workflow are verified. Product Hunt recommends checking production and forbids asking directly for upvotes. |
| Later | AlternativeTo | A factual listing describing the web app and which workflows it covers, with real screenshots and links. | Confirm its listing requirements. Avoid claiming full Todoist/Notion replacement or integrations that are not configured. |
| Later | Hacker News / Show HN | A usable demonstration and a technical/product explanation of the connected growth workflow. | Show HN excludes signup-only pages and encourages trying the product without signup/email barriers. Prepare an isolated, clearly labelled demo before considering it. |

The channel choices above are my assessment of audience fit. Their publication rules come from [Product Hunt's launch guide](https://help.producthunt.com/en/articles/17350772-launch-guide), [AlternativeTo's FAQ](https://alternativeto.net/faq/), and [Show HN guidelines](https://news.ycombinator.com/showhn.html). The Reddit rule check used the [community rules page](https://www.reddit.com/r/ProductivityApps/about/rules), which could not verify posting eligibility.

TikTok's official creative guidance recommends a hook, a clear selling point and a call to action. That structure is useful for testing a product demo, though advertising guidance does not prove organic performance. [TikTok video guide](https://ads.tiktok.com/business/en/guides/video-advertising-guide?redirected=1)

## A two-week experiment after hosted verification

**Days 1–3:** Record one real workflow on a clean demonstration account. Label example data. Make three openings for the same recording: overloaded student, unfinished portfolio, and a weekly reset. Link to the beta page that explains the product before requesting an email.

**Days 4–7:** Publish the three Instagram/TikTok experiments, share one authorised community invitation, and aim to recruit ten suitable volunteers. Ten is an experiment target, not a forecast. Ask what they currently use, let them attempt setup unaided, and record the point where the app becomes useful or confusing.

**Days 8–14:** Observe whether participants return, complete a linked action, record evidence and finish a weekly review. Fix the most frequent obstacle. Keep the most useful demo angle, and prepare Product Hunt only if people can successfully use the hosted workflow.

Use links such as `/waitlist?utm_source=instagram`, `tiktok`, `youtube`, `reddit`, `producthunt`, `indiehackers`, `alternativeto`, `betabound`, or `discord`. The release adds a bounded source whitelist to anonymous beta diagnostics. It logs source labels and event types; it does not log raw campaign values, referrer URLs, emails, query strings or cookies.

Count new beta signups separately from duplicate submissions and account activations. Current diagnostics are aggregate event counts, not matched people or durable attribution. They cannot establish visitor-level conversion, channel-specific activation or retention. The per-account Growth metrics can describe observed activity, but founder-wide cohort reporting needs an authorised aggregate pipeline.

Choose the next channel based on **people who successfully use the workflow and return**, not views, likes or an assumed conversion rate. No posts, messages, ad purchases or directory submissions were made as part of this research.
