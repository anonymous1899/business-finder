import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { auth, db, configured } from "@/lib/firebase/admin";
import {
  workspace,
  identity,
  administrator,
  ApiError,
  sameOrigin,
  rateLimit,
} from "@/lib/auth";
import {
  searchSchema,
  leadPatch,
  plans,
  type PlanId,
  csvCell,
  weightsSchema,
} from "@/lib/domain";
import { enqueue } from "@/lib/jobs";
import { mobileCors, mobileOriginAllowed } from "@/lib/mobile-origin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
const safeId = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
async function handler(req: Request, ctx: Context) {
  const requestId = randomUUID();
  try {
    const { path } = await ctx.params;
    const route = path.join("/");
    const method = req.method;
    if (method !== "GET") sameOrigin(req);
    if (!configured())
      throw new ApiError(
        503,
        "SETUP_REQUIRED",
        "Firebase is not configured. Follow the project README to connect authentication and Firestore.",
      );
    const body = async () => {
      if (Number(req.headers.get("content-length") || 0) > 65536)
        throw new ApiError(413, "TOO_LARGE", "Request too large.");
      const raw = await req.text();
      if (raw.length > 65536)
        throw new ApiError(413, "TOO_LARGE", "Request too large.");
      return JSON.parse(raw);
    };
    if (
      (route === "session" || route === "mobile/session") &&
      method === "POST"
    ) {
      const nativeSession = route === "mobile/session";
      const { idToken } = z
        .object({ idToken: z.string().max(10000) })
        .parse(
          nativeSession
            ? {
                idToken: req.headers
                  .get("authorization")
                  ?.replace(/^Bearer /, ""),
              }
            : await body(),
        );
      const user = nativeSession
        ? await identity(req)
        : await auth().verifyIdToken(idToken, true);
      if (Date.now() / 1000 - user.auth_time > 300)
        throw new ApiError(401, "RECENT_LOGIN", "Please sign in again.");
      if (!user.email_verified)
        throw new ApiError(
          403,
          "VERIFY_EMAIL",
          "Verify your email before signing in.",
        );
      const profile = db().doc("users/" + user.uid);
      await db().runTransaction(async (t) => {
        if ((await t.get(profile)).exists) return;
        const wid = randomUUID();
        t.create(profile, {
          workspaceId: wid,
          name: user.name || "",
          createdAt: new Date().toISOString(),
        });
        t.create(db().doc("workspaces/" + wid), {
          name: "My workspace",
          ownerId: user.uid,
          plan: "free",
          leadCount: 0,
          createdAt: new Date().toISOString(),
        });
        t.create(db().doc("workspaces/" + wid + "/members/" + user.uid), {
          role: "owner",
        });
      });
      if (nativeSession) return NextResponse.json({ ok: true });
      const session = await auth().createSessionCookie(idToken, {
        expiresIn: 5 * 24 * 3600000,
      });
      (await cookies()).set("bf_session", session, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 5 * 24 * 3600,
      });
      return NextResponse.json({ ok: true });
    }
    if (route === "logout" && method === "POST") {
      (await cookies()).delete("bf_session");
      return NextResponse.json({ ok: true });
    }
    if (path[0] === "admin") {
      const user = await administrator(req);
      await rateLimit(user.uid);
      if (route === "admin/settings" && method === "PATCH") {
        const weights = weightsSchema.parse(await body());
        await db().doc("config/scoring").set({ weights });
        await db().collection("auditLogs").add({
          actor: user.uid,
          action: "scoring.updated",
          at: new Date().toISOString(),
        });
        return NextResponse.json({ weights });
      }
      if (route === "admin/workspaces" && method === "PATCH") {
        const data = z
          .object({ id: safeId, plan: z.enum(["free", "pro", "agency"]) })
          .parse(await body());
        await db()
          .doc("workspaces/" + data.id)
          .update({ plan: data.plan });
        await db().collection("auditLogs").add({
          actor: user.uid,
          action: "manual.plan",
          workspaceId: data.id,
          plan: data.plan,
          at: new Date().toISOString(),
        });
        return NextResponse.json({ ok: true });
      }
      if (method === "GET") {
        if (path[1] === "jobs") {
          const rows = await db()
            .collectionGroup("jobs")
            .orderBy("createdAt", "desc")
            .limit(100)
            .get();
          return NextResponse.json({
            items: rows.docs.map((d) => ({
              id: d.id,
              ...d.data(),
              input: undefined,
            })),
          });
        }
        if (["users", "workspaces"].includes(path[1])) {
          const rows = await db().collection(path[1]).limit(100).get();
          return NextResponse.json({
            items: rows.docs.map((d) => ({ id: d.id, ...d.data() })),
          });
        }
        const [users, spaces, jobs] = await Promise.all([
          db().collection("users").count().get(),
          db().collection("workspaces").count().get(),
          db().collectionGroup("jobs").count().get(),
        ]);
        return NextResponse.json({
          users: users.data().count,
          workspaces: spaces.data().count,
          jobs: jobs.data().count,
          providerConfigured: !!process.env.OVERPASS_URL,
          billing: "deferred",
        });
      }
    }
    const ctxw = await workspace(req);
    await rateLimit(ctxw.user.uid);
    const { wid, ref, user } = ctxw;
    if (route === "workspaces/current" && method === "GET")
      return NextResponse.json({
        id: wid,
        ...(await ref.get()).data(),
        role: ctxw.role,
        platformRole: user.platformRole ?? null,
        email: user.email,
      });
    if (route === "usage" && method === "GET") {
      const w = (await ref.get()).data();
      const usage = (
        await ref
          .collection("usage")
          .doc(new Date().toISOString().slice(0, 7))
          .get()
      ).data() ?? { used: 0, reserved: 0, audits: 0 };
      return NextResponse.json({
        ...usage,
        plan: plans[(w?.plan || "free") as PlanId],
        billing: "deferred",
      });
    }
    if (route === "billing/checkout")
      throw new ApiError(
        409,
        "PAYMENTS_DEFERRED",
        "Payment integration will be added later. No payments are accepted.",
      );
    if (
      ["search", "verification", "audits"].includes(route) &&
      method === "POST"
    ) {
      const key = z
        .string()
        .min(8)
        .max(128)
        .parse(req.headers.get("idempotency-key"));
      let input;
      const kind =
        route === "search"
          ? "search"
          : route === "audits"
            ? "audit"
            : "verification";
      if (kind === "search") input = searchSchema.parse(await body());
      else {
        const data = z
          .object({ jobId: safeId, businessId: safeId })
          .parse(await body());
        const b = await ref
          .collection("jobs")
          .doc(data.jobId)
          .collection("results")
          .doc(data.businessId)
          .get();
        if (!b.exists)
          throw new ApiError(404, "NOT_FOUND", "Business not found.");
        input = { business: b.data() as import("@/lib/domain").Business };
      }
      const id = await enqueue(wid, user.uid, key, kind, input);
      return NextResponse.json({ id }, { status: 202 });
    }
    if (path[0] === "search" && method === "GET") {
      if (!path[1]) {
        const docs = await ref
          .collection("jobs")
          .orderBy("createdAt", "desc")
          .limit(50)
          .get();
        return NextResponse.json({
          items: docs.docs.map((d) => ({ id: d.id, ...d.data() })),
        });
      }
      const id = safeId.parse(path[1]);
      const job = ref.collection("jobs").doc(id);
      if (!(await job.get()).exists)
        throw new ApiError(404, "NOT_FOUND", "Job not found.");
      if (path[2] === "results") {
        const url = new URL(req.url);
        const after = url.searchParams.get("after");
        let query = job
          .collection("results")
          .orderBy("name")
          .orderBy("__name__")
          .limit(20);
        if (after) {
          const cursor = await job
            .collection("results")
            .doc(safeId.parse(after))
            .get();
          if (cursor.exists) query = query.startAfter(cursor);
        }
        const rows = await query.get();
        return NextResponse.json({
          items: rows.docs.map((d) => d.data()),
          next: rows.size === 20 ? rows.docs.at(-1)!.id : null,
        });
      }
      return NextResponse.json((await job.get()).data());
    }
    if (path[0] === "leads") {
      const collection = ref.collection("leads");
      if (path[1] === "export" && method === "GET") {
        const plan =
          plans[((await ref.get()).data()?.plan || "free") as PlanId];
        if (!plan.export)
          throw new ApiError(
            403,
            "PLAN_REQUIRED",
            "CSV export requires an owner-assigned Pro or Agency plan.",
          );
        const rows = await collection.limit(1000).get();
        const csv = [
          [
            "Name",
            "City",
            "Phone",
            "Website",
            "Status",
            "Attribution",
            "License",
          ],
          ...rows.docs
            .filter((d) => d.data().business.provenance.exportAllowed)
            .map((d) => {
              const l = d.data();
              return [
                l.business.name,
                l.business.city,
                l.business.phone,
                l.business.websiteStatus === "found" ? l.business.website : "",
                l.status,
                l.business.provenance.attribution,
                l.business.provenance.license,
              ];
            }),
        ]
          .map((r) => r.map(csvCell).join(","))
          .join("\r\n");
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition":
              'attachment; filename="business-finder-leads.csv"',
          },
        });
      }
      if (method === "POST") {
        const data = z
          .object({ jobId: safeId, businessId: safeId })
          .parse(await body());
        const result = await ref
          .collection("jobs")
          .doc(data.jobId)
          .collection("results")
          .doc(data.businessId)
          .get();
        if (!result.exists)
          throw new ApiError(404, "NOT_FOUND", "Business not found.");
        const lead = collection.doc(data.businessId);
        await db().runTransaction(async (t) => {
          const [old, w] = await Promise.all([t.get(lead), t.get(ref)]);
          if (old.exists) {
            t.update(lead, {
              business: result.data(),
              updatedAt: new Date().toISOString(),
            });
            return;
          }
          const ws = w.data()!;
          if ((ws.leadCount || 0) >= plans[(ws.plan || "free") as PlanId].leads)
            throw new ApiError(402, "LEAD_LIMIT", "Saved lead limit reached.");
          t.create(lead, {
            id: lead.id,
            business: result.data(),
            status: "New",
            notes: "",
            tags: [],
            followUp: null,
            assignedTo: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          t.update(ref, { leadCount: (ws.leadCount || 0) + 1 });
        });
        return NextResponse.json({ id: lead.id });
      }
      if (path[1]) {
        const doc = collection.doc(safeId.parse(path[1]));
        if (!(await doc.get()).exists)
          throw new ApiError(404, "NOT_FOUND", "Lead not found.");
        if (method === "GET") {
          const activity = await doc
            .collection("activity")
            .orderBy("at", "desc")
            .limit(30)
            .get();
          return NextResponse.json({
            ...(await doc.get()).data(),
            activity: activity.docs.map((d) => d.data()),
          });
        }
        if (method === "PATCH") {
          const patch = leadPatch.parse(await body());
          if (
            patch.assignedTo &&
            !(
              await ref
                .collection("members")
                .doc(safeId.parse(patch.assignedTo))
                .get()
            ).exists
          )
            throw new ApiError(
              400,
              "INVALID_MEMBER",
              "Assignee is not a workspace member.",
            );
          const batch = db().batch();
          batch.update(doc, { ...patch, updatedAt: new Date().toISOString() });
          batch.create(doc.collection("activity").doc(), {
            actor: user.uid,
            fields: Object.keys(patch),
            at: new Date().toISOString(),
          });
          await batch.commit();
          return NextResponse.json({ ok: true });
        }
        if (method === "DELETE") {
          await db().runTransaction(async (t) => {
            const [l, w] = await Promise.all([t.get(doc), t.get(ref)]);
            if (l.exists) {
              t.delete(doc);
              t.update(ref, {
                leadCount: Math.max(0, (w.data()?.leadCount || 0) - 1),
              });
            }
          });
          await db().recursiveDelete(doc.collection("activity"));
          return NextResponse.json({ ok: true });
        }
      } else if (method === "GET") {
        const url = new URL(req.url);
        let query = collection.orderBy("updatedAt", "desc").limit(50);
        const after = url.searchParams.get("after");
        if (after) {
          const d = await collection.doc(safeId.parse(after)).get();
          if (d.exists) query = query.startAfter(d);
        }
        const docs = await query.get();
        return NextResponse.json({
          items: docs.docs.map((d) => ({ id: d.id, ...d.data() })),
          next: docs.size === 50 ? docs.docs.at(-1)!.id : null,
        });
      }
    }
    if (route === "settings" && method === "PATCH") {
      const data = z
        .object({ name: z.string().min(1).max(100) })
        .parse(await body());
      await db()
        .doc("users/" + user.uid)
        .update(data);
      await auth().updateUser(user.uid, { displayName: data.name });
      return NextResponse.json({ ok: true });
    }
    throw new ApiError(404, "NOT_FOUND", "Endpoint not found.");
  } catch (e) {
    const error =
      e instanceof ApiError
        ? e
        : e instanceof z.ZodError
          ? new ApiError(
              400,
              "VALIDATION",
              e.issues.map((i) => i.message).join("; "),
            )
          : new ApiError(
              500,
              "INTERNAL",
              "The request could not be completed. Check server configuration and retry.",
            );
    console.error(
      JSON.stringify({ requestId, code: error.code, status: error.status }),
    );
    return NextResponse.json(
      { error: { code: error.code, message: error.message, requestId } },
      { status: error.status },
    );
  }
}
async function apiHandler(req: Request, ctx: Context) {
  const response = await handler(req, ctx);
  mobileCors(req).forEach((value, key) => response.headers.set(key, value));
  return response;
}
export function OPTIONS(req: Request) {
  return new Response(null, {
    status: mobileOriginAllowed(req.headers.get("origin")) ? 204 : 403,
    headers: mobileCors(req),
  });
}
export {
  apiHandler as GET,
  apiHandler as POST,
  apiHandler as PATCH,
  apiHandler as DELETE,
};
