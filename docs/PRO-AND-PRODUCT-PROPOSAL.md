# Pro and product proposals — awaiting agreement

The earlier monetization plan (`market-research/06-mvp-and-monetization.md`, §9) proposed Pro at **US$7/month or $70/year**, plus Max at $15/month. Its local-only Free tier, premium cloud sync and user-selected models no longer describe the cloud-only product. No checkout or subscription entitlement service exists in this build.

## Suggested launch pricing

Start with two tiers, Free and Pro. Keep $7/month; offer $70/year only after monthly billing and service reliability are proven. Hold Max until demand and provider costs justify it. These are proposals, not active prices or implemented entitlements.

| | Free | Pro — $7/month proposed |
|---|---|---|
| Tasks, journal, calendar, manual planning | Included | Included |
| Privacy controls and access to your own data | Included | Included |
| Cloud AI | Small monthly allowance | Larger metered allowance |
| Development support | Optional | Subscription helps fund running costs and improvements |
| Future differentiators | Basic workflow | Weekly reviews and advanced replanning, once implemented and verified |

A starting allowance to model is **10 AI responses/month Free and 200/month Pro**. Validate this against measured prompt lengths, context, tool calls and actual provider bills before promising it. Bound input/output tokens and context; enforce the quota and spend cap on the backend, not only in the UI. Reserve at most $2 of each $7 subscription for variable AI cost initially; this is a target, not a measured cost. Payment fees, tax, refunds, hosting and fixed costs must fit the remaining margin. Prefer an explicit allowance over an “unlimited AI” promise.

OpenRouter free models have provider-wide rate limits, including daily request limits. They cannot be assumed to support each customer's Pro allowance. See [official rate limits](https://openrouter.ai/docs/api_reference/limits). Current competitors use free/core plus paid tiers too; see [Todoist plans](https://www.todoist.com/pricing) and [Notion plans](https://www.notion.com/pricing). Competitor prices alone do not establish Orovi's cost or value.

Suggested customer copy:

> Support Orovi. Help keep your calmer workspace running.
>
> Pro helps cover cloud AI, infrastructure, and continued development. Get the benefits listed above for $7/month. This is a recurring paid subscription; pricing, renewal and cancellation terms will be shown before checkout.

Use a warm support message, with transparent purchase terms. Do not describe a subscription with paid benefits as a tax-deductible charitable donation. No live payment button should be shown until checkout, verified payment webhooks, entitlements, usage limits, cancellation and recovery have been implemented and tested.

## Improvements to agree on next

1. **First useful day:** a short first-run flow that captures three tasks, chooses one priority and previews a realistic schedule. Measure first task created and first plan accepted instead of just signup counts.
2. **One capture box:** capture a task, note or journal thought without navigating across separate pages. Ask for clarification before converting an ambiguous thought into a scheduled commitment.
3. **Weekly review:** show completed work, deferred tasks and a draft next-week plan grounded in the user's records. Let the user edit and approve changes.
4. **Simpler navigation:** promote Today, Tasks, Calendar and Journal; put secondary tools behind an expandable section. Verify phone and keyboard use before rollout.

The current authorized work covers cloud-only AI, signup reliability, signup/landing presentation and honest support-oriented copy. These additional features, final pricing and payment implementation await the owner's agreement. Backend hosting remains deferred.
