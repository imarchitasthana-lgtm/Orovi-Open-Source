import { useEffect, useMemo, useState } from "react";

const PRODUCT_NAME = "Orovi";
const STORAGE_KEY = "orovi-checklist-state";

const SECTIONS = [
  {
    id: "brand",
    label: "Brand, Legal & Ownership",
    icon: "🛡️",
    description:
      "Make the name safe to publish and the business ready to receive users",
    items: [
      {
        id: "b1",
        critical: true,
        text: "Complete trademark, App Store, Google Play, domain, social-handle, and product-directory searches for Orovi",
      },
      {
        id: "b2",
        critical: true,
        text: "Confirm Orovi has passed a linguistic, cultural-sensitivity, and pronunciation review in target markets",
      },
      {
        id: "b3",
        critical: true,
        text: "Secure the primary production domain and redirect approved alternate domains",
      },
      {
        id: "b4",
        text: "Reserve consistent Orovi handles on every launch channel and enable account security",
      },
      {
        id: "b5",
        text: "Replace every old product name in user-facing copy, metadata, emails, screenshots, assets, and support material",
      },
      {
        id: "b6",
        text: "Use one approved Orovi logo, wordmark, color palette, typography system, and favicon set",
      },
      {
        id: "b7",
        critical: true,
        text: "Publish attorney-reviewed Privacy Policy, Terms of Service, Cookie Policy, and Acceptable Use Policy",
      },
      {
        id: "b8",
        critical: true,
        text: "Set a real legal entity, support email, privacy contact, and policy effective date",
      },
      {
        id: "b9",
        text: "Document ownership and licensing for code, fonts, icons, illustrations, screenshots, generated media, and dependencies",
      },
      {
        id: "b10",
        text: "Define launch geography, minimum user age, supported currencies, and any regional restrictions",
      },
      {
        id: "b11",
        text: "Decide the pricing, free-tier, trial, refund, cancellation, and future billing policy before collecting payment",
      },
    ],
  },
  {
    id: "scope",
    label: "Product Scope & Readiness",
    icon: "🧭",
    description: "Do not promise flows that are still placeholders or missing",
    items: [
      {
        id: "p1",
        critical: true,
        text: "Write a launch-scope document naming the features that are included, beta-only, mocked, or explicitly deferred",
      },
      {
        id: "p2",
        critical: true,
        text: "Audit every navigation link, CTA, command-palette action, deep link, and redirect for a valid destination",
      },
      {
        id: "p3",
        critical: true,
        text: "Resolve or remove known missing routes such as calendar, help/support, reading/new, and projects/new",
      },
      {
        id: "p4",
        text: "Decide whether projects and goals launch as real workspaces or as clearly labeled coming-soon surfaces",
      },
      {
        id: "p5",
        text: "Decide whether reading data, search, statistics, settings, trust center, and notifications are production-backed or beta features",
      },
      {
        id: "p6",
        text: "Define the minimum successful first session: account creation, first capture, first useful response, and return visit",
      },
      {
        id: "p7",
        text: "Create a route inventory with auth requirements, indexability, owner, API dependencies, and test coverage for every route",
      },
      {
        id: "p8",
        text: "Add a visible feedback path wherever a feature is unavailable, degraded, mocked, or waiting for synchronization",
      },
      {
        id: "p9",
        text: "Remove placeholder copy, fake dates, seeded personal names, demo credentials, and internal implementation language from production",
      },
      {
        id: "p10",
        text: "Verify all product promises match the actual local-first, offline, AI, privacy, and cross-device behavior",
      },
      {
        id: "p11",
        text: "Run a fresh-user walkthrough from a clean browser profile with no seeded local storage",
      },
      {
        id: "p12",
        text: "Run a returning-user walkthrough with existing tasks, journal entries, reading progress, preferences, and conversations",
      },
    ],
  },
  {
    id: "auth",
    label: "Authentication & Accounts",
    icon: "🔐",
    description: "Protect accounts and make recovery dependable",
    items: [
      {
        id: "a1",
        critical: true,
        text: "Sign-up works end-to-end: validation → account creation → confirmation email → first authenticated session",
      },
      {
        id: "a2",
        critical: true,
        text: "Sign-in works with valid credentials and shows a useful, non-sensitive error for invalid credentials",
      },
      {
        id: "a3",
        critical: true,
        text: "Protected routes redirect unauthenticated users to sign-in and preserve the intended destination safely",
      },
      {
        id: "a4",
        critical: true,
        text: "Sign-out revokes or clears local sessions and redirects to the public landing page",
      },
      {
        id: "a5",
        critical: true,
        text: "Session restoration works after refresh, browser restart, expired tokens, and temporary network loss",
      },
      {
        id: "a6",
        text: "Forgot-password email, reset link, expired-link handling, and new-password flow work",
      },
      {
        id: "a7",
        text: "Email verification, duplicate-account, weak-password, and malformed-email cases show inline guidance",
      },
      {
        id: "a8",
        text: "Account profile, email change, password change, and account deletion flows have clear confirmation states",
      },
      {
        id: "a9",
        text: "Multiple-device sign-in, device naming, device revocation, and stale-token behavior are tested",
      },
      {
        id: "a10",
        critical: true,
        text: "No secret, service-role key, private token, or development credential is shipped to the browser",
      },
      {
        id: "a11",
        text: "Rate limits and abuse controls protect sign-in, sign-up, reset, AI, and email endpoints",
      },
      {
        id: "a12",
        text: "Authentication events are logged without recording passwords, tokens, journal content, or unnecessary personal data",
      },
    ],
  },
  {
    id: "data",
    label: "Data, Security & Privacy",
    icon: "🔒",
    description: "Earn trust with verifiable controls, not just privacy copy",
    items: [
      {
        id: "d1",
        critical: true,
        text: "Verify row-level authorization for every user-owned table and every read, write, update, archive, and delete path",
      },
      {
        id: "d2",
        critical: true,
        text: "Test that one account cannot enumerate, infer, or mutate another account's tasks, journal, goals, memories, files, or conversations",
      },
      {
        id: "d3",
        critical: true,
        text: "Verify production TLS, secure cookies, correct CORS, security headers, and no mixed content",
      },
      {
        id: "d4",
        critical: true,
        text: "Confirm production secrets are stored in the deployment secret manager and are rotated before launch",
      },
      {
        id: "d5",
        text: "Document what is stored locally, in Supabase, in backups, in logs, and by optional connected services",
      },
      {
        id: "d6",
        text: "Confirm AI prompts, journal content, memories, and analytics are never sent to an unapproved third party",
      },
      {
        id: "d7",
        text: "Make AI memory opt-in or clearly controllable, with view, edit, archive/delete, export, and disable controls",
      },
      {
        id: "d8",
        critical: true,
        text: "Data export produces a complete, readable, and portable archive for every supported data category",
      },
      {
        id: "d9",
        critical: true,
        text: "Account deletion explains retention, removes active data, handles backups, and confirms completion",
      },
      {
        id: "d10",
        text: "Retention periods, backup expiration, deletion propagation, and legal holds are documented and tested",
      },
      {
        id: "d11",
        text: "Trust Center copy matches implemented behavior and clearly labels any mock or pending control",
      },
      {
        id: "d12",
        text: "Complete a threat model, dependency audit, secret scan, vulnerability scan, and manual authorization review",
      },
      {
        id: "d13",
        text: "Define an incident-response process for data exposure, account takeover, service outage, and AI safety reports",
      },
    ],
  },
  {
    id: "workflows",
    label: "Core Workflow QA",
    icon: "✅",
    description: "Test the work users came for, from empty state to recovery",
    items: [
      {
        id: "w1",
        critical: true,
        text: "Dashboard loads for a new user, a returning user, a slow API, an empty account, and a failed API",
      },
      {
        id: "w2",
        critical: true,
        text: "Tasks: create, view, edit, complete, reopen, delete, filter, sort, and persist due dates correctly",
      },
      {
        id: "w3",
        text: "Tasks handle duplicate submissions, optimistic-update failure, stale data, pagination, and concurrent edits",
      },
      {
        id: "w4",
        critical: true,
        text: "Journal: create, edit, autosave, reload, browse dates, search, open recent entries, and recover unsaved work",
      },
      {
        id: "w5",
        text: "Journal handles empty content, long content, special characters, markdown, mobile keyboards, and offline editing",
      },
      {
        id: "w6",
        text: "Habits: create, mark today complete, undo completion, calculate streaks across time zones, and handle missed days",
      },
      {
        id: "w7",
        text: "Goals: create, view, edit, archive/delete, update progress, manage milestones, and show honest empty states",
      },
      {
        id: "w8",
        text: "Projects: create, edit, organize tasks, update progress, manage milestones, and handle unavailable backend behavior",
      },
      {
        id: "w9",
        text: "Reading: add a book, edit metadata, update page progress, mark finished, filter, reopen, and preserve notes",
      },
      {
        id: "w10",
        text: "Calendar: list, create, edit, delete, timezone-convert, and display events without duplicate or missing entries",
      },
      {
        id: "w11",
        critical: true,
        text: "AI chat: start, stream, stop, retry, continue, reload, and recover cleanly from timeout, rate limit, invalid response, and network failure",
      },
      {
        id: "w12",
        text: "AI chat persists the user message before provider failure and never displays a fabricated successful answer",
      },
      {
        id: "w13",
        text: "Search and command palette return relevant results, support keyboard navigation, and handle zero, slow, and failed results",
      },
      {
        id: "w14",
        text: "Statistics use correct time zones, date ranges, empty data, partial data, and clearly labeled derived or mock metrics",
      },
      {
        id: "w15",
        text: "Settings persist intended preferences after reload and distinguish local-only, server-backed, and unavailable controls",
      },
      {
        id: "w16",
        text: "Notifications can be read, dismissed, and restored correctly without duplicate or stale counts",
      },
      {
        id: "w17",
        text: "Every form has client and server validation, inline errors, disabled submit state, loading state, and success confirmation",
      },
      {
        id: "w18",
        text: "Every async list has loading, empty, error, retry, partial-data, and slow-network states",
      },
      {
        id: "w19",
        critical: true,
        text: "No uncaught browser-console errors, hydration mismatches, failed requests, or unhandled promise rejections remain",
      },
      {
        id: "w20",
        text: "Test destructive actions with cancel, double-click, keyboard activation, refresh during request, and server failure",
      },
    ],
  },
  {
    id: "ai",
    label: "AI & Local-First Behavior",
    icon: "🧠",
    description: "Make the assistant useful, bounded, transparent, and safe",
    items: [
      {
        id: "i1",
        critical: true,
        text: "Verify the production AI provider is the approved local model path and no cloud inference path is enabled accidentally",
      },
      {
        id: "i2",
        text: "First-run model download, model availability, version mismatch, disk space, and restart behavior are handled clearly",
      },
      {
        id: "i3",
        text: "AI health status distinguishes ready, unavailable, disabled, loading, timed out, and misconfigured states",
      },
      {
        id: "i4",
        text: "The assistant uses only the context the user allowed and explains when context, memory, or a source was used",
      },
      {
        id: "i5",
        text: "Prompt and context budgets are enforced so long journals, chats, and memories do not break requests",
      },
      {
        id: "i6",
        text: "AI-generated tasks, goals, memories, and recommendations require review before durable changes",
      },
      {
        id: "i7",
        text: "AI output is labeled as generated, avoids overconfident claims, and provides a recovery path when uncertain",
      },
      {
        id: "i8",
        text: "Prompt injection, malicious journal content, sensitive-data requests, and cross-user context leakage are tested",
      },
      {
        id: "i9",
        text: "Streaming cancellation closes connections, stops provider work where possible, and leaves consistent persisted state",
      },
      {
        id: "i10",
        text: "AI usage, latency, token counts, model errors, and cost-relevant metrics are monitored without logging private content",
      },
      {
        id: "i11",
        text: "AI safety and support escalation copy tells users how to report harmful, incorrect, or privacy-sensitive behavior",
      },
    ],
  },
  {
    id: "experience",
    label: "UX, Accessibility & Responsive",
    icon: "📐",
    description:
      "Make the calm experience work for every supported device and input",
    items: [
      {
        id: "u1",
        critical: true,
        text: "Test mobile at 375px, tablet at 768px, tablet landscape, desktop at 1280px, and wide desktop",
      },
      {
        id: "u2",
        text: "Test Chrome, Safari, and Firefox on supported desktop and mobile combinations",
      },
      {
        id: "u3",
        critical: true,
        text: "Every interactive control is keyboard reachable with a visible focus indicator and logical focus order",
      },
      {
        id: "u4",
        text: "Skip-to-content navigation, semantic landmarks, heading hierarchy, and page titles work with screen readers",
      },
      {
        id: "u5",
        text: "Buttons, links, inputs, dialogs, menus, tabs, comboboxes, checkboxes, and alerts have accessible names and states",
      },
      {
        id: "u6",
        text: "Color contrast meets WCAG AA, and meaning is never communicated by color alone",
      },
      {
        id: "u7",
        text: "Reduced motion, high contrast, font scale, density, and screen zoom do not break layout or interaction",
      },
      {
        id: "u8",
        text: "Dark mode and light mode render every page correctly without a white flash or unreadable contrast",
      },
      {
        id: "u9",
        text: "Touch targets are thumb-reachable, gestures have button alternatives, and mobile forms avoid keyboard obstruction",
      },
      {
        id: "u10",
        text: "Long names, long journal entries, empty data, errors, translated-length copy, and narrow cards do not overflow",
      },
      {
        id: "u11",
        text: "Destructive actions, privacy controls, AI suggestions, and sync status communicate consequences in plain language",
      },
      {
        id: "u12",
        text: "Custom 404, offline, unauthorized, unavailable, and maintenance states offer a useful next action",
      },
    ],
  },
  {
    id: "pwa",
    label: "PWA, Desktop & Offline",
    icon: "💻",
    description:
      "Ship a dependable installed experience, not only a browser tab",
    items: [
      {
        id: "r1",
        critical: true,
        text: "Provide a valid manifest with Orovi name, short name, id, start URL, display mode, theme, icons, and screenshots",
      },
      {
        id: "r2",
        text: "Verify the service worker registers, updates, unregisters safely, and does not cache private responses incorrectly",
      },
      {
        id: "r3",
        text: "Install prompts work where supported and do not repeatedly interrupt users who dismissed them",
      },
      {
        id: "r4",
        critical: true,
        text: "Offline mode clearly identifies cached content, unavailable actions, queued writes, and synchronization state",
      },
      {
        id: "r5",
        text: "Offline writes use an idempotent outbox, preserve ordering, show conflicts, and retry without duplicating records",
      },
      {
        id: "r6",
        text: "Reconnect behavior refreshes stale data, drains queued work, and surfaces failures for manual resolution",
      },
      {
        id: "r7",
        text: "Tauri/desktop first-run setup handles data directory, backend discovery, model setup, permissions, and restart",
      },
      {
        id: "r8",
        text: "Test installed PWA, desktop shell, browser refresh, app update, crash recovery, and low-disk-space behavior",
      },
      {
        id: "r9",
        text: "Verify deep links, external links, notifications, back navigation, and window close/minimize behavior in installed clients",
      },
    ],
  },
  {
    id: "onboarding",
    label: "Onboarding & Activation",
    icon: "👋",
    description:
      "Help a new user reach the first useful moment quickly and safely",
    items: [
      {
        id: "ob1",
        critical: true,
        text: "A new user reaches a useful first action within 60 seconds of account creation without needing prior product knowledge",
      },
      {
        id: "ob2",
        text: "First-run setup explains local AI, optional cloud AI, sync, privacy, and what data leaves the Orovi-controlled environment",
      },
      {
        id: "ob3",
        text: "Onboarding has a visible progress indicator, sensible defaults, and a skip path for non-essential questions",
      },
      {
        id: "ob4",
        text: "Starter templates or sample prompts help a new user create a first goal, task, journal entry, or focus session",
      },
      {
        id: "ob5",
        text: "The first success moment is instrumented without sending private journal text, prompts, or unnecessary identifiers to analytics",
      },
      {
        id: "ob6",
        text: "Returning users are not forced through onboarding again and can revise setup choices from settings",
      },
      {
        id: "ob7",
        text: "First-use help, tooltips, and support links explain complex features without blocking the main workflow",
      },
      {
        id: "ob8",
        text: "Follow-up messaging is consent-aware, useful, and disabled when the user has not opted into non-essential email",
      },
    ],
  },
  {
    id: "email",
    label: "Email & Notifications",
    icon: "✉️",
    description: "Make account-critical communication reliable and respectful",
    items: [
      {
        id: "em1",
        critical: true,
        text: "Production email provider and sending domain are configured with SPF, DKIM, and DMARC",
      },
      {
        id: "em2",
        critical: true,
        text: "Confirmation, password reset, security, and account-deletion emails arrive promptly and use production links",
      },
      {
        id: "em3",
        text: "Transactional email templates are branded Orovi, readable on mobile, and contain a support contact",
      },
      {
        id: "em4",
        text: "Marketing or lifecycle email has explicit consent, a working unsubscribe path, and suppression handling",
      },
      {
        id: "em5",
        text: "Email failures are observable without logging passwords, reset tokens, journal content, or AI prompts",
      },
      {
        id: "em6",
        text: "In-app notifications have loading, empty, success, error, read, dismissed, and retry states",
      },
    ],
  },
  {
    id: "analytics",
    label: "Analytics & Monitoring",
    icon: "📈",
    description:
      "Measure activation and reliability without collecting private life data",
    items: [
      {
        id: "an1",
        critical: true,
        text: "One consent-aware analytics product is selected, configured, and confirmed firing in production",
      },
      {
        id: "an2",
        text: "Signup, first useful action, activation, retention, and campaign-source events are defined and tested",
      },
      {
        id: "an3",
        text: "Core feature usage is measured with aggregate events, never raw journal entries, prompts, memories, or task text",
      },
      {
        id: "an4",
        critical: true,
        text: "Frontend and backend error monitoring captures actionable failures with secrets and private content redacted",
      },
      {
        id: "an5",
        text: "Uptime and Core Web Vitals monitoring has alert thresholds, an owner, and a response procedure",
      },
      {
        id: "an6",
        text: "Analytics, error monitoring, and cookies are accurately described in the privacy and consent experience",
      },
    ],
  },
  {
    id: "monetization",
    label: "Monetization & Billing",
    icon: "💳",
    description: "Make paid access reliable before money or entitlements depend on it",
    items: [
      {
        id: "m1",
        critical: true,
        text: "Choose pricing tiers, beta access rules, trial terms, currency, tax treatment, refunds, and cancellation policy",
      },
      {
        id: "m2",
        critical: true,
        text: "Stripe products, prices, checkout, customer portal, and webhook signing secrets are configured server-side",
      },
      {
        id: "m3",
        critical: true,
        text: "Upgrade, downgrade, cancellation, trial expiration, failed payment, refund, and reactivation flows are tested end-to-end",
      },
      {
        id: "m4",
        text: "Entitlements are enforced by the hub from verified billing state, never by a client-side flag",
      },
      {
        id: "m5",
        text: "Billing portal lets users update payment details, view invoices, cancel, and understand access changes",
      },
      {
        id: "m6",
        text: "Receipts, invoices, tax details, pricing copy, and renewal dates are accurate and accessible",
      },
      {
        id: "m7",
        text: "Webhook retries are idempotent, observable, replayable, and safe during out-of-order delivery",
      },
      {
        id: "m8",
        text: "Payment data is handled only by the approved processor; no card numbers or payment secrets reach Orovi logs or storage",
      },
      {
        id: "m9",
        critical: true,
        text: "A staging payment rehearsal covers successful checkout, webhook delivery, failed payment, refund, cancellation, and rollback",
      },
    ],
  },
  {
    id: "retention",
    label: "Retention & Re-engagement",
    icon: "↻",
    description: "Give users a useful reason to return without creating notification pressure",
    items: [
      {
        id: "rt1",
        text: "Define the activation event, day-7 retention signal, day-30 retention signal, and one primary product metric",
      },
      {
        id: "rt2",
        text: "Lifecycle emails are consent-aware, useful, rate-limited, and never include journal text, AI prompts, or sensitive content",
      },
      {
        id: "rt3",
        text: "Welcome, reminder, reactivation, and beta-invite sequences have owners, templates, stop conditions, and unsubscribe handling",
      },
      {
        id: "rt4",
        text: "Users can control email frequency, push notifications, in-app notifications, and quiet hours from settings",
      },
      {
        id: "rt5",
        text: "NPS or feedback surveys have a clear purpose, sampling limit, accessible dismissal, and privacy-safe analytics",
      },
      {
        id: "rt6",
        text: "In-app changelog or What’s New surface explains meaningful changes with release dates and links to help",
      },
      {
        id: "rt7",
        text: "Feature announcements are dismissible, targeted only when relevant, and never block core work",
      },
      {
        id: "rt8",
        text: "Churn and reactivation experiments have hypotheses, consent boundaries, success criteria, and rollback plans",
      },
    ],
  },
  {
    id: "mobile",
    label: "Mobile, PWA & Notifications",
    icon: "📱",
    description: "Make Orovi dependable on the home screen, not only in a desktop browser",
    items: [
      {
        id: "mo1",
        critical: true,
        text: "Manifest has a stable Orovi id, name, start URL, scope, display mode, theme colors, categories, and correct icons",
      },
      {
        id: "mo2",
        critical: true,
        text: "Installability is verified on supported browsers with 192px, 512px, maskable, Apple touch, and favicon assets",
      },
      {
        id: "mo3",
        text: "Installed PWA opens the intended public or authenticated route without an unexpected login loop",
      },
      {
        id: "mo4",
        text: "Offline fallback explains what is cached, what is unavailable, and how queued work will synchronize",
      },
      {
        id: "mo5",
        text: "Service-worker updates are versioned, safe for private data, and recover from stale or failed caches",
      },
      {
        id: "mo6",
        text: "Push notification permission is requested only after context, is optional, and has a working settings/revocation path",
      },
      {
        id: "mo7",
        text: "Mobile keyboard, safe-area insets, touch targets, orientation changes, deep links, and back navigation are tested",
      },
      {
        id: "mo8",
        text: "Low battery, low storage, interrupted sync, app termination, and reconnect behavior have useful recovery states",
      },
    ],
  },
  {
    id: "documentation",
    label: "Documentation & Support",
    icon: "📚",
    description: "Help users succeed and make support predictable",
    items: [
      {
        id: "dc1",
        critical: true,
        text: "Publish a searchable help center covering setup, sign-in, reset, AI models, cloud privacy, offline mode, sync, export, and deletion",
      },
      {
        id: "dc2",
        text: "First-use tooltips or a product tour explain complex features without blocking the user or repeating after dismissal",
      },
      {
        id: "dc3",
        text: "Keyboard shortcuts are documented, discoverable, customizable where appropriate, and never conflict with assistive technology",
      },
      {
        id: "dc4",
        text: "In-app bug reporting captures steps, route, app version, and privacy-safe diagnostics without private content by default",
      },
      {
        id: "dc5",
        critical: true,
        text: "Support inbox, support address, response target, triage owner, escalation path, and abuse-report process are operational",
      },
      {
        id: "dc6",
        text: "Public status, changelog, known-limitations, and maintenance pages are linked from support where appropriate",
      },
      {
        id: "dc7",
        text: "Support replies use consistent privacy, AI, billing, deletion, and incident language approved by the operator",
      },
      {
        id: "dc8",
        text: "Documentation is tested against a clean account and reviewed after every breaking release",
      },
    ],
  },
  {
    id: "seo",
    label: "SEO, Marketing & Analytics",
    icon: "🔍",
    description:
      "Help the right people discover Orovi and measure what happens next",
    items: [
      {
        id: "s1",
        critical: true,
        text: "Set a unique Orovi title on every public page, under approximately 60 characters where practical",
      },
      {
        id: "s2",
        critical: true,
        text: "Write a useful 150–160 character meta description with the audience, concrete benefit, and CTA",
      },
      {
        id: "s3",
        text: "Add Open Graph and X/Twitter card metadata with a tested 1200×630 social image and correct alt text",
      },
      {
        id: "s4",
        text: "Set canonical URLs, language metadata, favicon, theme color, and a valid metadata base for production",
      },
      {
        id: "s5",
        critical: true,
        text: "Generate a sitemap containing only public, indexable, canonical routes and submit it to Search Console",
      },
      {
        id: "s6",
        critical: true,
        text: "Configure robots.txt to allow public pages and block APIs, authentication, onboarding, and private workspaces",
      },
      {
        id: "s7",
        text: "Add appropriate SoftwareApplication/WebApplication and Organization structured data with no invented claims",
      },
      {
        id: "s8",
        text: "Verify one H1 per public page, logical H2/H3 nesting, descriptive links, and crawlable text content",
      },
      {
        id: "s9",
        text: "Give every meaningful image descriptive alt text and mark decorative imagery as decorative",
      },
      {
        id: "s10",
        critical: true,
        text: "Pass Lighthouse/PageSpeed checks for mobile performance, accessibility, best practices, and SEO",
      },
      {
        id: "s11",
        text: "Keep public pages fast on a simulated mobile 4G connection with optimized fonts, images, and scripts",
      },
      {
        id: "s12",
        text: "Test every public link, redirect, social preview, email link, and legal-policy link in production",
      },
      {
        id: "s13",
        text: "Landing page has one benefit-led hero, one primary CTA, product proof, audience-specific copy, FAQ, and footer contact",
      },
      {
        id: "s14",
        text: "Email capture reaches the intended list, validates consent where required, handles duplicates, and shows success/error states",
      },
      {
        id: "s15",
        critical: true,
        text: "Analytics or PostHog tracks consent-aware page views, sign-up funnel, activation, retention, errors, and campaign sources",
      },
      {
        id: "s16",
        text: "Analytics excludes journal text, AI prompts, private identifiers, secrets, and any data not covered by consent",
      },
      {
        id: "s17",
        text: "Claim and verify the production property in Google Search Console and monitor indexing, CWV, and crawl errors",
      },
    ],
  },
  {
    id: "performance",
    label: "Performance, Reliability & Observability",
    icon: "📊",
    description:
      "Know when the product is slow, broken, or drifting before users report it",
    items: [
      {
        id: "o1",
        critical: true,
        text: "Production build completes from a clean checkout with locked dependencies and no warnings treated as failures",
      },
      {
        id: "o2",
        critical: true,
        text: "Typecheck, lint, unit tests, integration tests, accessibility tests, and end-to-end smoke tests pass in CI",
      },
      {
        id: "o3",
        text: "Set performance budgets for JavaScript, CSS, fonts, images, route load, API latency, and AI first-token latency",
      },
      {
        id: "o4",
        text: "Track frontend exceptions, API failures, slow requests, failed mutations, hydration errors, and deployment health",
      },
      {
        id: "o5",
        text: "Health checks cover web, hub, database, auth, storage, sync, and local AI readiness",
      },
      {
        id: "o6",
        text: "Backups are automated, encrypted, retention-bound, and restored successfully in a documented drill",
      },
      {
        id: "o7",
        text: "Database migrations run against a staging clone, are reversible where possible, and are verified before production",
      },
      {
        id: "o8",
        text: "Load-test critical endpoints and verify rate limits, connection pools, queues, and streaming behavior under concurrency",
      },
      {
        id: "o9",
        text: "Define uptime, latency, recovery-time, recovery-point, and data-loss objectives for the launch tier",
      },
      {
        id: "o10",
        text: "Create dashboards and alerts with an on-call owner, escalation path, maintenance procedure, and status-page plan",
      },
      {
        id: "o11",
        text: "Verify cache invalidation, service-worker updates, CDN behavior, and rollback after a production deployment",
      },
    ],
  },
  {
    id: "operations",
    label: "Launch Operations & Support",
    icon: "🚀",
    description: "Turn a successful deploy into a sustainable launch",
    items: [
      {
        id: "l1",
        critical: true,
        text: "Create staging and production environments with separate databases, credentials, domains, analytics, and AI configuration",
      },
      {
        id: "l2",
        critical: true,
        text: "Verify production environment variables point to production services, never localhost, test data, or development databases",
      },
      {
        id: "l3",
        text: "Run database migrations, seed only intentional public/demo data, and verify schema compatibility",
      },
      {
        id: "l4",
        text: "Prepare a rollback version, migration rollback plan, deployment checklist, and named release owner",
      },
      {
        id: "l5",
        text: "Write a smoke-test script for sign-in, dashboard, task, journal, AI, settings, logout, and public-page checks",
      },
      {
        id: "l6",
        text: "Prepare support docs for sign-in, reset, privacy/export/delete, offline mode, AI availability, and known limitations",
      },
      {
        id: "l7",
        text: "Set up a monitored support inbox with response targets, triage labels, escalation rules, and abuse-report handling",
      },
      {
        id: "l8",
        text: "Create a public changelog, incident communication template, maintenance notice, and status update process",
      },
      {
        id: "l9",
        text: "Prepare launch content, product screenshots, demo account policy, press/partner copy, and a single source of truth for claims",
      },
      {
        id: "l10",
        text: "Invite a small beta cohort, collect structured feedback, and define the evidence required to expand access",
      },
      {
        id: "l11",
        critical: true,
        text: "Complete a launch-day rehearsal from a clean checkout through deploy, smoke test, rollback decision, and support handoff",
      },
      {
        id: "l12",
        critical: true,
        text: "Record explicit go/no-go approval from product, engineering, security/privacy, and operations owners",
      },
      {
        id: "l13",
        text: "Schedule a 24-hour and 7-day post-launch review for activation, retention, errors, performance, support, and privacy signals",
      },
      {
        id: "l14",
        critical: true,
        text: "Payments remain explicitly unavailable until billing, tax, refunds, cancellation, invoices, entitlement checks, and webhook recovery are production-tested",
      },
      {
        id: "l15",
        text: "Do not advertise paid tiers, trials, discounts, or premium entitlements while payment is intentionally deferred",
      },
    ],
  },
];

