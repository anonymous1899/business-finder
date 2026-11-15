# Business Finder — Expo Go app

The current mobile implementation is a native React Native / Expo SDK 58 app in this folder. The website stays in the repository root; `mobile/` retains the previous Capacitor implementation.

## Run privately on your phone

1. Install the SDK 58-compatible Expo Go app from https://expo.dev/go.
2. Keep the computer and phone on the same trusted Wi-Fi network. Disable VPN routing that prevents local access.
3. From the repository root, run `npm run dev -- --hostname 0.0.0.0 --port 4322` and, in a second terminal, `npm run worker:local` (existing server configuration required).
4. In this folder run `npm ci`, then `npm run start:local`. This writes an ignored `.env.local` with your computer's LAN address and displays a QR code. If the computer has multiple adapters, set `BF_LAN_IP` to the correct Wi-Fi IPv4 address before starting.
5. Scan the QR code using Expo Go on Android or the Camera app on iPhone. If Expo Go requests an Expo account, sign in to the same account in the app and CLI.
6. Sign in with your existing email and password. Google-only accounts can use Forgot password to set an email password. Google native OAuth is not included in Expo Go.

Allow Node through the Windows firewall on your **private** network if prompted. The phone must reach ports 8081 (Metro) and 4322 (API). Do not open router ports. A Metro tunnel alone does not expose or connect the backend. Both computer processes must remain running.

The API address can also be configured manually with `EXPO_PUBLIC_API_BASE_URL`. Restart Expo after changes. Production usage requires a hosted HTTPS backend; local HTTP is for trusted-network development only.

## Included

Email sign-in, registration and verification, password reset, persistent sessions, discovery by city/category/name, search polling and pagination, name/contact filters, website research and published email evidence, saved leads with stages and notes, history, credit usage, and sign-out. Uses the existing Firebase project and server APIs; data and accounts are shared with the website. No sample leads or invented emails.

Only public Firebase web configuration is committed. No Firebase Admin private key, NextGIS key, signing certificate, or user credentials are bundled. Authentication is verified by the backend and requires verified email and workspace membership.

## Checks

`npm run typecheck`, `npm run lint`, `npx expo-doctor`, and `npm run export:check`.

GitHub Actions checks the Expo app and uploads Android/iOS JavaScript bundles as a development artifact. Those bundles are **not APK/IPA files**. Expo Go runs the local Metro preview. A standalone Android APK or signed iPhone build is a separate Expo Build/signing step after backend hosting is configured. No store submission or paid Expo service is enabled by this project.

Physical-device verification still needs your phone: sign in, restore a session after closing, run a search, research a website, save a lead, change its stage and notes, and check the same lead on the website.
