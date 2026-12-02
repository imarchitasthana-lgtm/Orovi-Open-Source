# Beta signup experiment

## Email-first flow

Hypothesis: removing required palette selection and name collection, and explaining the product, will increase completed beta signups from Instagram traffic.

- Primary measure: new distinct beta registrations divided by comparable Instagram link taps over a matched seven-day window. This is a channel-level proxy, not a unique-visitor conversion rate.
- Diagnostic counts: view → submit → new success; duplicates tracked separately; error/submit ratio.
- Guardrails: no new unsupported product promises, no fabricated proof, no added personal data in diagnostic payloads, no increase in failed submissions.
- Owner: Orovi owner; implementation: Codex.
- Decision: after seven days with comparable traffic, keep only if registrations per tap improves without more signup errors; if flat, inspect traffic quality and ask visitors what stopped them.
- Revert trigger: confirmed signup persistence regression or sustained 5xx increase.
- Low-volume before/after comparison; no statistical significance claim and no A/B result yet.
