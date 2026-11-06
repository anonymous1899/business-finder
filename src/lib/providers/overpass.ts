import { reserveProviderRequest } from "./budget";
import { createHash } from "node:crypto";
import {
  type Business,
  type SearchQuery,
  deduplicate,
  normalizeUrl,
} from "../domain";
import { ApiError } from "../auth";
export interface BusinessProvider {
  id: string;
  searchBusinesses(query: SearchQuery): Promise<Business[]>;
}
const categories = {
  restaurant: ["amenity", "restaurant"],
  cafe: ["amenity", "cafe"],
  dentist: ["amenity", "dentist"],
  hairdresser: ["shop", "hairdresser"],
  car_repair: ["shop", "car_repair"],
  hotel: ["tourism", "hotel"],
};
type Element = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};
export const overpass: BusinessProvider = {
  id: "osm",
  async searchBusinesses(q) {
    if (!process.env.OVERPASS_URL)
      throw new ApiError(
        503,
        "PROVIDER_SETUP",
        "Configure a permitted Overpass endpoint before searching.",
      );
    const [key, value] = categories[q.category];
    const escaped = (s: string) => JSON.stringify(s);
    const region = q.region
      ? 'area["name"=' + escaped(q.region) + "](area.country)->.region;"
      : "";
    const query =
      '[out:json][timeout:35][maxsize:16777216];area["ISO3166-1"=' +
      escaped(q.country) +
      ']["admin_level"="2"]->.country;' +
      region +
      'area["name"=' +
      escaped(q.city) +
      "](area." +
      (q.region ? "region" : "country") +
      ')->.city;nwr["' +
      key +
      '"="' +
      value +
      '"]["name"](area.city);out center ' +
      q.limit +
      ";";
    await reserveProviderRequest("osm");
    const response = await fetch(process.env.OVERPASS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": process.env.PROVIDER_USER_AGENT || "BusinessFinder/0.1",
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok)
      throw new Error("Provider request failed: " + response.status);
    const text = await response.text();
    if (text.length > 16000000) throw new Error("Provider response too large");
    const json = JSON.parse(text) as { elements: Element[]; remark?: string };
    if (json.remark)
      throw new Error(
        "Provider returned incomplete data; retry with a smaller query.",
      );
    return deduplicate(
      json.elements
        .filter((e) => e.tags?.name)
        .map((e) => {
          const t = e.tags!;
          const source = "osm:" + e.type + ":" + e.id;
          return {
            id: createHash("sha256").update(source).digest("hex").slice(0, 32),
            name: t.name,
            category: q.category,
            country: q.country,
            region: q.region || null,
            city: t["addr:city"] || q.city,
            address:
              [t["addr:housenumber"], t["addr:street"], t["addr:postcode"]]
                .filter(Boolean)
                .join(" ") || null,
            latitude: e.lat ?? e.center?.lat ?? null,
            longitude: e.lon ?? e.center?.lon ?? null,
            phone: t["contact:phone"] || t.phone || null,
            website: normalizeUrl(t["contact:website"] || t.website || ""),
            websiteStatus: "not_checked" as const,
            websiteConfidence: null,
            opportunityScore: null,
            sourceIds: [source],
            lastVerifiedAt: null,
            evidence: [],
            provenance: {
              provider: "osm",
              attribution: "© OpenStreetMap contributors",
              license: "ODbL-1.0",
              retrievedAt: new Date().toISOString(),
              exportAllowed: true,
            },
          };
        }),
    ).filter(
      (b) =>
        !q.keyword || b.name.toLowerCase().includes(q.keyword.toLowerCase()),
    );
  },
};
