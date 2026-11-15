import {
  getAuth,
  initializeAuth,
  // Firebase 13 exposes this in its RN runtime, but not its shared declaration.
  // @ts-expect-error The native export is verified by both Metro bundle checks.
  getReactNativePersistence,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { firebaseApp } from "./firebase";
function nativeAuth() {
  try {
    return initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if ((error as { code?: string }).code === "auth/already-initialized")
      return getAuth(firebaseApp);
    throw error;
  }
}
export const auth = nativeAuth();
