# Deployment guide

Nothing has been deployed. Cloud provisioning and paid service activation remain owner tasks.

## Vercel

Import this repository as a Next.js project. Use Node.js 22 or newer compatible with the locked dependencies. Install with npm ci; build with npm run build -- --webpack. Set NEXT_PUBLIC_APP_URL to the final HTTPS origin and configure the Firebase environment variables before the build.

Keep Firebase private credentials and provider configuration server-only. Restrict Vercel team access. Public Firebase configuration is expected in the browser; server credentials are not.

## Firebase

Select the intended project, Firestore edition, and region. Enable email/password and Google Auth. Deploy firestore.rules and firestore.indexes.json. Confirm a test account cannot use the browser SDK to read or write any collection, then verify server workspace isolation with separate accounts.

No production rules deployment or emulator integration was verified in this environment.

## Cloud Tasks and Cloud Run

Build the worker using workers/Dockerfile with the project root as Docker context. Deploy to a private Cloud Run service with a dedicated runtime identity and Firebase access. Configure Cloud Tasks with a dedicated invoker identity that has Cloud Run Invoker on only this worker.

Use application default credentials on Google Cloud. Vercel's server identity needs only the permissions necessary to enqueue tasks and access the required Firestore/Auth operations. Review IAM least privilege before launch.

Set the same values on app/worker where needed:

- FIREBASE_PROJECT_ID
- TASKS_LOCATION
- TASKS_QUEUE
- TASKS_SERVICE_ACCOUNT
- WORKER_URL: exact HTTPS worker endpoint and token audience
- OVERPASS_URL and PROVIDER_USER_AGENT
- PROVIDER_DAILY_LIMIT / PROVIDER_MONTHLY_LIMIT

Use a Cloud Tasks queue with maxConcurrentDispatches=1 initially, conservative dispatch rate, retry backoff at least 30 seconds, and enough retry duration to exceed a nine-minute lease. Set Cloud Run request timeout to at least 600 seconds and one concurrent request per instance initially.

The worker verifies Google-issued ID tokens, audience, service-account email, and verified email. Also require Cloud Run IAM authentication. LOCAL_WORKER is ignored in production.

Run an explicitly approved, low-volume smoke test: register two users, check workspace isolation, create one search, refresh job status, verify one business, save/update a lead, inspect usage, and confirm ordinary users cannot access admin.

## Release gate

Complete the unimplemented production requirements in STATUS.md; run Firestore emulator and real-service integration tests; review rules and provider licenses; replace legal draft templates; configure contact details and data retention; check queue crash recovery; validate mobile layouts and accessibility; then deploy to a staging environment before public launch.

## Payments

Do not configure Stripe yet. Future work should implement a payment-provider interface, verified webhook signatures, event idempotency, entitlement transitions, failed-payment policy, cancellation, and reconciliation. Confirm merchant eligibility with the chosen provider when payment work starts.
