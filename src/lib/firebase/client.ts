import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
export const clientConfigured = !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
export function clientAuth() {
  if (!clientConfigured)
    throw new Error(
      "Firebase setup required. Add the public Firebase configuration to .env.local.",
    );
  return getAuth(
    getApps()[0] ??
      initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      }),
  );
}
