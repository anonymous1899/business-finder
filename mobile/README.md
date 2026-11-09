# Business Finder for Android and iOS

Bundled React + Capacitor 8 app. This is application source with generated Android Studio and Xcode projects, not an APK, IPA or store release. It shares the existing Firebase users, server-authorized workspaces and live business discovery backend.

## Implemented

Email/password sign-in, registration and email verification, password reset, country/state/city business discovery, asynchronous search status, real results with attribution, pagination, saved leads, pipeline stages, notes, search history, usage and sign-out. Native integrations include Android back-button behavior and an in-app system browser for business websites. The interface accounts for phone safe areas and has bottom navigation.

The native frontend contains only public Firebase configuration. The Firebase Admin key and NextGIS key remain on the server. API requests use revocation-checked Firebase ID tokens, require verified email and workspace membership, and never use cross-origin session cookies. CORS uses exact allowed origins. Android backup and cleartext traffic are disabled.

## Local preview

From the main project, run the Next.js app on port 4322 and `npm run worker:local`. Then:

```text
cd mobile
npm ci
```

Copy `.env.example` to `.env.local`. Set the public Firebase configuration and `VITE_API_BASE_URL=http://localhost:4322` for desktop browser preview. Add `http://localhost:5173` to the backend's `MOBILE_ALLOWED_ORIGINS` for this preview only.

```text
npm run dev
```

Open http://localhost:5173. `npm run build:debug` builds local preview assets. These localhost assets are **not** distributable phone builds: a phone's localhost points to the phone, and the native projects intentionally reject cleartext HTTP.

## Before a phone build

1. Deploy the Next.js backend to a public HTTPS origin and deploy its authenticated worker/queue. The local worker cannot serve an independently installed app reliably. Hosting/billing has not been enabled.
2. Set the backend's `NEXT_PUBLIC_APP_URL` to its public origin and `MOBILE_ALLOWED_ORIGINS=capacitor://localhost,https://localhost`. Configure Firebase authorized web domains and server secrets on the host.
3. Set `VITE_API_BASE_URL` to that HTTPS origin and supply the same public Firebase app configuration in `.env.local` or build environment. Release builds reject localhost and missing configuration.
4. Confirm the application ID `com.businessfinder.app` before registering signing/store records; it is provisional and has not been registered with either store. If it changes, update both native project identifiers as well as `capacitor.config.ts`.

```text
npm run build
```

## Android

Install the current supported Android Studio/SDK and JDK for Capacitor 8. The generated project targets SDK 36 and requires the current Capacitor build toolchain. This machine has only JDK 17 and no Android SDK; no APK/AAB has been compiled or tested.

```text
npm run sync:android
npm run android
```

Use Android Studio to run an emulator or device and build a debug APK. For Play distribution, create an upload signing key and build a signed AAB. Keep keystores and signing passwords outside Git. Android icons/splash assets are already generated from `resources/icon.svg`; regenerate with `npm run icons:android` after installing root dependencies.

## iPhone

The base Xcode project is in `ios/App/App.xcodeproj`. On a Mac with supported Xcode and Swift, install dependencies and run:

```text
npm ci
npm run build
npm run sync:ios
npm run ios
```

The **final iOS plugin sync must run on the Mac**: App and Browser plugins were added after generating the base project. The current checked-in iOS package file has not yet linked those plugins. In Xcode, select your Apple development team, replace the template app icon with `resources/app-icon-1024.png`, update the launch-screen assets, then test on a simulator and physical iPhone. Signing/archive/TestFlight requires the appropriate Apple account and certificates. This Windows environment has no Swift/Xcode and no IPA was compiled.

## Validation and release limits

The bundled web app builds and type-checks. The backend's 55 tests pass, including native token, revocation, origin and workspace isolation tests. Live native-origin API checks passed for CORS, login/workspace bootstrap, usage/leads, invalid tokens and untrusted origins. Browser preview exercised real Firebase sign-in, an Abilene restaurant search and saving a lead. This is not a substitute for Android/iOS device tests.

The first mobile implementation supports **email/password**, not Google/Apple native OAuth. Google-only users can use Firebase's password reset flow to establish a password. No payments, push notifications or offline business database are included. Account deletion and final privacy/support URLs remain release work before store submission; the existing web product's unfinished features remain unfinished. Do not submit the current debug bundle to stores.

Official setup: https://capacitorjs.com/docs/getting-started/environment-setup
