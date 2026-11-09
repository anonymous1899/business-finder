import { createHash, randomUUID } from "node:crypto";
import { CloudTasksClient } from "@google-cloud/tasks";
import { db } from "./firebase/admin";
import { ApiError } from "./auth";
import {
  plans,
  type PlanId,
  type SearchQuery,
  type Business,
  scoreBusiness,
  defaultWeights,
} from "./domain";
import { overpass } from "./providers/overpass";
import { ProviderError } from "./providers/error";
import { verifyBusiness } from "./verification";
export type JobKind = "search" | "verification" | "audit";
export async function enqueue(
  wid: string,
  uid: string,
  key: string,
  kind: JobKind,
  input: SearchQuery | { business: Business },
) {
  if (!process.env.OVERPASS_URL && kind === "search")
    throw new ApiError(
      503,
      "PROVIDER_SETUP",
      "Add a permitted Overpass endpoint to enable discovery.",
    );
  const local =
    process.env.NODE_ENV !== "production" &&
    process.env.LOCAL_WORKER === "true";
  if (
    !local &&
    (!process.env.TASKS_QUEUE ||
      !process.env.WORKER_URL ||
      !process.env.TASKS_LOCATION ||
      !process.env.TASKS_SERVICE_ACCOUNT)
  )
    throw new ApiError(
      503,
      "QUEUE_SETUP",
      "Configure the background worker before running jobs.",
    );
  const id = createHash("sha256")
    .update(wid + ":" + uid + ":" + key)
    .digest("hex");
  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ kind, input }))
    .digest("hex");
  const job = db().doc("workspaces/" + wid + "/jobs/" + id);
  const period = new Date().toISOString().slice(0, 7);
  const usage = db().doc("workspaces/" + wid + "/usage/" + period);
  const ws = db().doc("workspaces/" + wid);
  const cost = kind === "search" ? 1 : kind === "audit" ? 5 : 1;
  await db().runTransaction(async (t) => {
    const [old, w, u] = await Promise.all([
      t.get(job),
      t.get(ws),
      t.get(usage),
    ]);
    if (old.exists) {
      if (old.data()?.fingerprint !== fingerprint)
        throw new ApiError(
          409,
          "KEY_REUSED",
          "Use a new idempotency key for a different request.",
        );
      return;
    }
    const p = plans[(w.data()?.plan || "free") as PlanId] ?? plans.free;
    const data = u.data() || { used: 0, reserved: 0, audits: 0 };
    if (data.used + data.reserved + cost > p.credits)
      throw new ApiError(
        402,
        "QUOTA_EXCEEDED",
        "Monthly credit limit reached.",
      );
    if (kind === "audit" && data.audits >= p.audits)
      throw new ApiError(
        402,
        "AUDIT_LIMIT",
        "Your plan has no remaining audits.",
      );
    t.set(usage, {
      ...data,
      reserved: data.reserved + cost,
      audits: data.audits + (kind === "audit" ? 1 : 0),
    });
    t.create(job, {
      id,
      wid,
      uid,
      kind,
      input,
      fingerprint,
      period,
      cost,
      status: "queued",
      progress: 0,
      attempts: 0,
      createdAt: new Date().toISOString(),
      leaseUntil: 0,
      error: null,
    });
  });
  if (!local) {
    try {
      const client = new CloudTasksClient();
      const parent = client.queuePath(
        process.env.FIREBASE_PROJECT_ID!,
        process.env.TASKS_LOCATION!,
        process.env.TASKS_QUEUE!,
      );
      await client.createTask({
        parent,
        task: {
          name: parent + "/tasks/" + id,
          httpRequest: {
            httpMethod: "POST",
            url: process.env.WORKER_URL!,
            headers: { "Content-Type": "application/json" },
            body: Buffer.from(JSON.stringify({ wid, id })).toString("base64"),
            oidcToken: {
              serviceAccountEmail: process.env.TASKS_SERVICE_ACCOUNT!,
              audience: process.env.WORKER_URL!,
            },
          },
          dispatchDeadline: { seconds: 600 },
        },
      });
    } catch (e) {
      if ((e as { code?: number }).code !== 6) {
        await db().runTransaction(async (t) => {
          const [j, u] = await Promise.all([t.get(job), t.get(usage)]);
          if (j.data()?.status === "queued") {
            const d = u.data()!;
            t.update(usage, {
              reserved: Math.max(0, d.reserved - cost),
              audits: Math.max(0, d.audits - (kind === "audit" ? 1 : 0)),
            });
            t.update(job, {
              status: "failed",
              error:
                "Queue dispatch failed. Credits refunded; create a new job.",
              completedAt: new Date().toISOString(),
            });
          }
        });
      }
    }
  }
  return id;
}
export async function processJob(wid: string, id: string) {
  const ref = db().doc("workspaces/" + wid + "/jobs/" + id);
  const token = randomUUID();
  const job = await db().runTransaction(async (t) => {
    const doc = await t.get(ref);
    const j = doc.data();
    if (!j || ["completed", "failed", "cancelled"].includes(j.status))
      return null;
    if (j.leaseUntil > Date.now()) throw new Error("Job is leased");
    t.update(ref, {
      status: "running",
      leaseToken: token,
      leaseUntil: Date.now() + 9 * 60000,
      attempts: j.attempts + 1,
      startedAt: new Date().toISOString(),
    });
    return j;
  });
  if (!job) return;
  try {
    let businesses: Business[] = [];
    if (job.kind === "search") {
      businesses = await overpass.searchBusinesses(job.input as SearchQuery);
    } else
      businesses = [
        await verifyBusiness(job.input.business, job.kind === "audit"),
      ];
    const config = (await db().doc("config/scoring").get()).data();
    businesses = businesses.map((b) => {
      const score = scoreBusiness(b, config?.weights ?? defaultWeights);
      return { ...b, score, opportunityScore: score.value };
    });
    const batch = db().batch();
    for (const b of businesses)
      batch.set(ref.collection("results").doc(b.id), b);
    await batch.commit();
    await settle("completed", null);
  } catch (error) {
    console.error("Job processing failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      message:
        error instanceof Error
          ? error.message
              .replace(/https?:\/\/\S+/g, "[redacted URL]")
              .slice(0, 500)
          : "Unknown failure",
    });
    const reason =
      error instanceof ProviderError
        ? error.message
        : "Provider operation failed.";
    if (job.attempts + 1 < 3) {
      await db().runTransaction(async (t) => {
        const latest = await t.get(ref);
        if (latest.data()?.leaseToken === token)
          t.update(ref, {
            status: "queued",
            leaseUntil: Date.now() + 30000,
            error: reason + " Retry scheduled.",
          });
      });
      throw new Error("Job retry required");
    }
    await settle(
      "failed",
      reason +
        " Search stopped after three attempts. Reserved credits refunded.",
    );
  }
  async function settle(status: string, error: string | null) {
    await db().runTransaction(async (t) => {
      const current = await t.get(ref);
      if (current.data()?.leaseToken !== token) return;
      const usage = db().doc("workspaces/" + wid + "/usage/" + job!.period);
      const u = (await t.get(usage)).data()!;
      t.update(usage, {
        reserved: Math.max(0, u.reserved - job!.cost),
        used: u.used + (status === "completed" ? job!.cost : 0),
        audits:
          u.audits - (status === "failed" && job!.kind === "audit" ? 1 : 0),
      });
      t.update(ref, {
        status,
        error,
        progress: 100,
        leaseUntil: 0,
        completedAt: new Date().toISOString(),
      });
    });
  }
}
