"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import {
  Search,
  ArrowUpRight,
  Bookmark,
  Globe,
  ArrowRight,
  Download,
  RefreshCw,
  Plus,
  CheckCircle2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Button } from "./ui/button";
import {
  statuses,
  type Business,
  type Lead,
  type SearchQuery,
} from "@/lib/domain";
type Job = {
  id: string;
  kind: string;
  status: string;
  progress: number;
  createdAt: string;
  error?: string;
  input?: SearchQuery;
};
type Usage = {
  used: number;
  reserved: number;
  audits: number;
  plan: { name: string; credits: number; leads: number; audits: number };
};
type ResultPage = { items: Business[]; next: string | null };
const usStates =
  "Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming".split(
    "|",
  );
async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const r = await fetch("/api/v1/" + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || "Request failed.");
  return data;
}
function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <Search size={34} />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
export function Dashboard({ section }: { section: string }) {
  const [searchCountry, setSearchCountry] = useState("US");
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [results, setResults] = useState<Business[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [leadCursor, setLeadCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("all");
  const [score, setScore] = useState(0);
  const [sort, setSort] = useState("name");
  const [lead, setLead] = useState<
    (Lead & { activity?: { at: string; fields: string[] }[] }) | null
  >(null);
  const refresh = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError("");
    try {
      if (section.startsWith("leads/")) {
        setLead(await api("leads/" + section.split("/")[1]));
      } else if (section === "usage" || section === "billing") {
        setUsage(await api("usage"));
      } else if (section === "search/history" || section === "audits") {
        const d = await api<{ items: Job[] }>("search");
        setJobs(d.items);
      } else if (
        section === "leads" ||
        section === "analytics" ||
        section === ""
      ) {
        const [l, u, j] = await Promise.all([
          api<{ items: Lead[]; next: string | null }>("leads"),
          api<Usage>("usage"),
          api<{ items: Job[] }>("search"),
        ]);
        setLeads(l.items);
        setLeadCursor(l.next);
        setUsage(u);
        setJobs(j.items);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [section]);
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) void refresh();
    });
    return () => controller.abort();
  }, [refresh]);
  useEffect(() => {
    if (section !== "search") return;
    const id = new URLSearchParams(window.location.search).get("job");
    if (id)
      api<Job>("search/" + encodeURIComponent(id))
        .then(setJob)
        .catch((e) => setError(e.message));
  }, [section]);
  const jobId = job?.id;
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const current = await api<Job>("search/" + jobId);
        if (cancelled) return;
        setJob(current);
        if (current.status === "completed") {
          const data = await api<ResultPage>("search/" + jobId + "/results");
          if (!cancelled) {
            setResults(data.items);
            setCursor(data.next);
          }
        } else if (
          current.status !== "failed" &&
          current.status !== "cancelled"
        )
          timer = setTimeout(poll, 2500);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId]);
  async function search(form: FormData) {
    setBusy(true);
    setError("");
    setResults([]);
    setSelected([]);
    try {
      const query = {
        country: form.get("country"),
        region: form.get("region"),
        city: form.get("city"),
        category: form.get("category"),
        keyword: form.get("keyword"),
        limit: Number(form.get("limit")),
      };
      const { id } = await api<{ id: string }>("search", {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify(query),
      });
      setJob(await api("search/" + id));
      window.history.replaceState(null, "", "/dashboard/search?job=" + id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save(ids: string[]) {
    if (!job) return;
    setBusy(true);
    try {
      for (const businessId of ids)
        await api("leads", {
          method: "POST",
          body: JSON.stringify({ jobId: job.id, businessId }),
        });
      setNotice(ids.length + " lead(s) saved.");
      setSelected([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function verify(b: Business, audit = false) {
    if (!job) return;
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>(
        audit ? "audits" : "verification",
        {
          method: "POST",
          headers: { "idempotency-key": crypto.randomUUID() },
          body: JSON.stringify({ jobId: job.id, businessId: b.id }),
        },
      );
      setJob(await api("search/" + id));
      setResults([]);
      window.history.replaceState(null, "", "/dashboard/search?job=" + id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function exportLeads() {
    try {
      const r = await fetch("/api/v1/leads/export");
      if (!r.ok) {
        const d = await r.json();
        throw new Error(d.error.message);
      }
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "business-finder-leads.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const title =
    section === ""
      ? "A clearer view of your pipeline."
      : section === "search"
        ? "Discover businesses"
        : section === "leads"
          ? "Your saved leads"
          : section.startsWith("leads/")
            ? lead?.business.name || "Lead details"
            : section === "search/history"
              ? "Search history"
              : section === "billing"
                ? "Your plan"
                : section === "usage"
                  ? "Usage & limits"
                  : section === "analytics"
                    ? "Pipeline insights"
                    : section === "audits"
                      ? "Website audits"
                      : "Account settings";
  const visibleResults = results
    .filter(
      (b) =>
        b.name.toLowerCase().includes(filter.toLowerCase()) &&
        (status === "all" || b.websiteStatus === status) &&
        (!score ||
          (b.opportunityScore !== null && b.opportunityScore >= score)),
    )
    .sort((a, b) =>
      sort === "score"
        ? (b.opportunityScore ?? -1) - (a.opportunityScore ?? -1)
        : a.name.localeCompare(b.name),
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {section === "" ? "YOUR WORKSPACE" : "BUSINESS FINDER"}
          </span>
          <h1>{title}</h1>
          <p>
            {section === "search"
              ? "Start with a market. Find the businesses worth understanding."
              : section === "leads"
                ? "Keep your research and next steps in one place."
                : "Evidence-led research for your next opportunity."}
          </p>
        </div>
        {section === "" && (
          <Button asChild>
            <Link href="/dashboard/search">
              <Plus size={16} />
              New search
            </Link>
          </Button>
        )}
      </div>
      {error && (
        <div role="alert" className="notice error">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
      {loading && (
        <div className="loading" role="status">
          Loading workspace…
        </div>
      )}
      {section === "search" && (
        <>
          <form action={search} className="panel">
            <div className="form-grid">
              <label>
                Country
                <select
                  name="country"
                  value={searchCountry}
                  onChange={(event) => setSearchCountry(event.target.value)}
                >
                  <option value="US">United States</option>
                  <option value="CA">Canada</option>
                  <option value="GB">United Kingdom</option>
                  <option value="AU">Australia</option>
                </select>
              </label>
              <label>
                State or province
                {searchCountry === "US" ? (
                  <select name="region" key="us-region">
                    <option value="">Any state</option>
                    {usStates.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    key={searchCountry}
                    name="region"
                    placeholder="Optional — full name"
                    maxLength={100}
                  />
                )}
              </label>
              <label>
                City
                <input
                  name="city"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="e.g. Austin"
                />
              </label>
              <label>
                Category
                <select name="category">
                  <option value="restaurant">Restaurants</option>
                  <option value="cafe">Cafés</option>
                  <option value="dentist">Dentists</option>
                  <option value="hairdresser">Hair salons</option>
                  <option value="car_repair">Auto repair</option>
                  <option value="hotel">Hotels</option>
                </select>
              </label>
              <label>
                Business keyword
                <input
                  name="keyword"
                  maxLength={100}
                  placeholder="Optional name filter"
                />
              </label>
              <label>
                Result limit
                <select name="limit">
                  <option>20</option>
                  <option>50</option>
                  <option>10</option>
                </select>
              </label>
            </div>
            <div className="form-actions">
              <Button disabled={busy}>
                <Search size={16} />
                {busy ? "Creating search…" : "Find businesses"}
              </Button>
              <small>1 credit per provider request · OpenStreetMap</small>
            </div>
          </form>
          {job && (
            <div className="notice">
              <strong>
                {job.kind} · {job.status}
              </strong>
              {job.error && <p>{job.error}</p>}
              <div className="bar" style={{ marginTop: 10 }}>
                <span style={{ width: job.progress + "%" }} />
              </div>
            </div>
          )}
          <div className="panel">
            <div className="page-heading" style={{ marginBottom: 15 }}>
              <h3>Search results</h3>
              <Button
                variant="outline"
                disabled={!selected.length || busy}
                onClick={() => save(selected)}
              >
                <Bookmark size={15} />
                Save selected ({selected.length})
              </Button>
            </div>
            {results.length > 0 ? (
              <>
                <div className="form-grid">
                  <label>
                    Search loaded results
                    <input
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      placeholder="Business name"
                    />
                  </label>
                  <label>
                    Website status
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      {[
                        "found",
                        "not_found",
                        "uncertain",
                        "unavailable",
                        "not_checked",
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Minimum known score
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={score}
                      onChange={(e) => setScore(Number(e.target.value))}
                    />
                  </label>
                </div>
                <label style={{ maxWidth: 200, marginTop: 12 }}>
                  Sort loaded results
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="name">Business name</option>
                    <option value="score">Opportunity score</option>
                  </select>
                </label>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Business</th>
                        <th>Website</th>
                        <th>Opportunity</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleResults.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <input
                              className="check"
                              type="checkbox"
                              aria-label={"Select " + b.name}
                              checked={selected.includes(b.id)}
                              onChange={(e) =>
                                setSelected((s) =>
                                  e.target.checked
                                    ? [...s, b.id]
                                    : s.filter((x) => x !== b.id),
                                )
                              }
                            />
                          </td>
                          <td>
                            {b.name}
                            <br />
                            <small>
                              {b.city} · {b.category}
                            </small>
                            <details>
                              <summary style={{ fontSize: 12 }}>
                                Details
                              </summary>
                              <p>
                                {b.address || "Address unavailable"}
                                <br />
                                {b.phone || "Phone unavailable"}
                                <br />
                                {b.email ? (
                                  <a
                                    className="text-link"
                                    href={`mailto:${b.email}`}
                                  >
                                    {b.email}
                                  </a>
                                ) : (
                                  "Public email not listed"
                                )}
                                <br />
                                {b.openingHours || "Opening hours not listed"}
                              </p>
                              {b.description && <p>{b.description}</p>}
                              {b.website && (
                                <a
                                  className="text-link"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  href={b.website}
                                >
                                  {b.websiteStatus === "found"
                                    ? "Matched website"
                                    : "Listed website"}{" "}
                                  ↗
                                </a>
                              )}
                              <p>
                                {b.evidence.join(" ")}
                                <br />
                                Confidence:{" "}
                                {b.websiteConfidence === null
                                  ? "Not assessed"
                                  : Math.round(b.websiteConfidence * 100) + "%"}
                                <br />
                                {b.lastVerifiedAt
                                  ? "Verified " +
                                    new Date(b.lastVerifiedAt).toLocaleString()
                                  : "Not yet verified"}
                              </p>
                              <small>
                                {b.provenance.attribution} ·{" "}
                                {b.provenance.license}
                              </small>
                            </details>
                          </td>
                          <td>
                            <span className="pill">
                              {b.websiteStatus.replaceAll("_", " ")}
                            </span>
                          </td>
                          <td>
                            {b.opportunityScore ?? "Unknown"}
                            {b.score?.incomplete && (
                              <small> · incomplete</small>
                            )}
                          </td>
                          <td>
                            <button
                              className="icon-button"
                              title="Save lead"
                              aria-label={"Save " + b.name}
                              onClick={() => save([b.id])}
                              disabled={busy}
                            >
                              <Bookmark size={17} />
                            </button>
                            <button
                              className="icon-button"
                              title="Verify website (1 credit)"
                              aria-label={"Verify " + b.name}
                              onClick={() => verify(b)}
                              disabled={busy}
                            >
                              <ShieldIcon />
                            </button>
                            {b.websiteStatus === "found" && (
                              <button
                                className="text-link"
                                onClick={() => verify(b, true)}
                                disabled={busy}
                              >
                                Audit
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {cursor && (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        const d = await api<ResultPage>(
                          "search/" + job!.id + "/results?after=" + cursor,
                        );
                        setResults((r) => [...r, ...d.items]);
                        setCursor(d.next);
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }}
                  >
                    Load more
                  </Button>
                )}
              </>
            ) : (
              <Empty
                title={
                  job?.status === "completed"
                    ? "No businesses returned"
                    : job?.status === "failed"
                      ? "Search failed"
                      : job && ["queued", "running"].includes(job.status)
                        ? "Search in progress"
                        : "Your next search starts here"
                }
                text={
                  job?.status === "completed"
                    ? "Check the city and state spelling, or try another category. OpenStreetMap coverage varies."
                    : job?.status === "failed"
                      ? job.error ||
                        "The provider could not complete this search. Please try again later."
                      : job && ["queued", "running"].includes(job.status)
                        ? job.error ||
                          "Waiting for the business data provider. Results will appear when the search completes."
                        : "Choose a location and category above. Results will retain their source and verification status."
                }
              />
            )}
          </div>
        </>
      )}
      {section === "" && !loading && (
        <>
          <div className="stats">
            <Stat
              label="Saved leads in this view"
              value={leads.length}
              icon={<Bookmark size={17} />}
            />
            <Stat
              label="Completed jobs in recent history"
              value={jobs.filter((j) => j.status === "completed").length}
              icon={<CheckCircle2 size={17} />}
            />
            <Stat
              label="Monthly credits used"
              value={usage?.used ?? "—"}
              icon={<Globe size={17} />}
            />
          </div>
          <div className="split">
            <div className="panel">
              <h3>Recent leads</h3>
              {leads.length ? (
                leads.slice(0, 5).map((l) => (
                  <Link
                    className="list-row"
                    href={"/dashboard/leads/" + l.id}
                    key={l.id}
                  >
                    <span>
                      {l.business.name}
                      <br />
                      <small>{l.business.city}</small>
                    </span>
                    <span className="pill">{l.status}</span>
                  </Link>
                ))
              ) : (
                <Empty
                  title="A fresh start for your pipeline."
                  text="Save a business from search to keep its information and your next steps together."
                  action={
                    <Button asChild>
                      <Link href="/dashboard/search">
                        Discover businesses <ArrowRight size={16} />
                      </Link>
                    </Button>
                  }
                />
              )}
            </div>
            <div className="panel">
              <span className="eyebrow">YOUR RESEARCH WORKFLOW</span>
              <h3>Make every lead count.</h3>
              {[
                "Find businesses in a market you know.",
                "Verify before drawing conclusions.",
                "Record a useful next step.",
              ].map((s, i) => (
                <div className="list-row" key={s}>
                  <span className="pill">0{i + 1}</span>
                  <p>{s}</p>
                </div>
              ))}
              <Link className="text-link" href="/how-it-works">
                Explore the workflow ↗
              </Link>
            </div>
          </div>
        </>
      )}
      {section === "leads" && !loading && (
        <div className="panel">
          <div className="form-grid">
            <label>
              Search loaded leads
              <input
                placeholder="Business name"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </label>
            <label>
              Pipeline status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="all">All stages</option>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <Button
              variant="outline"
              style={{ alignSelf: "end" }}
              onClick={exportLeads}
            >
              <Download size={16} />
              Export CSV (up to 1,000)
            </Button>
          </div>
          {leads.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Location</th>
                    <th>Stage</th>
                    <th>Follow-up</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {leads
                    .filter(
                      (l) =>
                        l.business.name
                          .toLowerCase()
                          .includes(filter.toLowerCase()) &&
                        (status === "all" || l.status === status),
                    )
                    .map((l) => (
                      <tr key={l.id}>
                        <td>{l.business.name}</td>
                        <td>{l.business.city}</td>
                        <td>
                          <span className="pill">{l.status}</span>
                        </td>
                        <td>{l.followUp || "Not scheduled"}</td>
                        <td>
                          <Link
                            className="text-link"
                            href={"/dashboard/leads/" + l.id}
                          >
                            Open{" "}
                            <ArrowUpRight
                              size={13}
                              style={{ display: "inline" }}
                            />
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              title="No saved leads yet."
              text="Discover businesses and save the ones you want to research further."
              action={
                <Button asChild>
                  <Link href="/dashboard/search">Find your first lead</Link>
                </Button>
              }
            />
          )}{" "}
          {leadCursor && (
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  const d = await api<{ items: Lead[]; next: string | null }>(
                    "leads?after=" + leadCursor,
                  );
                  setLeads((l) => [...l, ...d.items]);
                  setLeadCursor(d.next);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Load more leads
            </Button>
          )}
        </div>
      )}
      {section.startsWith("leads/") && lead && !loading && (
        <div className="split">
          <div>
            <form
              className="panel"
              action={async (f) => {
                setBusy(true);
                try {
                  await api("leads/" + lead.id, {
                    method: "PATCH",
                    body: JSON.stringify({
                      status: f.get("status"),
                      notes: f.get("notes"),
                      tags: String(f.get("tags"))
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                      followUp: f.get("followUp") || null,
                    }),
                  });
                  setNotice("Lead updated.");
                  await refresh();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <div className="form-grid">
                <label>
                  Status
                  <select name="status" defaultValue={lead.status}>
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Follow-up date
                  <input
                    type="date"
                    name="followUp"
                    defaultValue={lead.followUp || ""}
                  />
                </label>
                <label>
                  Tags, separated by commas
                  <input name="tags" defaultValue={lead.tags.join(", ")} />
                </label>
              </div>
              <label style={{ marginTop: 20 }}>
                Research notes
                <textarea
                  name="notes"
                  maxLength={20000}
                  defaultValue={lead.notes}
                />
              </label>
              <div className="form-actions">
                <Button disabled={busy}>Save changes</Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={async () => {
                    if (
                      !window.confirm(
                        "Remove this saved lead and its activity?",
                      )
                    )
                      return;
                    try {
                      await api("leads/" + lead.id, { method: "DELETE" });
                      router.push("/dashboard/leads");
                      router.refresh();
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Remove lead
                </Button>
              </div>
            </form>
            <div className="panel">
              <h3>Activity</h3>
              {lead.activity?.length ? (
                lead.activity.map((a, i) => (
                  <div className="list-row" key={i}>
                    <span>Updated {a.fields.join(", ")}</span>
                    <small>{new Date(a.at).toLocaleString()}</small>
                  </div>
                ))
              ) : (
                <p>No updates recorded yet.</p>
              )}
            </div>
          </div>
          <div className="panel">
            <h3>Business evidence</h3>
            <p>
              {lead.business.address || "Address not provided"}
              <br />
              {lead.business.city}, {lead.business.country}
              <br />
              {lead.business.phone || "Phone not provided"}
            </p>
            <div className="list-row">
              <span>Website</span>
              <span className="pill">
                {lead.business.websiteStatus.replaceAll("_", " ")}
              </span>
            </div>
            <div className="list-row">
              <span>Opportunity score</span>
              <strong>{lead.business.opportunityScore ?? "Unknown"}</strong>
            </div>
            {lead.business.evidence.map((e) => (
              <p key={e} style={{ marginBottom: 10 }}>
                {e}
              </p>
            ))}
            <small>
              {lead.business.provenance.attribution} ·{" "}
              {lead.business.provenance.license}
            </small>
          </div>
        </div>
      )}
      {(section === "search/history" || section === "audits") && !loading && (
        <div className="panel">
          {jobs.filter((j) => section !== "audits" || j.kind === "audit")
            .length ? (
            jobs
              .filter((j) => section !== "audits" || j.kind === "audit")
              .map((j) => (
                <Link
                  href={"/dashboard/search?job=" + j.id}
                  className="list-row"
                  key={j.id}
                >
                  <span>
                    {j.input?.city || j.kind}
                    <br />
                    <small>{new Date(j.createdAt).toLocaleString()}</small>
                  </span>
                  <span className="pill">{j.status}</span>
                </Link>
              ))
          ) : (
            <Empty
              title="No jobs to show."
              text="Your searches and audits will be recorded here, including their progress and results."
            />
          )}
        </div>
      )}
      {section === "analytics" && !loading && (
        <div className="panel">
          <h3>Lead pipeline</h3>
          <p>Based on the latest {leads.length} loaded leads.</p>
          {leads.length ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={statuses.map((s) => ({
                    stage: s,
                    count: leads.filter((l) => l.status === s).length,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 9 }} interval={0} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#21734f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty
              title="Insights begin with your first lead."
              text="Save leads and update their status to see how your pipeline develops."
            />
          )}
        </div>
      )}
      {section === "usage" && usage && !loading && (
        <>
          <div className="stats">
            <Stat label="Credits used" value={usage.used} />
            <Stat label="Credits reserved" value={usage.reserved} />
            <Stat label="Monthly allowance" value={usage.plan.credits} />
          </div>
          <div className="panel">
            <h3>{usage.plan.name} workspace</h3>
            <div className="bar">
              <span
                style={{
                  width:
                    Math.min(
                      100,
                      ((usage.used + usage.reserved) / usage.plan.credits) *
                        100,
                    ) + "%",
                }}
              />
            </div>
            <p style={{ marginTop: 18 }}>
              One provider search request costs 1 credit, website verification
              costs 1 credit, and an audit costs 5 credits. Failed jobs release
              reserved credits after their retry limit. Limits reset each UTC
              calendar month.
            </p>
            <p style={{ marginTop: 14 }}>
              Audits reserved or completed: {usage.audits} / {usage.plan.audits}
            </p>
          </div>
        </>
      )}
      {section === "billing" && (
        <div className="panel">
          <span className="eyebrow">PAYMENTS DEFERRED</span>
          <h2>{usage?.plan.name || "Free"} plan</h2>
          <p style={{ margin: "20px 0" }}>
            Payment methods and self-service upgrades will be added later. You
            will not be charged. Workspace access and usage limits remain
            enforced.
          </p>
          <Button asChild variant="outline">
            <Link href="/pricing">
              View proposed plans <ArrowUpRight size={16} />
            </Link>
          </Button>
        </div>
      )}
      {section === "settings" && (
        <form
          className="panel"
          action={async (f) => {
            try {
              await api("settings", {
                method: "PATCH",
                body: JSON.stringify({ name: f.get("name") }),
              });
              setNotice("Profile updated.");
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <h3>Your profile</h3>
          <label style={{ maxWidth: 400 }}>
            Display name
            <input name="name" required maxLength={100} />
          </label>
          <div className="form-actions">
            <Button>Save profile</Button>
            <Link className="text-link" href="/forgot-password">
              Reset password
            </Link>
          </div>
          <p style={{ marginTop: 24 }}>
            Account deletion currently requires the platform owner. Automated
            account deletion and team management are not yet available.
          </p>
        </form>
      )}
    </>
  );
}
function ShieldIcon() {
  return <RefreshCw size={17} />;
}
function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
}) {
  return (
    <div className="stat">
      <div className="stat-label">
        {label}
        {icon}
      </div>
      <strong>{value}</strong>
      <small>Workspace data</small>
    </div>
  );
}
