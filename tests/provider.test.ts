import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("../src/lib/providers/budget", () => ({
  reserveProviderRequest: vi.fn(),
}));
import { overpass } from "../src/lib/providers/overpass";

const query = {
  country: "US" as const,
  region: "Texas",
  city: "Abilene",
  category: "restaurant" as const,
  keyword: "",
  limit: 20,
};
beforeEach(() =>
  vi.stubEnv("OVERPASS_URL", "https://provider.example/secret-key/interpreter"),
);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("reports a timeout as a failure instead of an empty result", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")),
  );
  await expect(overpass.searchBusinesses(query)).rejects.toThrow(
    "The business data provider timed out.",
  );
});
it("does not expose provider keys or error bodies", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("secret-key", { status: 403 })),
  );
  await expect(overpass.searchBusinesses(query)).rejects.toThrow(
    "The business data provider rejected its credentials.",
  );
});
it("rejects incomplete Overpass responses instead of returning partial results", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ elements: [], remark: "runtime error" }),
      ),
  );
  await expect(overpass.searchBusinesses(query)).rejects.toThrow(
    "incomplete data",
  );
});
it("accepts an explicitly successful empty provider result", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ elements: [] })),
  );
  await expect(overpass.searchBusinesses(query)).resolves.toEqual([]);
});
it("intersects business locations with country and state instead of unsupported area nesting", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ elements: [] }));
  vi.stubGlobal("fetch", fetchMock);
  await overpass.searchBusinesses(query);
  const ql = fetchMock.mock.calls[0][1].body.get("data");
  expect(ql).toContain("(area.city)(area.country)(area.region)");
  expect(ql).not.toContain("(area.country)->.region");
  expect(ql).not.toContain("(area.region)->.city");
});

it("preserves public contact and business details from source tags", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({
          elements: [
            {
              type: "node",
              id: 42,
              tags: {
                name: "Cedar",
                email: "hello@cedar.example",
                opening_hours: "Mo-Fr 09:00-17:00",
                description: "Family restaurant",
              },
            },
          ],
        }),
      ),
  );
  const [b] = await overpass.searchBusinesses(query);
  expect(b.email).toBe("hello@cedar.example");
  expect(b.emailSource).toBe("https://www.openstreetmap.org/node/42");
  expect(b.openingHours).toBe("Mo-Fr 09:00-17:00");
  expect(b.description).toBe("Family restaurant");
});
it("does not turn malformed contact tags into email links", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({
          elements: [
            {
              type: "node",
              id: 42,
              tags: {
                name: "Cedar",
                email: "hello@example.com\r\nBcc:bad@example.com",
              },
            },
          ],
        }),
      ),
  );
  expect((await overpass.searchBusinesses(query))[0].email).toBeNull();
});