const COLORS = {
  accent: "#00C9B1",
  accentDim: "rgba(0,201,177,0.12)",
  background: "#080B10",
  surface: "#0E1117",
  surfaceRaised: "#161B24",
  border: "rgba(255,255,255,0.08)",
  text: "#E8EDF4",
  muted: "#8A93A3",
  critical: "#F59E0B",
};

function getStoredState() {
  try {
    if (window.storage?.get) return window.storage.get(STORAGE_KEY);
  } catch {}
  return Promise.resolve({ value: window.localStorage.getItem(STORAGE_KEY) });
}

function saveStoredState(value) {
  try {
    if (window.storage?.set) return window.storage.set(STORAGE_KEY, value);
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {}
  return Promise.resolve();
}

export default function OroviLaunchChecklist() {
  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);
  const [checked, setChecked] = useState({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getStoredState()
      .then((result) => {
        if (!result?.value) return;
        try {
          const parsed = JSON.parse(result.value);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            // Keep only known item IDs mapped to true booleans — a
            // corrupted or hostile saved payload (nested objects,
            // wrong types, prototype-pollution keys like __proto__)
            // is dropped instead of flowing into state.
            const valid = {};
            for (const section of SECTIONS) {
              for (const item of section.items) {
                if (parsed[item.id] === true) valid[item.id] = true;
              }
            }
            setChecked(valid);
          }
        } catch {
          // Ignore malformed saved state and start with a clean checklist.
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) saveStoredState(JSON.stringify(checked));
  }, [checked, loaded]);

  const totals = useMemo(() => {
    const items = SECTIONS.flatMap((section) => section.items);
    const complete = items.filter((item) => checked[item.id]).length;
    const critical = items.filter((item) => item.critical);
    const criticalComplete = critical.filter((item) => checked[item.id]).length;
    return {
      complete,
      total: items.length,
      criticalComplete,
      criticalTotal: critical.length,
    };
  }, [checked]);

  const currentSection =
    SECTIONS.find((section) => section.id === activeSection) ?? SECTIONS[0];
  const sectionDone = currentSection.items.filter(
    (item) => checked[item.id],
  ).length;
  const totalPct = totals.total
    ? Math.round((totals.complete / totals.total) * 100)
    : 0;
  const sectionPct = Math.round(
    (sectionDone / currentSection.items.length) * 100,
  );

  const toggle = (id) =>
    setChecked((previous) => ({ ...previous, [id]: !previous[id] }));
  const scoreColor = (percentage) =>
    percentage >= 100
      ? COLORS.accent
      : percentage >= 50
        ? COLORS.critical
        : "#EF4444";

  return (
    <main
      style={{
        minHeight: "100vh",
        background: COLORS.background,
        color: COLORS.text,
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header
        style={{
          borderBottom: `1px solid ${COLORS.border}`,
          padding: "22px 24px 18px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 20,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              marginBottom: 7,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: COLORS.accent,
                boxShadow: `0 0 10px ${COLORS.accent}`,
              }}
            />
            <span
              style={{
                color: COLORS.accent,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.14em",
              }}
            >
              {PRODUCT_NAME.toUpperCase()}
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: 24, lineHeight: 1.15 }}>
            Launch readiness checklist
          </h1>
          <p
            style={{
              color: COLORS.muted,
              fontSize: 13,
              margin: "8px 0 0",
              maxWidth: 620,
            }}
          >
            A complete go/no-go review for the product, not just the marketing
            site. Critical items are marked with ◆.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div
            style={{
              fontSize: 34,
              lineHeight: 1,
              fontWeight: 800,
              color: totalPct === 100 ? COLORS.accent : COLORS.text,
            }}
          >
            {totalPct}%
          </div>
          <div style={{ color: COLORS.muted, fontSize: 12, marginTop: 5 }}>
            {totals.complete} / {totals.total} complete
          </div>
          <div
            style={{
              color:
                totals.criticalComplete === totals.criticalTotal
                  ? COLORS.accent
                  : COLORS.critical,
              fontSize: 11,
              marginTop: 3,
            }}
          >
            {totals.criticalComplete} / {totals.criticalTotal} critical gates
          </div>
        </div>
      </header>

      <div style={{ height: 4, background: COLORS.surfaceRaised }}>
        <div
          style={{
            height: "100%",
            width: `${totalPct}%`,
            background: COLORS.accent,
            transition: "width 0.3s ease",
          }}
        />
      </div>

      <nav
        aria-label="Checklist sections"
        style={{
          display: "flex",
          gap: 5,
          overflowX: "auto",
          padding: "0 24px",
          borderBottom: `1px solid ${COLORS.border}`,
        }}
      >
        {SECTIONS.map((section) => {
          const done = section.items.filter((item) => checked[item.id]).length;
          const percentage = Math.round((done / section.items.length) * 100);
          const active = section.id === activeSection;
          return (
            <button
              type="button"
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              style={{
                background: "none",
                border: 0,
                borderBottom: active
                  ? `2px solid ${COLORS.accent}`
                  : "2px solid transparent",
                color: active ? COLORS.text : COLORS.muted,
                padding: "14px 11px 12px",
                whiteSpace: "nowrap",
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: active ? 700 : 500,
              }}
            >
              {section.icon} {section.label}{" "}
              <span
                style={{
                  color: scoreColor(percentage),
                  marginLeft: 5,
                  fontSize: 11,
                }}
              >
                {done}/{section.items.length}
              </span>
            </button>
          );
        })}
      </nav>

      <section style={{ maxWidth: 850, padding: "24px 24px 45px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 13,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>
              {currentSection.icon} {currentSection.label}
            </h2>
            <p style={{ color: COLORS.muted, fontSize: 13, margin: "5px 0 0" }}>
              {currentSection.description}
            </p>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <strong style={{ color: scoreColor(sectionPct), fontSize: 23 }}>
              {sectionPct}%
            </strong>
            <div style={{ color: COLORS.muted, fontSize: 11 }}>
              {sectionDone} / {currentSection.items.length}
            </div>
          </div>
        </div>

        <div
          style={{
            height: 6,
            borderRadius: 8,
            background: COLORS.surfaceRaised,
            marginBottom: 18,
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${sectionPct}%`,
              borderRadius: 8,
              background: scoreColor(sectionPct),
              transition: "width 0.25s ease",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {currentSection.items.map((item) => {
            const isDone = Boolean(checked[item.id]);
            return (
              <label
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  cursor: "pointer",
                  padding: "13px 14px",
                  borderRadius: 9,
                  background: isDone ? COLORS.accentDim : COLORS.surface,
                  border: `1px solid ${isDone ? "rgba(0,201,177,0.25)" : COLORS.border}`,
                  transition: "background 0.15s, border-color 0.15s",
                }}
              >
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggle(item.id)}
                  style={{
                    position: "absolute",
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    width: 19,
                    height: 19,
                    marginTop: 1,
                    borderRadius: 5,
                    border: `1.5px solid ${isDone ? COLORS.accent : COLORS.border}`,
                    background: isDone ? COLORS.accent : "transparent",
                    color: COLORS.background,
                    fontSize: 13,
                    fontWeight: 900,
                  }}
                >
                  {isDone ? "✓" : ""}
                </span>
                <span
                  style={{
                    flex: 1,
                    color: isDone ? "rgba(232,237,244,0.48)" : COLORS.text,
                    textDecoration: isDone ? "line-through" : "none",
                    fontSize: 13.5,
                    lineHeight: 1.5,
                  }}
                >
                  {item.critical ? (
                    <b
                      style={{
                        color: isDone
                          ? "rgba(245,158,11,0.45)"
                          : COLORS.critical,
                        marginRight: 6,
                      }}
                      title="Critical launch gate"
                    >
                      ◆
                    </b>
                  ) : null}
                  {item.text}
                </span>
              </label>
            );
          })}
        </div>

        {sectionDone === currentSection.items.length ? (
          <div
            style={{
              marginTop: 20,
              padding: "16px 18px",
              border: "1px solid rgba(0,201,177,0.25)",
              borderRadius: 10,
              background: COLORS.accentDim,
              color: COLORS.accent,
              fontSize: 13,
            }}
          >
            🎉 Section complete. Review the evidence, then move to the next
            gate.
          </div>
        ) : null}
      </section>

      <footer
        style={{
          borderTop: `1px solid ${COLORS.border}`,
          padding: "16px 24px 24px",
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Reset every ${PRODUCT_NAME} checklist item?`))
              setChecked({});
          }}
          style={{
            border: `1px solid ${COLORS.border}`,
            borderRadius: 6,
            padding: "7px 14px",
            background: "none",
            color: COLORS.muted,
            cursor: "pointer",
            fontSize: 12,
          }}
        >
          Reset all
        </button>
      </footer>
    </main>
  );
}
