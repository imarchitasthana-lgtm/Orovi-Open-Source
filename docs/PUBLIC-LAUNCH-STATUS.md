# Public deployment — October 1, 2026

Website: https://orovi-beta.vercel.app

Signup: https://orovi-beta.vercel.app/signup

Production deployment: `dpl_9eMrpMsA9nMnBpaa2aJKRwg1DvtQ` (application commit `ac78a99`).

## Completed

- Deployed the existing Next.js website and FastAPI backend together using Vercel Services. Public `/api/v1/*` requests route to the hub; remaining website paths route to Next.js. The web service has an internal backend binding for server requests.
- Configured the browser API base as `/`, resolved against the current page origin. Browser traffic remains on the same public origin.
- Bootstrapped the previously empty hosted Supabase database from the canonical ORM schema and stamped the current Alembic revision. Application tables have RLS enabled and no grants to browser roles. Authenticated hub routes enforce profile ownership using the existing server-side service-role credential.
- Kept database credentials in the existing Vercel integration. Generated a separate server-only hub signing secret. Local environment files, caches, footage and test outputs are excluded from upload.
- The hosted process uses Supabase as its authoritative store. SQLite under `/tmp` is an ephemeral cache, not durable user storage. No background sync worker or native reminders were added.
- Revoked browser execution of the preexisting `rls_auto_enable()` trigger helper. Advisors report the intentionally private tables as RLS-without-policy informational notices; leaked-password protection remains a project Auth setting.

## Verified

- Production build completed successfully; deployment promoted to public aliases.
- Deployed `/health` starts with Supabase configured.
- Deployed `/api/v1/waitlist/count` reads the hosted database successfully.
- The website's `/api/waitlist/count` wrapper reaches its internal backend and returns HTTP 200.
- Deployed `/api/v1/auth/me` rejects missing account credentials with HTTP 401.
- Public signup form renders with enabled inputs and account creation button.
- 19 focused frontend tests cover same-origin routing, transport and signup. Eight focused backend tests cover account provisioning, registration and PostgREST defaults. Type checking passed.
- Preserved the newer private complaint form from GitHub; its 35 authentication, access and form tests passed before publishing the combined version.

## Pending human access

The database connector cannot read or change Auth redirect/SMTP configuration, and the local Supabase CLI is not signed in. The Supabase dashboard sign-in panel has been opened for the owner.

After sign-in, verify the Site URL and allowlist include `https://orovi-beta.vercel.app` and `https://orovi-beta.vercel.app/auth/callback`, preserving existing valid entries. Verify email delivery configuration for public users. Do not disable email confirmation just to bypass a delivery problem.

A disposable signup at the reserved `example.com` domain was rejected by Auth's email validator and created no account. A permitted test email address and confirmation click are still needed for a complete live signup-to-workspace check. Public-form availability and backend health do not prove this full flow.

`api.orovilife.com` remains unconfigured; the working public URL above uses same-origin service routing and does not depend on that hostname.
