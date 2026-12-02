# X API v2 keys — one-sitting walkthrough (~20 min)

Everything the launch pipeline needs is four values from the X Developer
Console. This guide takes you from a bare X account to `hub/.env` holding
all four keys, verified by a dry run, with nothing left over. No code
edits required — the pipeline (`hub/src/orovi/infrastructure/social/x_api_v2_provider.py`)
already speaks X API v2 OAuth 1.0a.

**Where the four values land:**

| Console label | `hub/.env` key | What it is |
|---|---|---|
| API Key (a.k.a. consumer key) | `SOCIAL_X_API_KEY` | Identifies the *app* |
| API Secret (a.k.a. consumer secret) | `SOCIAL_X_API_SECRET` | Signs requests as the app |
| Access Token | `SOCIAL_X_ACCESS_TOKEN` | Identifies *your account* |
| Access Token Secret | `SOCIAL_X_ACCESS_TOKEN_SECRET` | Signs requests as your account |

---

## 0. Cost reality check (2026 pricing)

X moved the API to **pay-per-use** — no subscription for new developers.
You buy credits once; they're drawn down per request:

- `Post: Create` — **$0.015** per post
- `Post: Create (with URL)` — **$0.20** per post (X charges extra when the
  text contains a link — most launch posts carry the landing URL)
- Reads: $0.005 per resource (we only write, so irrelevant here)

**Budget for launch week:** the Day-0 thread + Day-1 privacy post is ~6
auto-published posts, ~2 with URLs → roughly **$0.50 total**. Buy **$5 of
credits** and the whole launch campaign costs less than a coffee; that
balance covers dozens of test runs. Set a **spending limit** (e.g. $10) in
the Developer Console so a runaway loop can never bill you.

> If you ever had an old Twitter developer account on the legacy Free /
> Basic / Pro subscriptions, you may still see those tiers instead. The
> flow below is identical; legacy Free can post (1,500/mo) but cannot
> read. Either way, the same four keys come out.

---

## 1. Create the developer account (2 min)

1. Open **https://console.x.com** in a browser and sign in with the X
   account that should own the posts (**@orovi** — the account Orovi will
   tweet from).
2. Accept the **Developer Agreement and Policy**.
3. Complete the short **profile form** (name, how you'll use the API).
   For the use-case field, paste something like: *"Publishing launch
   updates and product announcements for my own app from my own account."*

In the current flow there is no separate review queue — access activates
once the profile form is saved (X has changed this before, so if you hit
a review step, it just takes a few hours).

## 2. Create the app (3 min)

1. From the console dashboard, click **New App**.
2. App name: **`Orovi`** · description: *"Private life OS — launch
   announcements from the product account."*
3. The console generates credentials. **Do not close this page yet.**

## 3. Save the API Key & Secret (1 min)

On the app's **Keys and tokens** tab:

1. Copy **API Key** → `SOCIAL_X_API_KEY` in `hub/.env`.
2. Copy **API Secret** → `SOCIAL_X_API_SECRET`.

Credentials are **only shown once** — if you lose them you must regenerate
(which invalidates the old ones).

## 4. Enable "Read and Write" permissions (2 min) — critical

The pipeline posts; it needs write permission on the app.

1. App → **Settings** tab → **User authentication settings** → **Set up**.
2. **App permissions:** choose **Read and Write** (not read-only).
3. **Type of app:** *Web App* (or *Native App* — either works here).
4. **Callback URL / redirect URL:** any placeholder — it is **never
   called** because the pipeline uses a dashboard-issued access token, not
   an interactive OAuth handshake. Use `https://orovi.local/auth/callback`.
5. **Website URL:** your landing page (or `https://orovi.local`).
6. Save.

## 5. Generate the Access Token & Secret (1 min)

1. Back on **Keys and tokens** tab.
2. Under **Access Token and Secret**, click **Generate** (it may be
   labelled "Generate Access Token and Secret").
3. Copy **Access Token** → `SOCIAL_X_ACCESS_TOKEN`.
4. Copy **Access Token Secret** → `SOCIAL_X_ACCESS_TOKEN_SECRET`.

> ⚠️ **Permission change invalidates tokens.** If you ever change the app
> permissions (e.g. from Read-only to Read and Write), you must
> **regenerate** the access token afterward — the old token keeps the old
> permission level and posting will 403.

## 6. Drop the keys into `hub/.env` (2 min)

Append to `Orovi/Orovi/hub/.env` (already gitignored — never commit it):

```dotenv
# --- X API v2 (launch posting) ---
SOCIAL_ENABLED=true
SOCIAL_PROVIDER=x_api_v2
SOCIAL_X_API_KEY=<API Key>
SOCIAL_X_API_SECRET=<API Secret>
SOCIAL_X_ACCESS_TOKEN=<Access Token>
SOCIAL_X_ACCESS_TOKEN_SECRET=<Access Token Secret>
# Landing URL substituted for the "[url]" token in the drafts.
# Leave unset and posts will contain a literal "[url]".
SOCIAL_LAUNCH_URL=https://your-real-domain.example
```

## 7. Verify (2 min)

From `Orovi/Orovi/hub` (no restart needed — settings are read per-run):

```bash
# 1. Dry run — must now report "configured", not "NOT configured"
.venv/bin/python -m scripts.publish_social

# 2. Render one post for the launch date (still no network)
.venv/bin/python -m scripts.publish_social --post-id x-thread-day0-1 \
    --launch-date 2026-08-24
```

If step 1 says **`provider: x_api_v2 (configured)`**, the four keys are
accepted and you're ready to publish:

```bash
# 3. Fire the launch: posts due on/before the launch date, in order
.venv/bin/python -m scripts.publish_social --live --due-only \
    --launch-date 2026-08-24
```

There is no X sandbox — **the first `--live` run posts for real** to the
account from step 1. That's the intended behaviour; each successful post
prints `published <post-id> <time> -> <tweet id>`.

## Troubleshooting

| Symptom | Cause → fix |
|---|---|
| `X API 401: Invalid or expired token` | Key/token copied wrong or rotated. Re-check the four values; regenerate the access token in the console and re-paste. |
| `X API 403: You are not permitted to perform this action` | App permissions are Read-only (or the token predates the permission change). Set **Read and Write** (step 4) and **regenerate** the access token (step 5). |
| `X API 429: Too Many Requests` / out of credits | Credit balance exhausted. Buy more credits in the Developer Console and check the spending limit. |
| Dry run prints `NOT configured` | `SOCIAL_ENABLED` isn't `true`, `SOCIAL_PROVIDER` isn't `x_api_v2`, or one of the four keys is empty in `hub/.env`. |
| Posted text contains the literal `[url]` | `SOCIAL_LAUNCH_URL` unset. Set it and re-publish. |

## Security notes

- The four keys grant **full posting rights to the @orovi account**.
  Treat them like a password: only in `hub/.env` (gitignored), never in
  code, never in a screenshot.
- Regenerating any credential in the console instantly invalidates the
  old one — that's your revoke lever.
- The pipeline only ever calls `POST /2/tweets` with OAuth 1.0a — no
  read endpoints, no DMs, no OAuth 2.0 scopes beyond what the app's
  "Read and Write" permission implies.
