# Firebase setup — 7 November 2026

Business Finder is connected to project **business-finder-20261107-7a6b**.

- Firebase web app registered.
- Email/password and Google sign-in enabled.
- localhost and 127.0.0.1 authorized for Firebase Authentication.
- App origin: http://localhost:4322 (use this origin for session requests).
- Default Firestore database: Standard edition, us-central1.
- Existing deny-direct-client-access Firestore rules deployed successfully.
- Billing disabled; payment integration remains deferred.
- Dedicated server identity: business-finder-server, with only Firebase Authentication Admin and Firestore User project roles.
- The user explicitly approved the server identity, roles, and local private key.
- Local configuration is in ignored .env.local; its GOOGLE_APPLICATION_CREDENTIALS points to the private key outside this Git repository. No key or token is committed.

## Verified

The production build passed with the configured public Firebase values. The browser registration page renders with active registration and Google buttons and without the setup warning.

A temporary real Firebase test account exercised registration, unverified-email rejection, verified password sign-in, server session cookie creation, workspace creation/access, usage and lead APIs, admin denial for ordinary users, and cross-origin rejection. All passed. The generated account, workspace and rate-limit data were removed after the test. No verification emails or paid provider calls were sent.

Google provider enablement was checked through the Firebase configuration API. A real Google account OAuth popup and email delivery still require user testing.

## Start again

From the project directory:

```powershell
npm start -- --port 4322
```

Open http://localhost:4322/register. For email/password, verify the email message before signing in. Firebase public variables are bundled at build time, so run npm run build after changing them.

## Scope

This fixes Firebase authentication and its workspace database dependency. Business discovery provider and worker setup remain separate outstanding integrations. No Vercel deployment was performed.

Project console: https://console.firebase.google.com/project/business-finder-20261107-7a6b/overview
