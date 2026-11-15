import { getApp, getApps, initializeApp } from "firebase/app";
import config from "./firebase-public.json";
export const firebaseApp = getApps().length ? getApp() : initializeApp(config);
