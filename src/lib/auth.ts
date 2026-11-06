import { cookies } from "next/headers";
import { auth, db } from "./firebase/admin";
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export async function identity() {
  const token = (await cookies()).get("bf_session")?.value;
  if (!token) throw new ApiError(401, "UNAUTHENTICATED", "Please sign in.");
  try {
    return await auth().verifySessionCookie(token, true);
  } catch {
    throw new ApiError(401, "SESSION_EXPIRED", "Please sign in again.");
  }
}
export async function workspace() {
  const user = await identity();
  const profile = await db()
    .doc("users/" + user.uid)
    .get();
  const wid = profile.data()?.workspaceId;
  if (!wid)
    throw new ApiError(
      409,
      "WORKSPACE_REQUIRED",
      "Sign in again to initialize your workspace.",
    );
  const member = await db()
    .doc("workspaces/" + wid + "/members/" + user.uid)
    .get();
  if (!member.exists)
    throw new ApiError(403, "FORBIDDEN", "Workspace access denied.");
  return {
    user,
    wid,
    role: member.data()?.role,
    ref: db().doc("workspaces/" + wid),
  };
}
export async function administrator() {
  const user = await identity();
  if (user.platformRole !== "owner" && user.platformRole !== "admin")
    throw new ApiError(403, "FORBIDDEN", "Administrator access required.");
  return user;
}
export function sameOrigin(req: Request) {
  const expected = process.env.NEXT_PUBLIC_APP_URL;
  if (!expected || req.headers.get("origin") !== new URL(expected).origin)
    throw new ApiError(403, "INVALID_ORIGIN", "Request origin rejected.");
}
export async function rateLimit(uid: string) {
  const ref = db().doc("rateLimits/" + uid);
  await db().runTransaction(async (t) => {
    const d = (await t.get(ref)).data();
    const window = Math.floor(Date.now() / 60000);
    const count = d?.window === window ? d.count : 0;
    if (count >= 60)
      throw new ApiError(
        429,
        "RATE_LIMITED",
        "Please wait a minute before trying again.",
      );
    t.set(ref, { window, count: count + 1 });
  });
}
