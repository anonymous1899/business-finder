import { beforeEach, it, expect, vi } from "vitest";
const m = vi.hoisted(() => ({
  store: new Map<string, Record<string, unknown>>(),
  provider: vi.fn(),
}));
vi.mock("../src/lib/providers/overpass", () => ({
  overpass: { searchBusinesses: m.provider },
}));
vi.mock("../src/lib/verification", () => ({ verifyBusiness: vi.fn() }));
vi.mock("../src/lib/firebase/admin", () => {
  const ref = (path: string) => ({
    path,
    get: async () => snap(path),
    collection: (name: string) => ({
      doc: (id: string) => ref(path + "/" + name + "/" + id),
    }),
  });
  const snap = (path: string) => ({
    exists: m.store.has(path),
    data: () => m.store.get(path),
  });
  const tx = {
    get: async (r: { path: string }) => snap(r.path),
    set: (r: { path: string }, d: Record<string, unknown>) =>
      m.store.set(r.path, d),
    create: (r: { path: string }, d: Record<string, unknown>) =>
      m.store.set(r.path, d),
    update: (r: { path: string }, d: Record<string, unknown>) =>
      m.store.set(r.path, { ...m.store.get(r.path), ...d }),
  };
  return {
    db: () => ({
      doc: ref,
      runTransaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
      batch: () => ({ set: tx.set, commit: async () => {} }),
    }),
  };
});
import { enqueue, processJob } from "../src/lib/jobs";
import { ProviderError } from "../src/lib/providers/error";
const query = {
  country: "US" as const,
  city: "Austin",
  region: "",
  category: "cafe" as const,
  keyword: "",
  limit: 20,
};
const period = new Date().toISOString().slice(0, 7);
beforeEach(() => {
  m.store.clear();
  m.provider.mockReset();
  vi.stubEnv("LOCAL_WORKER", "true");
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("OVERPASS_URL", "https://provider.example");
  m.store.set("workspaces/w1", { plan: "free" });
});
it("reserves only once for an idempotent request", async () => {
  const a = await enqueue("w1", "u1", "request-one", "search", query);
  const b = await enqueue("w1", "u1", "request-one", "search", query);
  expect(a).toBe(b);
  expect(m.store.get("workspaces/w1/usage/" + period)?.reserved).toBe(1);
});
it("rejects reused key with a changed query", async () => {
  await enqueue("w1", "u1", "request-one", "search", query);
  await expect(
    enqueue("w1", "u1", "request-one", "search", { ...query, city: "Boston" }),
  ).rejects.toMatchObject({ status: 409 });
});
it("enforces the workspace credit limit before queueing", async () => {
  m.store.set("workspaces/w1/usage/" + period, {
    used: 100,
    reserved: 0,
    audits: 0,
  });
  await expect(
    enqueue("w1", "u1", "request-one", "search", query),
  ).rejects.toMatchObject({ status: 402 });
});
it("charges a successful job exactly once", async () => {
  m.provider.mockResolvedValue([]);
  const id = await enqueue("w1", "u1", "request-one", "search", query);
  await processJob("w1", id);
  await processJob("w1", id);
  expect(m.store.get("workspaces/w1/usage/" + period)).toMatchObject({
    used: 1,
    reserved: 0,
  });
  expect(m.provider).toHaveBeenCalledTimes(1);
});
it("refunds reserved credits after the retry limit", async () => {
  m.provider.mockRejectedValue(new Error("Unavailable"));
  const id = await enqueue("w1", "u1", "request-one", "search", query);
  const path = "workspaces/w1/jobs/" + id;
  m.store.set(path, { ...m.store.get(path), attempts: 2 });
  await processJob("w1", id);
  expect(m.store.get(path)?.status).toBe("failed");
  expect(m.store.get("workspaces/w1/usage/" + period)).toMatchObject({
    used: 0,
    reserved: 0,
  });
});
it("keeps workspace usage isolated", async () => {
  m.store.set("workspaces/w2", { plan: "free" });
  await enqueue("w1", "u1", "request-one", "search", query);
  expect(m.store.has("workspaces/w2/usage/" + period)).toBe(false);
});
it("preserves a safe provider failure reason and refunds the failed job", async () => {
  m.provider.mockRejectedValue(
    new ProviderError("The business data provider timed out."),
  );
  const id = await enqueue("w1", "u1", "request-timeout", "search", query);
  const path = "workspaces/w1/jobs/" + id;
  m.store.set(path, { ...m.store.get(path), attempts: 2 });
  await processJob("w1", id);
  expect(m.store.get(path)).toMatchObject({
    status: "failed",
    error:
      "The business data provider timed out. Search stopped after three attempts. Reserved credits refunded.",
  });
  expect(m.store.get("workspaces/w1/usage/" + period)).toMatchObject({
    used: 0,
    reserved: 0,
  });
});
