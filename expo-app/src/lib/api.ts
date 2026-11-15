import { auth } from "./auth";
export { auth } from "./auth";
export const baseUrl = (process.env.EXPO_PUBLIC_API_BASE_URL || "").replace(
  /\/$/,
  "",
);
export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!baseUrl)
    throw new Error(
      "Set EXPO_PUBLIC_API_BASE_URL to your computer’s network address, then restart Expo.",
    );
  const user = auth.currentUser;
  if (!user) throw new ApiError("Please sign in.", "UNAUTHENTICATED");
  const token = await user.getIdToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/v1/${path}`, {
      ...options,
      credentials: "omit",
      headers: {
        ...options.headers,
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });
  } catch {
    throw new Error(
      "Cannot reach your workspace. Keep the computer and backend running, connect your phone to the same Wi-Fi, then retry.",
    );
  } finally {
    clearTimeout(timer);
  }
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(
      data.error?.message || "Request failed. Please retry.",
      data.error?.code || "REQUEST",
    );
  return data as T;
}
