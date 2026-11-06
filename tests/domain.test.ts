import { describe, it, expect } from "vitest";
import {
  normalizeUrl,
  deduplicate,
  scoreBusiness,
  csvCell,
  searchSchema,
  weightsSchema,
  type Business,
} from "../src/lib/domain";
import { publicIp } from "../src/lib/security/fetch";
const business: Business = {
  id: "one",
  name: "Cedar Dental",
  category: "dentist",
  country: "US",
  city: "Austin",
  region: null,
  address: null,
  latitude: null,
  longitude: null,
  phone: null,
  website: null,
  websiteStatus: "not_checked",
  websiteConfidence: null,
  opportunityScore: null,
  sourceIds: ["osm:node:1"],
  lastVerifiedAt: null,
  evidence: [],
  provenance: {
    provider: "osm",
    license: "ODbL-1.0",
    attribution: "© OpenStreetMap contributors",
    retrievedAt: "2026-11-06",
    exportAllowed: true,
  },
};
describe("URL normalization", () => {
  it.each([
    "javascript:alert(1)",
    "file:///etc/passwd",
    "https://user:pass@example.com",
  ])("rejects %s", (url) => expect(normalizeUrl(url)).toBeNull());
  it("normalizes a bare domain", () =>
    expect(normalizeUrl("example.com/#top")).toBe("https://example.com/"));
});
describe("SSRF address checks", () => {
  it.each([
    "127.0.0.1",
    "10.1.1.1",
    "192.168.1.1",
    "172.16.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "::1",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "224.0.0.1",
  ])("blocks %s", (ip) => expect(publicIp(ip)).toBe(false));
  it("accepts public unicast", () => expect(publicIp("8.8.8.8")).toBe(true));
});
describe("deduplication", () => {
  it("merges same source IDs", () =>
    expect(deduplicate([business, { ...business, id: "two" }])).toHaveLength(
      1,
    ));
  it("does not merge based on name alone", () =>
    expect(
      deduplicate([
        business,
        { ...business, id: "two", sourceIds: ["osm:node:2"] },
      ]),
    ).toHaveLength(2));
});
describe("evidence scoring", () => {
  it("keeps missing data unknown", () =>
    expect(scoreBusiness(business).value).toBeNull());
  it("does not award 100 for absent website", () => {
    const s = scoreBusiness({ ...business, websiteStatus: "not_found" });
    expect(s.value).toBe(40);
    expect(s.incomplete).toBe(true);
    expect(s.assessedMaximum).toBe(40);
  });
  it("does not count missing performance as failure", () => {
    const s = scoreBusiness({
      ...business,
      websiteStatus: "found",
      audit: {
        checkedAt: "2026-11-06",
        title: true,
        description: true,
        viewport: true,
        https: true,
        mobilePerformance: null,
      },
    });
    expect(s.value).toBe(0);
    expect(s.assessedMaximum).toBe(80);
  });
  it("explains observed problems", () => {
    const s = scoreBusiness({
      ...business,
      websiteStatus: "found",
      audit: {
        checkedAt: "2026-11-06",
        title: true,
        description: false,
        viewport: true,
        https: true,
        mobilePerformance: 35,
      },
    });
    expect(s.value).toBe(30);
    expect(s.explanations).toHaveLength(2);
  });
});
describe("input validation", () => {
  it("rejects invalid countries and unbounded searches", () =>
    expect(
      searchSchema.safeParse({
        country: "XX",
        city: "Austin",
        category: "cafe",
        limit: 5000,
      }).success,
    ).toBe(false));
  it("requires weights to total 100", () =>
    expect(
      weightsSchema.safeParse({
        presence: 100,
        technical: 20,
        seo: 20,
        mobile: 10,
        security: 10,
      }).success,
    ).toBe(false));
  it("neutralizes spreadsheet formula injection", () =>
    expect(csvCell('=HYPERLINK("bad")')).toBe('"\'=HYPERLINK(""bad"")"'));
});
