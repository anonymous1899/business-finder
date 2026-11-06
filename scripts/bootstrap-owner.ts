import { auth } from "../src/lib/firebase/admin";
const uid = process.argv[2];
if (!uid || process.env.CONFIRM_OWNER_UID !== uid)
  throw new Error(
    "Set CONFIRM_OWNER_UID to the exact Firebase UID and pass the same UID as the argument.",
  );
const user = await auth().getUser(uid);
if (!user.emailVerified) throw new Error("Owner email must be verified.");
await auth().setCustomUserClaims(uid, {
  ...user.customClaims,
  platformRole: "owner",
});
await auth().revokeRefreshTokens(uid);
console.log("Owner claim assigned. Sign in again.");
