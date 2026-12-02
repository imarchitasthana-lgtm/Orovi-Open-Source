# Orovi legal review and operations notes

Public policy presentation updated October 1, 2026: removed draft labels and internal review instructions, retained the existing Orovi/Kentucky/contact identity, and set the policy revision and effective date to October 1, 2026. This is a presentation and content update; no attorney review, registered entity, verified vendor practices, or compliance certification is implied. The unresolved items below remain internal follow-up work.

Updated September 30, 2026. This change updates the seven policies and their public routes. It does not establish legal compliance or immunity from claims.

## Confirmed by the operator

- Brand: Orovi; location: Kentucky, USA.
- Contact: orovilife@gmail.com.
- Service is currently free; voluntary US$7 support is optional.
- No support checkout exists in the reviewed application. Existing off-site payment settings and disclosures were not inspected.

The policies use an adult-only (18+) audience as a conservative product choice because the intended age range was not confirmed. Confirm that choice before publication. A checkbox alone is not age verification.

## Content and maintenance

`web/content/legal.json` is the source for public policy pages and operator details. Run `node web/scripts/sync-legal-docs.mjs` from the repository root after editing it. Run the same command with `--check` to check the Markdown copies. Public routes include `/legal` and each policy's slug. Keep a copy of each published version and a publication/effective-date record.

## Items that still need resolution before publication

1. Identify the natural person or registered business behind “Orovi.” A brand label alone does not identify who contracts with users or controls personal information. Provide a valid business/contact mailing address where required. Do not imply that an LLC or nonprofit exists without verifying it.
2. Have Kentucky counsel review the terms, liability clause, consumer rights, operator identity, and any obligations in regions where Orovi is offered. The Kentucky Consumer Data Protection Act is effective from January 1, 2026; determine whether its scope and thresholds apply, rather than asserting blanket compliance. Review other state laws and European/UK requirements if serving those residents.
3. Confirm production hosting, authentication, database, email, payment platform, AI gateway and underlying models, provider locations, processing contracts, training settings, retention, and any required transfer safeguards. Default settings in code do not prove production settings. Do not enable sensitive health integrations without the necessary disclosures and permissions.
4. Establish and verify retention limits for logs, support requests, waitlist records, backups, exports, and provider copies. Include a process for erasing restored backups and preventing deleted data from reappearing through synchronization. No thirty-day backup promise has been verified.
5. Operate the account-closure email process: verify identity; identify workspace records, authentication account, device tokens, integrations, cached copies, and independent providers; revoke access; delete or document lawful exceptions; confirm completion. Existing access tokens may survive authentication-account deletion, so verify revocation rather than assuming deletion invalidates them. Test the process before promising closure. Handle privacy requests and any applicable appeal within the relevant legal deadlines.
6. Record signup acceptance on a trusted server with the published document version and server time if contractual evidence is needed. The implemented signup form is unchecked by default and sends acknowledgement metadata with the Auth signup request. Supabase user metadata is user-editable and the timestamp comes from the browser: it is supporting context, not an immutable consent audit or authorization claim. Direct Auth signup can bypass the form. Do not treat it as server-enforced eligibility or consent.
7. Confirm the US$7 support payment is one-time or recurring, identify the payment platform, and show amount/currency, any fees, refund terms, and any applicable recurring-payment disclosures before payment. Do not describe it as tax-deductible charitable giving. Keep payment records required for tax/accounting and handle accidental or unauthorized payments. Adding paid benefits turns the offer into a purchase that needs its own clear terms.
8. Keep early-access emails within the scope requested at signup. For commercial email, include the required valid postal address, accurate sender information, and a working opt-out process; honor opt-outs within applicable deadlines. A “reply to stop” instruction requires a monitored mailbox and suppression of future sends. No verified suppression workflow or mailing address was supplied. Preserve already-earned referral offers and avoid unsupported promises about future benefits.
9. Check production cookies, third-party scripts, embedded media, and browser speech processing. The reviewed web code has no advertising tracker; hosting and speech-provider behavior were not certified. Add consent/choice controls before introducing non-essential tracking where legally required.

The visible effective date and absence of draft labels do not replace verification of the actual operator and applicable practices. These are concrete unresolved operational facts, not matters a disclaimer can cure.

## Sources checked

- [FTC privacy and security guidance](https://www.ftc.gov/business-guidance/privacy-security): privacy promises must match actual practices.
- [ICO privacy notice requirements](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/): purposes, recipients, retention, and contact information where applicable.
- [Kentucky Office of Data Privacy](https://www.ag.ky.gov/about/Office-Divisions/ODP/Pages/default.aspx): Kentucky law's effective date and enforcement office.
- [IRS charitable contribution guidance](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contribution-deductions): charitable deductibility depends on a qualified recipient.
- [FTC CAN-SPAM compliance guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business): commercial-email disclosures and opt-outs.
- [Supabase signup metadata documentation](https://supabase.com/docs/reference/javascript/auth-signup): supporting signup metadata. The changelog endpoint could not be read in this environment; no live authentication service was mutated or verified.

## Verification for this update

- 41 focused frontend tests passed across signup, signup metadata requests, auth provider behavior, waitlist submission, voice privacy, and deletion confirmation/error handling.
- Public policy content and all seven Markdown copies passed the synchronization check; patch whitespace checks passed.
- The full frontend type check encountered an unrelated error in `web/lib/tasks/import.ts` (`status` on `object`) while other workspace work was changing. A prior run also encountered an unrelated capture-test type error. Full project verification is not claimed.
- The backend waitlist suite produced no result and was interrupted; its completion is unverified. The email change only updates existing copy and adds a reply/email opt-out instruction; it does not implement suppression or send a message.

## October 3 disclosure changes

The operator requested a possible future sale disclosure covering all workspace content, including identifiable information, journals, and chats. The Terms and Privacy Policy now state that scope prominently and distinguish the possibility from an existing sale program. No data-sale pipeline is implemented. Privacy settings record a do-not-sell-or-share preference; allowing a possibility is not consent to a sale. Any future implementation must honor those preferences, applicable permissions for sensitive information, existing collection-time commitments, and required notices. Recipient categories and concrete sale purposes remain undecided and need review before any sale starts.

Cloud processing disclosures distinguish Orovi's retained copies from providers' internal copies. Provider training is described as possible and dependent on provider terms/settings, rather than asserting every provider trains. Relevant current sources: [OpenRouter privacy](https://openrouter.ai/privacy), [Groq data handling](https://console.groq.com/docs/your-data), and [FTC guidance on retroactive privacy changes](https://www.ftc.gov/policy/advocacy-research/tech-at-ftc/2024/02/ai-other-companies-quietly-changing-your-terms-service-could-be-unfair-or-deceptive). This update is not legal approval or authority to sell previously collected data. Deployment and delivery of material-change notices remain publication checks.
