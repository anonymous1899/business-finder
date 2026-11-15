export function authErrorMessage(error: unknown): string {
  const e = error as { code?: string; message?: string };
  switch (e?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "We couldn’t sign you in with that email and password. Check your details, use Forgot password, or use Forgot password to set a password if you originally used Google.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a little before trying again.";
    case "auth/network-request-failed":
      return "Unable to reach sign-in. Check your internet connection and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled. You can try again.";
    case "auth/popup-blocked":
      return "Allow the Google sign-in popup in your browser, then try again.";
    case "auth/email-already-in-use":
      return "Unable to create this account. Try signing in or resetting your password.";
    default:
      return e?.code?.startsWith("auth/")
        ? "Sign-in could not be completed. Please try again or use Forgot password."
        : e?.message || "Something went wrong. Please try again.";
  }
}
