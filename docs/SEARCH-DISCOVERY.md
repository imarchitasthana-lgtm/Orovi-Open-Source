# Verify Orovi search discovery

Local review date: October 16, 2026. Use this page to check public discovery before submitting the sitemap. A successful submission does not establish Google indexing or rankings.

## Findings and changes

The public production host reviewed was `https://orovi-beta.vercel.app`. Its `/robots.txt` and `/sitemap.xml` were reachable during this review. The live robots policy had `Disallow: /privacy` and `Disallow: /ai`, which also matched `/privacy-policy` and `/ai-transparency-policy`. Those legal pages were present in the live sitemap, creating a crawl-policy conflict.

The local fix emits exact private routes using `$` and separate trailing-slash rules for children. For example, `/privacy$` and `/privacy/` block the private surface without blocking `/privacy-policy`. The same rule applies to `/ai`. Private routes remain authenticated; robots.txt is not an authorization control.

The public `/about-orovi` page describes the product and its limits in visible text. Its SoftwareApplication structured data reflects that description without fabricated ratings, awards, reviews or user counts. `/llms.txt` provides the same public product facts as plain text. It is a discovery aid, not a standardized guarantee that an AI service reads, cites or recommends the site. It contains no private account content or instructions to manipulate an AI reader.

The sitemap includes the public overview. Root and blog-index entries no longer claim a fresh modification time merely because code generated the sitemap. The overview canonical identifies its intended public URL. A homepage canonical is a separate local change and is not included in this scoped public-page deployment.

On October 18 the reviewed overview, plain-text facts, sitemap and exact-boundary robots rules were deployed in dpl_HAeCmU776icjAzuQETt4vgUbaVbF. All five staged routes passed; the public browser confirmed the overview after promotion. The live sitemap contains 13 URLs.

## Submit the sitemap

Before you begin, sign in to Google Search Console with a verified owner or authorized user for the exact production property. The user signed in during this review. Google's HTML verification file was published in an isolated deployment containing the previously live source plus that file; its exact public content returned HTTP 200. The user completed ownership verification. On October 18, 2026, Search Console accepted `/sitemap.xml`, reported **Success**, and listed **12 discovered pages**. This does not establish indexing or rankings.

1. Deploy the reviewed public-route changes through Orovi's normal release process.
2. Fetch `/robots.txt`, `/sitemap.xml`, `/about-orovi` and `/llms.txt` from the production origin. Verify HTTP 200, correct content types and canonical URLs, and no private pages in the sitemap.
3. In Search Console, select the matching URL-prefix or domain property. Open **Sitemaps** and submit `https://orovi-beta.vercel.app/sitemap.xml` if that remains the canonical host.
4. Verify the submitted sitemap row and its processing status. Record the time and result; an attempt or form entry is not a successful submission.
5. Inspect the homepage and overview URL in **URL Inspection**. Use its live test to check crawl access and request indexing when available. Google decides whether and when to index them.
6. Recheck sitemap processing and indexing reports after Google recrawls. Do not use obsolete unauthenticated sitemap-ping endpoints as evidence of submission.

If the canonical domain changes, update the site URL, sitemap, robots sitemap URL and canonical metadata together. Submit under the corresponding verified Search Console property.

## Verification record

- Live pre-change robots and sitemap: reachable, with the prefix conflict described above.
- Local crawler tests: exact private route/subtree coverage, legal-page access, sitemap uniqueness/public scope and shared plain-text facts.
- Search Console: ownership verified by the user; sitemap submitted October 18, 2026. Processing status Success, 12 discovered pages. Proof: `work/releases/google-sitemap-success.jpg`.
- Indexing, ranking and AI recommendations: unverified.

## October 18 live indexing check

Google URL Inspection reported **URL is not on Google**, with the homepage unknown to Google. A manual indexing request was refused with **Quota Exceeded**, asking to try again tomorrow. No retry loop or quota workaround was attempted. After publication the updated sitemap was submitted again and Search Console confirmed **Sitemap submitted successfully**. Its earlier processing row showed Success and 12 discovered pages; 13 live sitemap URLs do not mean Google has discovered or indexed all 13 yet. Proof: `work/releases/google-indexing-quota-20261018.jpg`, `google-updated-sitemap-submitted.jpg`, and `orovi-public-overview-live.jpg`.
