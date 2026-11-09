# Mobile implementation — 9 November 2026

Added a bundled React/Capacitor mobile client and generated Android Studio and Xcode projects. Email/password authentication, discovery, saved leads, pipeline stages/notes, history, usage and sign-out use the existing backend with verified Firebase bearer tokens. Exact-origin CORS and membership checks remain enforced. No server credential is included in the mobile bundle.

Validated the mobile web build, Android asset/plugin sync, 55 backend tests, TypeScript, backend lint and live native-origin API requests. The mobile browser preview successfully signed in, returned 20 real Abilene/Texas restaurants and saved a lead. Native device testing, APK/AAB/IPA compilation and store release remain pending. No public backend exists yet; the release build deliberately rejects localhost. Android SDK/current JDK and Mac/Xcode/Swift/signing are not available here. Final iOS plugin sync and icons must be completed on a Mac. See [mobile setup](../mobile/README.md).

# Discovery verified — 8 November 2026

NextGIS is configured using a private endpoint in ignored local environment settings. A real authenticated Abilene, Texas restaurant search completed through the local worker and returned 20 records; all passed geographic checks. A separate user-browser search also completed and displays those results. Country/state/city filtering was repaired to avoid unsupported nested Overpass area filters. There are now 47 passing automated tests. This verifies local discovery, not all unfinished product features or production deployment. See [discovery setup](DISCOVERY-SETUP.md).
# Current update — 7 November 2026

Firebase authentication and Firestore are now configured and live-tested. See [Firebase setup and verification](FIREBASE-SETUP.md). The status below records the original 6 November delivery; its Firebase credential/deployment blockers are superseded by this update. Payments remain deferred, and the other unfinished features remain unfinished.

# Development status — 6 November 2026

## Overall

Initial implementation with buildable source and focused automated tests. **Not production-ready and not the full completed master brief.** Payments were deferred by the owner and remain disabled. No cloud deployment, remote repository, real provider traffic, or paid service activation occurred.

## Implemented in code

| Area           | Delivered                                                                                                                      | Verification                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Foundation     | Strict TypeScript, Next.js App Router, Tailwind, reusable Radix/shadcn-style button, Lucide, Recharts, React Hook Form/Zod     | TypeScript, lint, production build passed                                     |
| Marketing      | Home, features, workflow, proposed pricing, FAQ, contact setup state, draft legal pages, light/dark toggle                     | Compiled; browser/mobile QA blocked                                           |
| Authentication | Email/password, Google sign-in, verification email, reset email, secure server session, logout, profile update                 | Auth permission tests passed; live Firebase unverified                        |
| Workspaces     | Server-created isolated workspace, membership checks, owner/member schema                                                      | Mocked authorization and isolation tests passed                               |
| Discovery      | Configurable Overpass adapter, city/region/country/category search, normalized records, conservative deduplication, provenance | Normalization/deduplication tests passed; real provider unverified            |
| Jobs           | Firestore state, Cloud Tasks adapter, private Cloud Run worker source, local worker, leases, retries, polling/history          | Mocked reservation/idempotency/refund tests passed; cloud delivery unverified |
| Verification   | Candidate classification, evidence matching, uncertainty, unavailable distinction, redirect/DNS/IP protections                 | URL/IP/classification tests passed                                            |
| Audits         | Title, description, viewport, HTTP/HTTPS checks in background jobs                                                             | Mocked page audit tested; performance measurements unavailable                |
| Scoring        | Evidence-only weights, coverage/incomplete state, explanations/version, owner weight controls                                  | Scoring tests passed                                                          |
| CRM            | Save/update/delete, notes, tags, stages, follow-up date, activity, bounded pagination, attributed CSV export                   | Compiled; Firestore end-to-end unverified                                     |
| Usage          | Monthly plan limits, transactional reservation/settlement, duplicate protection, provider daily/monthly caps                   | Mocked accounting tests passed                                                |
| Administration | Trusted custom claims, bootstrap script, user/workspace/job lists, basic counts, scoring editor, manual plan assignment        | Authorization tested; live admin flows unverified                             |
| Billing        | Explicit deferred state, proposed plans, checkout rejection                                                                    | No provider or simulated payment                                              |
| Documentation  | Setup, architecture, deployment, limitations, original brief                                                                   | Included                                                                      |

## Verification evidence

- 41 tests passed across 4 files.
- TypeScript check passed.
- ESLint passed.
- Next.js 16.4.5 production build passed using Webpack.
- No secrets were created or committed.
- Browser preview could not be reached: local servers reported readiness, but loopback requests timed out and some ports were denied. No visual, mobile, or browser end-to-end claim is made.
- Initial Turbopack runs hit Windows canonicalization permissions. Scoped folder permission and Webpack allowed the production build to finish.

