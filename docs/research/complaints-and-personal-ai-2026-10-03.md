# Comparable-app complaints and Orovi changes

Public user reports point to three useful priorities for Orovi: predictable repeated tasks, recoverable data, and control over AI costs and providers. This is a small qualitative sample of individual complaints, not a representative survey, a current defect audit of those apps, or validation from Orovi users. Reports may describe older behavior or a particular configuration.

A [September 2026 Todoist discussion](https://www.reddit.com/r/todoist/comments/1wh16hf/difficulty_with_recurring_tasks/) describes missed daily occurrences advancing unexpectedly and difficulties coordinating recurring subtasks. Orovi's preceding implementation retains completed occurrences, advances from the scheduled date in the chosen timezone, and creates a fresh checklist only when the parent completes. The original monthly day survives short months. This differs intentionally from moving a single record to a new date; arbitrary intervals and reminders remain outside this implementation.

A [September 2026 TickTick backup discussion](https://www.reddit.com/r/ticktick/comments/1wf8c0s/backup_and_reimport_reliable/) raises doubts about what export/import preserves, including attachments and history. A [June 2026 Notion discussion](https://www.reddit.com/r/Notion/comments/1u2sise/terribly_angry_about_what_notion_did/) describes lost content and difficult recovery. These accounts do not establish how often loss occurs. They motivate concrete safeguards: Orovi now exposes deleted tasks for restoration, preserving their details and checklist. Restoration checks ownership and rejects a dependency cycle. Permanent privacy erasure includes recoverable tasks and children, so the recovery interface cannot resurrect erased data.

Orovi now downloads all visible account tasks as a CSV with status, dates, recurrence settings, checklist details, and dependency identifiers. Quoting preserves commas, quotes, and newlines; formula-like text is neutralized for spreadsheet use. The existing text importer can read active task titles/descriptions from the export. CSV is a readable migration aid, not a complete backup restore. Full JSON exports include recoverable records and children; authentication records, downloaded attachment bytes, and provider-held copies are not promised as a restorable backup.

In a [September 2026 Notion discussion](https://www.reddit.com/r/Notion/comments/1vj92pd/usage_credits_byo_key/), users ask to bring their own keys after AI allowance limits. Orovi now supports a personal OpenRouter, NVIDIA, or Groq key and model. Keys are encrypted on the backend, scoped to one account, never returned by settings APIs, and excluded from exports. Chat, streamed chat, on-demand summaries, and requested assistant plans use the selected key. Requests do not silently fail over to another provider or the shared service key. A response-token cap limits output length, while provider spending controls remain necessary to bound total cost. Journal autosave no longer triggers a background AI extraction request.

Saving a key establishes configuration, not proof that it works. The user may choose Test connection, which makes a short billable provider request and records its successful completion. Tests in this repository use simulated provider responses; no real credential, quota, billing, or live-provider reliability has been verified. Removing a saved key does not revoke the original key at the provider or remove the provider's retained data.

The legal notices now prominently describe cloud storage, possible provider retention/training, Orovi's inability to inspect providers' internal copies, and the operator's stated possibility of selling all kinds of user content, including personal journals and chats. They distinguish this possibility from an implemented sale program. Privacy settings save a do-not-sell-or-share preference, on by default; turning it off is not sale consent. Future sales would need concrete purposes/recipients, applicable permissions, and respect for existing collection-time promises. These notices are not a legal approval.

## Setup and release checks

Set `AI_KEY_ENCRYPTION_KEY` to a stable private Fernet key on the hub. Do not put it in a public frontend variable or rotate it without a credential re-encryption plan. With no valid encryption key, saving personal credentials is unavailable; removal remains available. The existing ProductRecord storage is service-role-only, and generic record APIs do not allow the credential kind. Apply the task workflow migration before releasing task recurrence/dependency/restoration against PostgreSQL. The new PostgreSQL function still needs runtime validation against a PostgreSQL test database.

Provider endpoints are fixed to prevent user-supplied URLs from becoming server-side requests. Model identifiers are chosen by the user; not every model supports every chat parameter. This release has no direct OpenAI or Anthropic adapter and no custom endpoint option. OpenRouter may route to further providers. Real-account provider tests, hosted persistence, migration validation, and deployment remain release work.

## Primary provider and disclosure references

- [OpenRouter authentication](https://openrouter.ai/docs/api/reference/authentication)
- [OpenRouter request format](https://openrouter.ai/docs/api/reference/overview)
- [NVIDIA LLM APIs](https://docs.api.nvidia.com/nim/reference/llm-apis)
- [Groq compatibility and endpoint](https://console.groq.com/docs/openai)
- [OpenRouter privacy and model training](https://openrouter.ai/privacy)
- [Groq data handling](https://console.groq.com/docs/your-data)
- [FTC guidance on changing privacy commitments](https://www.ftc.gov/policy/advocacy-research/tech-at-ftc/2024/02/ai-other-companies-quietly-changing-your-terms-service-could-be-unfair-or-deceptive)
