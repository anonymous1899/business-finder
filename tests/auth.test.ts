import { it, expect, vi, beforeEach } from "vitest";
const mocks = vi.hoisted(() => ({
  cookie: vi.fn(),
  verify: vi.fn(),
  verifyToken: vi.fn(),
  get: vi.fn(),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.cookie }),
}));
vi.mock("../src/lib/firebase/admin", () => ({
  auth: () => ({
    verifySessionCookie: mocks.verify,
    verifyIdToken: mocks.verifyToken,
  }),
  db: () => ({ doc: () => ({ get: mocks.get }) }),
}));
import {
  identity,
  workspace,
  administrator,
  sameOrigin,
} from "../src/lib/auth";
beforeEach(() => {
  vi.resetAllMocks();
});
it("rejects missing sessions", async () => {
  mocks.cookie.mockReturnValue(undefined);
  await expect(identity()).rejects.toMatchObject({ status: 401 });
});
it("verifies session revocation", async () => {
  mocks.cookie.mockReturnValue({ value: "session" });
  mocks.verify.mockResolvedValue({ uid: "u1" });
  await identity();
  expect(mocks.verify).toHaveBeenCalledWith("session", true);
});
it("denies cross-workspace users without membership", async () => {
  mocks.cookie.mockReturnValue({ value: "s" });
  mocks.verify.mockResolvedValue({ uid: "u1" });
  mocks.get
    .mockResolvedValueOnce({ data: () => ({ workspaceId: "private" }) })
    .mockResolvedValueOnce({ exists: false });
  await expect(workspace()).rejects.toMatchObject({ status: 403 });
});
it("rejects normal users from administration", async () => {
  mocks.cookie.mockReturnValue({ value: "s" });
  mocks.verify.mockResolvedValue({ uid: "u1", email: "owner@example.com" });
  await expect(administrator()).rejects.toMatchObject({ status: 403 });
});
it("allows only trusted admin claims", async () => {
  mocks.cookie.mockReturnValue({ value: "s" });
  mocks.verify.mockResolvedValue({ uid: "u1", platformRole: "owner" });
  await expect(administrator()).resolves.toMatchObject({ uid: "u1" });
});
it("rejects cross-origin writes", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://finder.example";
  expect(() =>
    sameOrigin(
      new Request("https://finder.example/api", {
        headers: { origin: "https://evil.example" },
      }),
    ),
  ).toThrow();
});
it("verifies native ID tokens with revocation checks", async () => {
  mocks.verifyToken.mockResolvedValue({ uid: "mobile", email_verified: true });
  await expect(
    identity(
      new Request("https://finder.example/api", {
        headers: { Authorization: "Bearer native-token" },
      }),
    ),
  ).resolves.toMatchObject({ uid: "mobile" });
  expect(mocks.verifyToken).toHaveBeenCalledWith("native-token", true);
  expect(mocks.cookie).not.toHaveBeenCalled();
});
it("does not fall back to cookies when a bearer token is invalid", async () => {
  mocks.verifyToken.mockRejectedValue(new Error("revoked"));
  mocks.cookie.mockReturnValue({ value: "valid-cookie" });
  await expect(
    identity(
      new Request("https://finder.example/api", {
        headers: { Authorization: "Bearer invalid" },
      }),
    ),
  ).rejects.toMatchObject({ status: 401 });
  expect(mocks.verify).not.toHaveBeenCalled();
});
it("rejects unverified mobile users", async () => {
  mocks.verifyToken.mockResolvedValue({ uid: "mobile", email_verified: false });
  await expect(
    identity(
      new Request("https://finder.example/api", {
        headers: { Authorization: "Bearer native-token" },
      }),
    ),
  ).rejects.toMatchObject({ status: 403, code: "VERIFY_EMAIL" });
});
it("keeps workspace membership mandatory for mobile users", async () => {
  mocks.verifyToken.mockResolvedValue({ uid: "mobile", email_verified: true });
  mocks.get
    .mockResolvedValueOnce({ data: () => ({ workspaceId: "private" }) })
    .mockResolvedValueOnce({ exists: false });
  await expect(
    workspace(
      new Request("https://finder.example/api", {
        headers: { Authorization: "Bearer native-token" },
      }),
    ),
  ).rejects.toMatchObject({ status: 403 });
});
it("accepts native-origin writes only with explicit bearer authentication", () => {
  const request = (headers: Record<string, string>) =>
    new Request("https://finder.example/api", { headers });
  expect(() =>
    sameOrigin(
      request({
        origin: "capacitor://localhost",
        Authorization: "Bearer native-token",
      }),
    ),
  ).not.toThrow();
  expect(() =>
    sameOrigin(
      request({
        origin: "capacitor://localhost",
        cookie: "bf_session=browser",
      }),
    ),
  ).toThrow();
  expect(() =>
    sameOrigin(
      request({
        origin: "https://evil.example",
        Authorization: "Bearer native-token",
      }),
    ),
  ).toThrow();
});
