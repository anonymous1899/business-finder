import { z } from "zod";
export const statuses = [
  "New",
  "Researching",
  "Ready to Contact",
  "Contacted",
  "Replied",
  "Interested",
  "Proposal Sent",
  "Won",
  "Lost",
  "Not Interested",
] as const;
export const searchSchema = z.object({
  country: z.enum(["US", "CA", "GB", "AU"]),
  region: z.string().max(100).default(""),
  city: z.string().min(2).max(100),
  category: z.enum([
    "restaurant",
    "cafe",
    "dentist",
    "hairdresser",
    "car_repair",
    "hotel",
  ]),
  keyword: z.string().max(100).default(""),
  limit: z.number().int().min(1).max(50).default(20),
});
export type SearchQuery = z.infer<typeof searchSchema>;
export type WebsiteStatus =
  "found" | "not_found" | "uncertain" | "unavailable" | "not_checked";
export interface Business {
  id: string;
  name: string;
  category: string | null;
  country: string;
  region: string | null;
  city: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email?: string | null;
  emailSource?: string | null;
  description?: string | null;
  openingHours?: string | null;
  website: string | null;
  websiteStatus: WebsiteStatus;
  websiteConfidence: number | null;
  opportunityScore: number | null;
  sourceIds: string[];
  lastVerifiedAt: string | null;
  provenance: {
    provider: string;
    attribution: string;
    license: string;
    retrievedAt: string;
    exportAllowed: boolean;
  };
  evidence: string[];
  audit?: Audit;
  score?: Score;
}
export interface Audit {
  checkedAt: string;
  title: boolean | null;
  description: boolean | null;
  viewport: boolean | null;
  https: boolean | null;
  mobilePerformance: number | null;
}
export interface Score {
  value: number | null;
  assessedMaximum: number;
  confidence: number;
  incomplete: boolean;
  version: string;
  explanations: string[];
  calculatedAt: string;
}
export const leadPatch = z
  .object({
    status: z.enum(statuses).optional(),
    notes: z.string().max(20000).optional(),
    tags: z.array(z.string().min(1).max(40)).max(20).optional(),
    followUp: z.string().date().nullable().optional(),
    assignedTo: z.string().max(128).nullable().optional(),
  })
  .strict();
export interface Lead {
  id: string;
  business: Business;
  status: (typeof statuses)[number];
  notes: string;
  tags: string[];
  followUp: string | null;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
}
export const defaultWeights = {
  presence: 40,
  technical: 20,
  seo: 20,
  mobile: 10,
  security: 10,
};
export const weightsSchema = z
  .object({
    presence: z.number().int().min(0).max(100),
    technical: z.number().int().min(0).max(100),
    seo: z.number().int().min(0).max(100),
    mobile: z.number().int().min(0).max(100),
    security: z.number().int().min(0).max(100),
  })
  .refine(
    (v) => Object.values(v).reduce((a, b) => a + b, 0) === 100,
    "Weights must total 100",
  );
export function scoreBusiness(b: Business, w = defaultWeights): Score {
  let value = 0,
    maximum = 0;
  const explanations: string[] = [];
  if (b.websiteStatus === "not_found") {
    value += w.presence;
    maximum += w.presence;
    explanations.push("Website not found after available checks.");
  }
  if (b.websiteStatus === "found") {
    maximum += w.presence;
    const a = b.audit;
    if (a) {
      if (a.mobilePerformance !== null) {
        maximum += w.technical;
        if (a.mobilePerformance < 50) {
          value += w.technical;
          explanations.push("Mobile performance is below 50.");
        }
      }
      for (const [key, weight, label] of [
        ["title", w.seo / 2, "Homepage title missing."],
        ["description", w.seo / 2, "Meta description missing."],
        ["viewport", w.mobile, "Responsive viewport missing."],
        ["https", w.security, "Website uses HTTP."],
      ] as const) {
        if (a[key] !== null) {
          maximum += weight;
          if (!a[key]) {
            value += weight;
            explanations.push(label);
          }
        }
      }
    }
  }
  return {
    value: maximum ? Math.round(value) : null,
    assessedMaximum: maximum,
    confidence: maximum / 100,
    incomplete: maximum < 100,
    version: "1.0",
    explanations,
    calculatedAt: new Date().toISOString(),
  };
}
export function normalizedName(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
}
export function normalizeEmail(value: string): string | null {
  const email = value
    .trim()
    .replace(/^mailto:/i, "")
    .split("?")[0];
  return email.length <= 254 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(
      email,
    )
    ? email
    : null;
}
export function normalizeUrl(s: string): string | null {
  try {
    const u = new URL(s.includes("://") ? s : "https://" + s);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
      return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}
export function deduplicate(rows: Business[]): Business[] {
  const out: Business[] = [];
  for (const b of rows) {
    const duplicate = out.some(
      (a) =>
        a.sourceIds.some((id) => b.sourceIds.includes(id)) ||
        (normalizedName(a.name) === normalizedName(b.name) &&
          ((a.phone &&
            b.phone &&
            a.phone.replace(/\D/g, "") === b.phone.replace(/\D/g, "")) ||
            (a.address &&
              b.address &&
              normalizedName(a.address) === normalizedName(b.address)))),
    );
    if (!duplicate) out.push(b);
  }
  return out;
}
export function csvCell(value: unknown) {
  let s = String(value ?? "");
  if (/^[\s]*[=+@\-\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export const plans = {
  free: {
    name: "Free",
    price: 0,
    credits: 100,
    leads: 100,
    audits: 0,
    export: false,
    members: 1,
  },
  pro: {
    name: "Pro",
    price: 19,
    credits: 2000,
    leads: 5000,
    audits: 100,
    export: true,
    members: 1,
  },
  agency: {
    name: "Agency",
    price: 49,
    credits: 10000,
    leads: 20000,
    audits: 500,
    export: true,
    members: 10,
  },
};
export type PlanId = keyof typeof plans;
