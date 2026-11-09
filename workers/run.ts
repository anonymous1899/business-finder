import { createServer } from "node:http";
import { OAuth2Client } from "google-auth-library";
import { db } from "../src/lib/firebase/admin";
import { processJob } from "../src/lib/jobs";
if (
  process.env.LOCAL_WORKER === "true" &&
  process.env.NODE_ENV !== "production"
) {
  console.log("Local Firestore worker started");
  console.log(
    "Discovery provider:",
    process.env.OVERPASS_URL
      ? new URL(process.env.OVERPASS_URL).hostname
      : "not configured",
  );
  const tick = async () => {
    try {
      const jobs = await db()
        .collectionGroup("jobs")
        .where("status", "in", ["queued", "running"])
        .limit(50)
        .get();
      for (const j of jobs.docs) {
        if ((j.data().leaseUntil || 0) > Date.now()) continue;
        try {
          await processJob(j.data().wid, j.id);
        } catch {
          console.warn("Job will retry");
        }
      }
    } catch {
      console.error("Worker configuration or database unavailable");
    }
    setTimeout(tick, 5000);
  };
  void tick();
} else {
  const oauth = new OAuth2Client();
  createServer(async (req, res) => {
    try {
      if (req.method !== "POST") throw new Error("Method rejected");
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (!token) throw new Error("Unauthorized");
      const ticket = await oauth.verifyIdToken({
        idToken: token,
        audience: process.env.WORKER_URL,
      });
      if (
        ticket.getPayload()?.email !== process.env.TASKS_SERVICE_ACCOUNT ||
        !ticket.getPayload()?.email_verified
      )
        throw new Error("Unauthorized");
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 2000) throw new Error("Too large");
      }
      const { wid, id } = JSON.parse(raw);
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(wid) || !/^[a-f0-9]{64}$/.test(id))
        throw new Error("Invalid input");
      await processJob(wid, id);
      res.writeHead(200).end("OK");
    } catch {
      res.writeHead(503).end("Request rejected or retry required");
    }
  }).listen(Number(process.env.PORT || 8080));
}