## Integrations awaiting configuration

- Firebase project, selected Firestore database/edition, Auth providers, public client config, server credentials.
- Rules/index deployment and emulator validation.
- Operator-approved Overpass endpoint and contact identity.
- Cloud Tasks queue, Cloud Run service, IAM identities, environment configuration.
- Contact email and operator-reviewed legal documents.
- Vercel/GitHub destinations.

## Incomplete requirements, not merely credential-blocked

- Independent website search, candidate-domain search, structured-data matching.
- Google Places and Overture adapters; provider fallback and licensed cache/retention cleanup.
- Radius search, richer categories and geographic disambiguation.
- Automatic search-to-verification pipeline, cancellation, partial-job results, detailed incremental progress.
- PageSpeed/Lighthouse, certificate-specific reporting, link checking, sitemap/robots checks.
- Crawl robots-policy enforcement, per-origin throttling, DNS-resolution timeout.
- Team invitation/acceptance, workspace switching/removal, assignment UI.
- Self-service account deletion; current UI directs requests to the owner.
- Full outreach/contact history and follow-up notifications.
- Provider/feature/maintenance admin controls, editable plan limits, monetary cost analytics.
- Durable outbox/sweeper recovery for a process crash between reservation and task dispatch.
- Full integration/concurrency/emulator/browser tests and accessibility/mobile visual checks.
- Complete retention policy, deletion implementation and operational security review.

## Deliberately deferred by owner

Payment methods, checkout, subscriptions, billing webhooks, payment failures, cancellation, and payment-driven plan changes. Manual early-access plan assignment is available without charging anyone.

## Next release priorities

1. Connect a selected Firebase project, validate rules/indexes and two-user workspace isolation.
2. Configure and test one allowed discovery endpoint and durable worker.
3. Add dispatch crash recovery, robots/pacing controls, and full integration tests.
4. Complete team/deletion workflows and required intelligence integrations.
5. Run browser/mobile QA, finalize operator policies, and deploy a staging build.
6. Add payment integration only when the owner requests it.

### Mobile visual refresh — November 9

Applied a professional navy, white, and cobalt palette across authentication, discovery, lead cards, history, account, and bottom navigation. Replaced serif headings and the leaf symbol with sans-serif typography and a discovery icon. Android launcher/splash assets and the shared 1024px icon use the new palette.

Reference: https://linear.app/mobile — compact mobile workflows and clear navigation; Business Finder retains its own branding.

Validation: mobile TypeScript and debug Vite build passed; Android Capacitor sync passed with App and Browser plugins. Browser preview showed the real saved Blue Sky lead and its persisted Researching stage after the redesign. Native device builds and public HTTPS deployment remain outstanding as described in mobile/README.md.

### Contact details and mobile result redesign — November 9

- Discovery now preserves published OSM email, email source, description and opening-hours tags. Existing search snapshots do not retroactively gain new source fields.
- Website verification extracts published mailto addresses from a business-matched website and, if needed, one same-origin contact page. Uses the existing bounded, public-IP-only fetcher. It does not guess emails or verify delivery. Contact-page failure preserves the website match.
- Mobile result cards expose address, phone, email availability, website, source listing, retrieval date, opening hours, and verification evidence. A one-credit website research action updates the result; saving that result uses its research job so enriched data is retained.
- Search settings collapse when a job is opened. Navy discovery header, richer contact cards, restrained category colors, clear action hierarchy, and smaller-screen layouts replace the sparse presentation.
- Validation: 61 backend tests passed, root typecheck/lint and mobile debug build passed. Native device testing remains outstanding.

## November 9 release preparation

Website and mobile now share an indigo/navy visual system. The website has a split introduction and a workflow preview; dashboard, sign-in, and mobile result surfaces use the same colors and typography. Published contact details also appear in web result details.

GitHub target: https://github.com/anonymous1899/business-finder (private). The root contains the Next.js website; mobile/ contains the bundled frontend and Android/iOS source projects. No signed mobile binaries or store uploads are included.

Firebase App Hosting deployment configuration is in apphosting.yaml and firebase.json. The backend ID is business-finder in us-central1. Scaling is capped at two instances (this is not a spending cap). Billing was checked on November 9 and is disabled; no paid services have been enabled and no public deployment has occurred. The remaining provisioning steps are documented in DEPLOYMENT.md.
