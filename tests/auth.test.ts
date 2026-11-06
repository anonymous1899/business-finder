import { it, expect, vi, beforeEach } from "vitest";
const mocks = vi.hoisted(() => ({
  cookie: vi.fn(),
  verify: vi.fn(),
  get: vi.fn(),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.cookie }),
}));
vi.mock("../src/lib/firebase/admin", () => ({
  auth: () => ({ verifySessionCookie: mocks.verify }),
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
