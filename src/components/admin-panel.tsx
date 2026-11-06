"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { defaultWeights } from "@/lib/domain";
export function AdminPanel({ section }: { section: string }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/v1/admin/" + (section || "analytics"))
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error.message);
        else setData(d);
      })
      .catch(() => setError("Unable to load platform data."));
  }, [section]);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PLATFORM ADMINISTRATION</span>
          <h1>{section || "Operations overview"}</h1>
          <p>Trusted server roles protect this area.</p>
        </div>
      </div>
      <nav className="actions" style={{ flexWrap: "wrap", marginBottom: 24 }}>
        {[
          "",
          "users",
          "workspaces",
          "jobs",
          "providers",
          "usage",
          "settings",
        ].map((s) => (
          <Link className="text-link" key={s} href={"/admin/" + s}>
            {s || "Overview"}
          </Link>
        ))}
      </nav>
      {error && <div className="notice">{error}</div>}
      {section === "settings" ? (
        <form
          className="panel"
          action={async (f) => {
            const weights = Object.fromEntries(
              Object.keys(defaultWeights).map((k) => [k, Number(f.get(k))]),
            );
            const r = await fetch("/api/v1/admin/settings", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(weights),
            });
            const d = await r.json();
            setError(r.ok ? "Scoring configuration saved." : d.error.message);
          }}
        >
          <h3>Scoring weights</h3>
          <p>Weights must total 100. Changes apply to newly completed jobs.</p>
          <div className="form-grid">
            {Object.entries(defaultWeights).map(([k, v]) => (
              <label key={k}>
                {k}
                <input
                  name={k}
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={v}
                />
              </label>
            ))}
          </div>
          <div className="form-actions">
            <Button>Save weights</Button>
          </div>
        </form>
      ) : (
        <div className="panel">
          {!data ? (
            <p>Loading…</p>
          ) : Array.isArray(data.items) ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.items as Record<string, unknown>[]).map((item) => (
                    <tr key={String(item.id)}>
                      <td>{String(item.id)}</td>
                      <td>
                        <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>
                          {JSON.stringify(item, null, 2)}
                        </pre>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            Object.entries(data).map(([key, value]) => (
              <div className="list-row" key={key}>
                <span>{key}</span>
                <strong>{String(value)}</strong>
              </div>
            ))
          )}
        </div>
      )}
      {section === "providers" && (
        <div className="notice">
          Provider enablement is controlled through server environment
          configuration. Live provider controls and cost analytics are not yet
          implemented.
        </div>
      )}
      {section === "workspaces" && (
        <form
          className="panel"
          action={async (f) => {
            const r = await fetch("/api/v1/admin/workspaces", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: f.get("id"), plan: f.get("plan") }),
            });
            const d = await r.json();
            setError(
              r.ok
                ? "Manual plan assignment saved; no payment was taken."
                : d.error.message,
            );
          }}
        >
          <h3>Assign early-access plan</h3>
          <label>
            Workspace ID
            <input name="id" required />
          </label>
          <label>
            Plan
            <select name="plan">
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="agency">Agency</option>
            </select>
          </label>
          <div className="form-actions">
            <Button>Assign access</Button>
          </div>
        </form>
      )}
    </>
  );
}
