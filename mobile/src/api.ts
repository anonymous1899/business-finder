import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
export const baseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/$/,
  "",
);
export const configured = Boolean(
  baseUrl && import.meta.env.VITE_FIREBASE_API_KEY,
);
export const auth = configured
  ? getAuth(
      initializeApp({
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
      }),
    )
  : null;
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
  if (!auth?.currentUser)
    throw new ApiError("Please sign in.", "UNAUTHENTICATED");
  const token = await auth.currentUser.getIdToken();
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
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new ApiError(
      "Cannot reach Business Finder. Check your connection and try again.",
      "NETWORK",
    );
  }
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(
      data.error?.message || "Please try again.",
      data.error?.code || "REQUEST",
    );
  return data as T;
}
export type Business = {
  id: string;
  name: string;
  city: string;
  region: string | null;
  address: string | null;
  phone: string | null;
  email?: string | null;
  emailSource?: string | null;
  description?: string | null;
  openingHours?: string | null;
  category?: string | null;
  sourceIds?: string[];
  lastVerifiedAt?: string | null;
  evidence?: string[];
  website: string | null;
  websiteStatus: string;
  opportunityScore: number | null;
  provenance: { attribution: string; license: string; retrievedAt: string };
};
export type Job = {
  id: string;
  kind?: string;
  status: string;
  error?: string;
  input?: { city: string; region: string; category: string };
};
export type Lead = {
  id: string;
  business: Business;
  status: string;
  notes: string;
};
export type Usage = {
  used: number;
  reserved: number;
  plan: { name: string; credits: number };
};
export type Page<T> = { items: T[]; next?: string | null };
export const states =
  "Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming".split(
    "|",
  );
