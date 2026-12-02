# Productivity and signup setup

Implemented locally: task checklists, named task views, recurring task completion, dependency editing and blocking, guided weekly reviews, calendar-file export, Google/Microsoft calendar imports, Google/Apple signup support, and a short onboarding flow. Account closure asks the user to email orovilife@gmail.com; deleting individual records remains available.

## Database release

Run the normal Alembic migration process, including `20261003_task_workflows`, before releasing the hub against PostgreSQL. This installs the service-role-only atomic completion/dependency RPC. It serializes an account's workflow changes and checks task ownership, prerequisite completion, cycle creation, and update versions. SQLite workflow tests pass. The new PostgreSQL function has not yet been executed against a PostgreSQL test database; production migration and hosted persistence remain release checks.

Recurring tasks advance from the scheduled date in the selected IANA timezone, rather than the completion date. Monthly tasks retain their original day across shorter months. Completion retains the old occurrence and creates one pending next occurrence with a fresh checklist. Dependencies belong to the individual occurrence. This release supports daily, weekly, and monthly intervals; it does not implement arbitrary recurrence rules.

Weekly reviews save real task/journal summaries plus the user's wins, lessons, and next priority. Concurrent edits return a conflict rather than silently overwriting another saved review.

## Google and Apple signup

Email/password signup continues to use the existing Supabase Auth configuration. Configure Google and Apple in Supabase Auth Providers, following the official guides below. Register each provider application and enter its credentials privately in Supabase; never put client secrets in frontend environment variables. Use the Supabase callback URL shown in that project's provider settings.

Add the deployed web origin's `/auth/callback` to the Supabase redirect allowlist and verify Site URL. The frontend uses PKCE and only enables provider buttons when Supabase reports that provider enabled. A callback establishes the normal Orovi session, then shows onboarding for an account that has not completed it. Onboarding requires the policy acknowledgements and makes the first task optional. Verify an actual provider login, email confirmation, session recovery, and logout before claiming live signup readiness. Apple credentials require ongoing rotation as described by Supabase.

## Google and Microsoft calendars

These credentials are separate from social sign-in. Configure the hub privately with:

- `CALENDAR_PUBLIC_URL`: the deployed HTTPS web origin that routes `/api/v1` to the hub. Local HTTP is accepted only for localhost/127.0.0.1.
- `CALENDAR_TOKEN_ENCRYPTION_KEY`: a Fernet key; keep it stable and private. Changing it without re-encryption requires users to reconnect.
- `GOOGLE_CALENDAR_CLIENT_ID` and `GOOGLE_CALENDAR_CLIENT_SECRET`.
- `MICROSOFT_CALENDAR_CLIENT_ID` and `MICROSOFT_CALENDAR_CLIENT_SECRET`.

Register exact callbacks `${CALENDAR_PUBLIC_URL}/api/v1/calendar-connections/callback/google` and `/callback/microsoft`, respectively. Enable the Google Calendar API and request `calendar.readonly`; Microsoft requests `Calendars.Read` and `offline_access`. Complete the providers' applicable application/consent configuration.

Connections use one-use expiring state, PKCE, ownership checks, and encrypted tokens. Token refresh happens on demand. Imports run when the user selects **Sync now**, covering the past 30 and next 90 days from Google's primary calendar or Microsoft's default calendar view. They do not write provider events or run background automatic scheduling. Repeated imports preserve stable identifiers; cancellation removes imported events, and later restoration revives them. Sync failures may leave a partial import; retry reconciles it. Disconnect removes stored tokens and imported events. Google consent revocation is attempted before removal; Microsoft consent must also be removed in the Microsoft account. Personal exports exclude OAuth secrets.

Providers are unavailable until configured. Validate real connection, refresh, timezone behavior, cancellation, isolation, and disconnect with a permitted test account before advertising live sync.

## Official setup references

- [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Supabase Apple sign-in](https://supabase.com/docs/guides/auth/social-login/auth-apple)
- [Supabase PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
- [Google web-server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google Calendar events](https://developers.google.com/workspace/calendar/api/v3/reference/events/list)
- [Microsoft authorization code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)
- [Microsoft calendar view](https://learn.microsoft.com/en-us/graph/api/user-list-calendarview?view=graph-rest-1.0)
