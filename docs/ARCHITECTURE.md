# Architecture and operational limits

## Modules

- App Router: marketing, authentication, workspace dashboard, admin pages.
- Firebase Auth: email/password, Google, email verification, reset emails.
- Server sessions: verified/revocation-checked Firebase cookies, HttpOnly, same-site, secure in production; origin validation for writes.
- Firestore: users; workspaces and members/leads/jobs/usage; scoring configuration; platform audit logs; rate limits; provider usage.
- Provider adapter: operator-configured Overpass; no Google Maps scraping.
- Intelligence: pinned-DNS HTTP client, content evidence matching, objective HTML audit, explainable score.
- Jobs: Cloud Tasks transport + Firestore durable state, request fingerprints, leases, reservation accounting.
- UI: React Hook Form/Zod auth, Tailwind styling, shadcn-style Radix button, Lucide, Recharts.

## Data boundary

Each request derives the current workspace from the server-maintained user profile and checks membership before accessing workspace data. Client-supplied workspace IDs are not trusted. Admin access requires Firebase custom claims. Browser database access is denied completely.

Membership records support owner/member roles in the data model. Team invitation, switching, and removal flows are not yet implemented. Initial registration creates a single-owner workspace.

## Website verification

Provider URLs are candidates, not proof. Missing URLs remain uncertain because independent search is not implemented. Directory/social URLs remain uncertain. A retrieved page must match the normalized business name plus either city or phone to be found. This conservative heuristic is fallible and is not an identity guarantee.

The URL fetcher accepts HTTP/HTTPS on standard ports, resolves DNS, rejects any non-public address, pins the validated address into the socket lookup, rechecks redirects, limits redirects and HTML bytes, uses a total request timer, and does not execute scripts. Public IPv6/IPv4 handling is tested. User-facing errors do not leak fetched content.

Before broad crawling, add a robots.txt policy implementation, per-origin pacing and caching, and review endpoint-specific terms. These controls are not complete.

## Scoring

Default maxima: presence 40, technical performance 20, SEO 20, responsive viewport 10, transport security 10. The viewport category is an objective mobile indicator, not a visual-design judgment.

A supported not-found result scores 40 with all remaining dimensions unknown. The current engine does not generate not-found without independent search evidence. Missing audits do not count as failures. An available title/description/viewport/HTTPS check can contribute evidence. No PageSpeed/Lighthouse integration is implemented, so performance remains unknown.

Scores record their version, explanations, assessment coverage, and timestamp. The displayed confidence is coverage of score dimensions, not a calibrated probability. Owner weight changes apply to subsequent jobs.

## Cost and correctness

One Overpass search request = 1 credit, including its normalization work. Explicit per-business verification = 1 credit. Audit = 5 credits. Provider request limits are tracked separately from customer credits, so retries still count against global provider budgets.

Plan limits are code configuration, not billing state. A failed job after retry exhaustion refunds its reservation. No successful payment can be simulated.

Result and lead pagination is bounded. UI filters apply to loaded pages and are labeled accordingly. Exports are capped at 1,000 records; they preserve attribution and escape spreadsheet formulas. Analytics are explicitly limited to the latest loaded leads.

## Deployment limitations

No claim of production readiness is made. The current job protocol should receive emulator/concurrency tests and a durable dispatch-reconciliation sweeper before broad release, particularly for process death between reservation and task creation. Stale running Cloud Tasks jobs depend on redelivery after lease expiry. The local worker rescans queued/running jobs.

Long-term retention/deletion jobs, team flows, comprehensive audit history, provider fallback/caching, automated account deletion, cost-based paid-provider budgets, and subscription integrations remain incomplete. Admin logs cover configuration and plan assignment; they are not yet a comprehensive immutable security audit trail.
