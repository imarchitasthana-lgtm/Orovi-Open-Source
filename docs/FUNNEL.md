# Orovi beta signup funnel

Verified on 2026-10-07 against deployed commit c01ef5f.

- Entry: Instagram bio points directly to /waitlist (owner confirmed).
- Owner reported 150 link taps. Unique visitors, time window and bot/repeat taps are unknown.
- Database currently has 5 distinct waitlist emails. Accounts are separate: 5 accounts, 3 confirmed. Do not add these populations without deduplication.
- Verified mobile friction: three large palette cards precede signup fields; colour choice and name are required before joining. Product explanation and capabilities are missing on this entry page.
- Current diagnosis: confirmed unnecessary steps and missing product context; impact on conversion remains a hypothesis. Recent available request logs did not establish a signup outage.

## Changes

- Put product outcome and email-only signup first; colour voting is optional after persistence succeeds.
- Add workspace preview, concrete capabilities and reasons to choose Orovi to both entry page and homepage.
- Preserve the current signup backend, duplicate handling and existing privacy link.
- Log bounded anonymous view, submit, success, duplicate and error labels; no custom email, full URL, user identifier or cookie capture. Source is Instagram only when an explicit UTM or Instagram referrer identifies it; otherwise other.

## Measurement limitations

Events are raw counts in Vercel runtime logs, not unique visitors. Browser reloads, repeat attempts, missing referrers, blockers and log retention affect them. Review errors versus submits, and compare new distinct waitlist registrations over matching traffic windows. Do not assert lift until new traffic has arrived.

## Validation

9 focused frontend tests and 25 backend waitlist tests passed. Production build and TypeScript checks passed. Mobile and desktop layouts were inspected; the staged API returned the live database count and rejected invalid signup payloads. No new production test signup was created and no test email was sent. Conversion lift is not yet measured.
