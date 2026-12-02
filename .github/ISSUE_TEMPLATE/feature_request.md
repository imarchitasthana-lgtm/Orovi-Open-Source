---
name: Feature Request
about: Propose new capability — reference 4-Feature Core (Task/Journal/Goal/Chat) or Experimental Surface divergence (docs/market-research/01-executive-summary.md line 14; docs/market-research/06-mvp-and-monetization.md gap table)
labels: enhancement
---

## Request Type
- [ ] 4-Feature Core Enhancement (Task / Journal / Goal / AI Chat — recommended MVP scope)
- [ ] Experimental Surface (Calendar / Reading / Habits / Stats / Voice / Focus / Social / Support / Desktop / Import Tools / Onboarding Wizard / Pricing / Cloud AI fallback)
- [ ] Divergence Resolution (recommending removal or confirmation of an Experimental Surface — see docs/market-research/01-executive-summary.md recommendation #1: "Ship version 1 as 'Private AI Command Center' — not a personal OS")

## Brand & Context
- Brand: Orovi (verified; package: `orovi`).
- Divergence note: the shipped surface exceeds the 4-feature MVP recommendation (Task + Journal + Goals + AI Chat). See `~/aroha-marketing/product-alignment.md` (Option B selected: ship 10+ features, document divergence openly; not Option A cut-back, not Option C feature-flags — deferred to post-launch validation).

## Description
<!-- What feature, why it matters, and which user segment (per docs/market-research/02-market-size-and-customers.md: A/knowledge workers $80-200K = P0; C/privacy professionals $15-30/mo = P0; E/students 16-24 = P2 — shipped marketing targets E, analysis prioritizes A+C; note this mismatch) -->

## Evidence / Use Case
<!-- Link to real user need; reference docs if applicable -->

## Technical Reference
- `hub/src/orovi/config/settings.py`: settings fields (`Field(default=..., alias=...)`, `populate_by_name=True`, `extra="ignore"`).
- `hub/src/orovi/di/container.py`: `Container.ai_provider` (lazy singleton, `AIProvider` Protocol — ADR-010); `Container.cache_store` (`CacheStore` Protocol — ADR-009); `Container.cache_admin` (`BulkCacheAdmin` Protocol — destructive rebuild only in `supabase` mode).
- `hub/src/orovi/presentation/api/v1/ai.py`: streaming NDJSON contract (`StreamingResponse` with `media_type="application/x-ndjson"`, `ChatStreamChunk`, terminal `done=true response=...` — ADR-012).
- `.env.example`: `CLOUD_AI_ENABLED=false` (ADR-013 guardrail — opt-in, default off, disclosure required before prompts leave device).
