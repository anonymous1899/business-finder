# Business Finder

**Android and iOS application source:** see [mobile setup and release requirements](mobile/README.md). Run `npm run mobile:dev` for the mobile interface preview. Native release builds require a deployed HTTPS backend and platform signing/toolchains; no installable APK or IPA has been produced yet.

**Local Firebase and discovery are configured:** see [Firebase setup](docs/FIREBASE-SETUP.md) and [local discovery](docs/DISCOVERY-SETUP.md). Run `npm run dev -- --hostname 127.0.0.1 --port 4322` plus `npm run worker:local` in another terminal, then open `http://localhost:4322/dashboard/search`.

Next.js / Firebase application for evidence-based business research and lead management. **Payments are intentionally deferred.** No Stripe SDK, checkout, payment webhook, simulated payments, or paid-service activation is included.

This is an initial implementation, **not a completed production SaaS**. Read [development status](docs/STATUS.md) before relying on a feature.

## Run locally

Requirements: Node.js 22+, npm, and a Firebase project for authenticated operations.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and fill in your own values.
3. Run `npm run dev -- --webpack`.
4. Open the URL printed by Next.js.

Marketing and setup screens render without Firebase credentials. The dashboard displays an explicit setup state. It never fabricates businesses, statistics, or payment success.

Windows sandbox note: Turbopack failed to canonicalize paths in the development environment. The production build was verified using `npm run build -- --webpack`. Normal environments may use the default scripts.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build -- --webpack`

All 61 unit tests, lint, the website production build, and the mobile debug build pass locally. Live local Firebase sign-in/workspace flows and real discovery have also been exercised; see docs/FIREBASE-SETUP.md and docs/STATUS.md. Production Cloud Tasks delivery and native device builds remain unverified.

## Firebase setup

The configured Firebase project is business-finder-20261107-7a6b, with Firestore Standard in us-central1. Billing is currently disabled. A different installation needs its own project and environment values.

Enable Email/Password and Google under Firebase Authentication. Add your deployment domain and localhost to authorized domains. Set public web app configuration in the NEXT_PUBLIC_FIREBASE_* variables. These are Firebase client identifiers, not admin secrets.

Provide server credentials through application default credentials in Google Cloud, or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY. Keep private keys server-only and outside Git. On Vercel, add them as protected environment variables.

Set NEXT_PUBLIC_APP_URL to the exact app origin. This is required for write-request origin checks.

Deploy the rules and indexes with your authenticated Firebase CLI after selecting the correct project:

```text
firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
```

Browser Firestore access is denied. All reads/writes go through authenticated server endpoints. Admin SDK bypasses rules; workspace membership is therefore checked by every workspace API handler.

I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for a server-mediated application by denying all direct client access. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.

Rules deployment/emulator validation has not been run against a selected Firebase project.

## Owner bootstrap

Register, verify your email, and sign in once. Find your Firebase Auth UID in the Firebase console. From a trusted operator environment with admin credentials, set CONFIRM_OWNER_UID to that exact UID and run:

```text
npm run bootstrap-owner -- YOUR_FIREBASE_UID
```

The script requires an explicit matching UID, preserves existing claims, sets platformRole=owner, and revokes old sessions. Sign in again. Never determine owner status by an email address or browser-writable document field.

## Provider setup

Set OVERPASS_URL to a self-hosted or managed Overpass interpreter endpoint whose operator permits your traffic. Set a meaningful PROVIDER_USER_AGENT with contact details. Do not point a commercial bulk workflow at a public donated endpoint without checking its terms and capacity.

The adapter uses country, region, city area names, and six curated OSM categories. Some cities have no suitable area boundary or incomplete OSM coverage. Keyword filtering is applied to the returned bounded result set, not an exhaustive provider search.

Source attribution and ODbL metadata remain on saved leads and CSV exports. Review ODbL obligations for your actual distribution model before launching. See [OSM policy](https://operations.osmfoundation.org/policies/api/) and [copyright/licensing](https://www.openstreetmap.org/copyright).

Provider request caps default to 100/day and 2,000/month across workers. Each retry also consumes the provider request budget. No paid discovery adapter is enabled.

## Jobs and credits

For local development, set LOCAL_WORKER=true and run a separate worker shell with the same environment. Next.js loads .env.local automatically; tsx does not, so use Node's environment-file support:

```text
node --env-file=.env.local --import tsx workers/run.ts
```

For production use Cloud Tasks + a private Cloud Run worker; see [deployment](docs/DEPLOYMENT.md).

A search reserves 1 credit per Overpass request; explicit verification reserves 1 credit per business; an audit reserves 5 credits. Search results initially remain not checked. Verification/auditing is requested separately. Monthly usage is scoped to the UTC month in which the reservation was created.

Firestore transactions reserve credits and enforce limits. Idempotency keys are scoped to workspace and user and bound to a request fingerprint. Completion charges once; terminal failure refunds. Workers use leases and three processing attempts. Cloud Tasks dispatch failure marks the job failed and releases the reservation.

## Plans and payment deferral

Free / Pro / Agency limits exist in src/lib/domain.ts. Owner/admin users can manually assign early-access plans without collecting money. Proposed paid prices are clearly labeled. Checkout always rejects with PAYMENTS_DEFERRED.

Self-service subscription changes, recurring payments, dunning, cancellation, and webhooks are intentionally deferred. No payment credentials are required.

## Repository

Website and Android/iOS app source are hosted in the private [anonymous1899/business-finder](https://github.com/anonymous1899/business-finder) repository. The website is at the root and the mobile app is in `mobile/`.

Firebase App Hosting configuration is prepared in `apphosting.yaml`. The public deployment is pending owner activation of Blaze billing and runtime/queue provisioning; no public URL is live yet.

See [architecture and security](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), and [status](docs/STATUS.md).

## Expo Go mobile app
The current native mobile app is in [expo-app](expo-app/README.md). It supports Android and iPhone previews through Expo Go, with the existing website and backend. See its README for private same-Wi-Fi testing.
