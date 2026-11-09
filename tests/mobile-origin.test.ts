import { afterEach, expect, it, vi } from "vitest";
import { mobileOriginAllowed, mobileCors } from "../src/lib/mobile-origin";
afterEach(() => vi.unstubAllEnvs());
it("allows exact native origins and rejects lookalikes", () => {
  vi.stubEnv(
    "MOBILE_ALLOWED_ORIGINS",
    "capacitor://localhost,https://localhost",
  );
  expect(mobileOriginAllowed("capacitor://localhost")).toBe(true);
  expect(mobileOriginAllowed("https://localhost")).toBe(true);
  for (const origin of [
    "null",
    "https://localhost.evil.example",
    "http://localhost",
    null,
  ])
    expect(mobileOriginAllowed(origin)).toBe(false);
});
it("allows tokens without sharing session cookies across origins", () => {
  const headers = mobileCors(
    new Request("https://finder.example/api", {
      headers: { origin: "capacitor://localhost" },
    }),
  );
  expect(headers.get("Access-Control-Allow-Origin")).toBe(
    "capacitor://localhost",
  );
  expect(headers.get("Access-Control-Allow-Headers")).toContain(
    "Authorization",
  );
  expect(headers.has("Access-Control-Allow-Credentials")).toBe(false);
});
it("does not reflect untrusted origins", () => {
  const headers = mobileCors(
    new Request("https://finder.example/api", {
      headers: { origin: "https://evil.example" },
    }),
  );
  expect(headers.has("Access-Control-Allow-Origin")).toBe(false);
});
