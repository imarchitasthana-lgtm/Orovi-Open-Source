# AI in Orovi

Orovi uses cloud AI. The backend sends messages and allowed context to a configured OpenAI-compatible provider; it keeps API credentials out of browser and desktop clients. Local inference and model downloads have been removed.

## Configuration

Set these on the backend:

- `CLOUD_AI_ENABLED=true`
- `CLOUD_AI_BASE_URL`: provider API base URL, including its API prefix.
- `CLOUD_AI_API_KEY`: backend-only credential.
- `CLOUD_AI_DEFAULT_MODEL`: the deployment's model identifier.
- `AI_REQUEST_TIMEOUT_SECONDS`: request/stream inactivity timeout, default 60 seconds.
- `AI_DISABLED=true`: disables every AI entry point even if credentials exist.

The environment template uses the existing OpenRouter configuration. Model availability and provider pricing must be checked before release. Do not put credentials into public environment variables or product settings.

`AI_DEFAULT_ACTIVE_MODEL` and `OLLAMA_*` are obsolete. The active model is derived from `CLOUD_AI_DEFAULT_MODEL`. Old per-profile local model preferences resolve to the configured cloud model while retaining temperature and other preferences. Unsupported model changes are rejected; there is no fallback to local inference.

## Behavior

- Chat, summaries, journal extraction, and agents share the same cloud provider.
- New chat responses stream through the backend as NDJSON. Partial output is preserved when a stream is interrupted.
- Cloud requests are not automatically replayed, avoiding duplicate provider charges after uncertain failures.
- Rate limits, timeouts, malformed provider responses, and unavailable configuration produce controlled errors.
- AI health reports configuration readiness without a billed inference call. It does not guarantee upstream availability or credential validity.
- Without AI configuration, tasks, calendar, journal, and deterministic daily planning remain available.

## Memory and privacy

AI messages and any included context leave Orovi for the provider. Provider retention, training, and handling policies apply. Orovi exposes memory controls and respects allowed sources when preparing context. Disabling memory does not change where AI processing happens.

Legacy `local_ai` privacy preferences are interpreted as memory disabled, preventing that old choice from enabling cloud recall. Local AI is no longer offered in privacy controls. Account data storage and AI inference are separate concerns; a local SQLite store does not mean AI runs locally.

## Architecture

`OpenAICompatibleProvider` implements the `AIProvider` protocol for chat, streaming, configured models, and health. `NullAIProvider` handles disabled or unconfigured deployments. `FakeAIProvider` supplies deterministic responses in tests.

`Container.ai_provider` selects the configured provider once. Settings, chat, agents, summaries, and journal extraction use this same configuration. Per-profile model prefixes (`cloud:`) are wire identifiers; the provider strips the prefix before sending the request.

Tests use mock HTTP transports and do not require paid requests or real provider credentials. A live provider check is still required before launch.
