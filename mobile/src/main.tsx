import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { App as NativeApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  type User,
} from "firebase/auth";
import {
  Search,
  Bookmark,
  Clock,
  UserRound,
  ArrowUpRight,
  MapPin,
  LogOut,
  RefreshCw,
  Plus,
  Check,
  ScanSearch,
  Mail,
  Phone,
  Globe,
  Building2,
  Sparkles,
  Coffee,
  Utensils,
  Stethoscope,
  Scissors,
  Wrench,
  Hotel,
} from "lucide-react";
import {
  api,
  ApiError,
  auth,
  configured,
  states,
  type Business,
  type Job,
  type Lead,
  type Usage,
  type Page,
} from "./api";
import "./style.css";
import { authErrorMessage } from "./auth-error";
const stages = [
  "New",
  "Researching",
  "Ready to Contact",
  "Contacted",
  "Replied",
  "Interested",
  "Proposal Sent",
  "Won",
  "Lost",
  "Not Interested",
];
const categories = [
  ["restaurant", "Restaurants"],
  ["cafe", "Cafés"],
  ["dentist", "Dentists"],
  ["hairdresser", "Hair salons"],
  ["car_repair", "Auto repair"],
  ["hotel", "Hotels"],
];

function App() {
  const [category, setCategory] = useState("restaurant");
  const [contactFilter, setContactFilter] = useState("all");
  const [resultQuery, setResultQuery] = useState("");
  const [research, setResearch] = useState<{
    id: string;
    businessId: string;
  } | null>(null);
  const [resultSources, setResultSources] = useState<Record<string, string>>(
    {},
  );
  const [viewLoading, setViewLoading] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [authLoading, setAuthLoading] = useState(true);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [tab, setTab] = useState<"discover" | "leads" | "history" | "account">(
    "discover",
  );
  const [country, setCountry] = useState("US"),
    [job, setJob] = useState<Job | null>(null),
    [results, setResults] = useState<Business[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]),
    [history, setHistory] = useState<Job[]>([]),
    [usage, setUsage] = useState<Usage | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set()),
    [cursor, setCursor] = useState<string | null>(null),
    [leadCursor, setLeadCursor] = useState<string | null>(null);
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    const listener = NativeApp.addListener("backButton", () => {
      if (tab !== "discover") setTab("discover");
      else void NativeApp.minimizeApp();
    });
    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, [tab]);
  function openWebsite(
    event: React.MouseEvent<HTMLAnchorElement>,
    url: string,
  ) {
    if (Capacitor.isNativePlatform()) {
      event.preventDefault();
      void Browser.open({ url }).catch(() =>
        setError("Unable to open this website."),
      );
    }
  }
  async function connect() {
    try {
      await api("workspaces/current");
    } catch (e) {
      if (!(e instanceof ApiError) || e.code !== "WORKSPACE_REQUIRED") throw e;
      await api("mobile/session", { method: "POST" });
    }
    return api<Usage>("usage");
  }
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    return onAuthStateChanged(auth, (next) => {
      setReady(false);
      setUser(next);
      setAuthLoading(false);
      setJob(null);
      setResearch(null);
      setResultSources({});
      setResults([]);
      setContactFilter("all");
      setResultQuery("");
      setLeads([]);
      setHistory([]);
      setUsage(null);
      setSaved(new Set());
      setTab("discover");
    });
  }, []);
  useEffect(() => {
    if (!user?.emailVerified) return;
    let cancelled = false;
    connect()
      .then((value) => {
        if (!cancelled) {
          setUsage(value);
          setReady(true);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);
  async function action(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setViewLoading(true);
    const load = async () => {
      if (tab === "leads") {
        const p = await api<Page<Lead>>("leads");
        if (!cancelled) {
          setLeads(p.items);
          setLeadCursor(p.next || null);
        }
      }
      if (tab === "history") {
        const p = await api<Page<Job>>("search");
        if (!cancelled) setHistory(p.items);
      }
      if (tab === "account") {
        const value = await api<Usage>("usage");
        if (!cancelled) setUsage(value);
      }
    };
    load()
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setViewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, ready]);
  useEffect(() => {
    if (!job?.id || !ready) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const id = job.id;
    setResultsLoading(true);
    const poll = async () => {
      try {
        const value = await api<Job>(`search/${id}`);
        if (cancelled) return;
        setJob({ ...value, id });
        if (value.status === "completed") {
          const p = await api<Page<Business>>(`search/${id}/results`);
          if (!cancelled) {
            setResults(p.items);
            setCursor(p.next || null);
            setResultsLoading(false);
          }
        } else if (!["failed", "cancelled"].includes(value.status))
          timer = setTimeout(poll, 4000);
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          timer = setTimeout(poll, 10000);
        }
      }
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job?.id, ready]);
  function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    void action(async () => {
      if (!auth) return;
      const email = String(f.get("email")).trim(),
        password = String(f.get("password") || "");
      if (mode === "reset") {
        await sendPasswordResetEmail(auth, email);
        setNotice(
          "If an account exists for that email, you’ll receive password reset instructions. Check your inbox and spam folder.",
        );
        return;
      }
      if (mode === "register") {
        const c = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(c.user);
        await signOut(auth);
        setMode("login");
        setNotice("Verify your email, then sign in.");
        return;
      }
      const c = await signInWithEmailAndPassword(auth, email, password);
      if (!c.user.emailVerified) {
        await signOut(auth);
        throw new Error("Verify your email before signing in.");
      }
    });
  }
  useEffect(() => {
    if (!research || !ready) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const status = await api<Job>(`search/${research.id}`);
        if (cancelled) return;
        if (status.status === "completed") {
          const page = await api<Page<Business>>(
            `search/${research.id}/results`,
          );
          if (cancelled) return;
          const updated = page.items[0];
          if (updated) {
            setResults((old) =>
              old.map((b) => (b.id === updated.id ? updated : b)),
            );
            setResultSources((old) => ({ ...old, [updated.id]: research.id }));
            setNotice(
              updated.email
                ? `Public email found for ${updated.name}.`
                : updated.websiteStatus === "found"
                  ? `Research complete for ${updated.name}. No public email was found on the checked pages.`
                  : `We couldn’t confirm contact details for ${updated.name}. See Business details & sources for the reason.`,
            );
          }
          setResearch(null);
        } else if (["failed", "cancelled"].includes(status.status)) {
          setError(status.error || "Website research could not complete.");
          setResearch(null);
        } else timer = setTimeout(poll, 4000);
      } catch (e) {
        if (!cancelled) {
          setError(authErrorMessage(e));
          timer = setTimeout(poll, 10000);
        }
      }
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [research, ready]);
  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    void action(async () => {
      const input = {
        country,
        region: String(f.get("region") || "").trim(),
        city: String(f.get("city")).trim(),
        category: String(f.get("category")),
        keyword: String(f.get("keyword") || "").trim(),
        limit: 20,
      };
      const next = await api<{ id: string }>("search", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(input),
      });
      setResults([]);
      setContactFilter("all");
      setResultQuery("");
      setCursor(null);
      setSaved(new Set());
      setResultSources({});
      setJob({ id: next.id, status: "queued", input });
    });
  }
  async function save(b: Business) {
    await api("leads", {
      method: "POST",
      body: JSON.stringify({
        jobId: resultSources[b.id] || job!.id,
        businessId: b.id,
      }),
    });
    setSaved((old) => new Set([...old, b.id]));
    setNotice(`${b.name} saved.`);
  }
  function card(b: Business, lead?: Lead) {
    return (
      <article className="business" key={b.id}>
        <div className="business-top">
          <div className="monogram">{b.name.slice(0, 1)}</div>
          <div>
            <h3>{b.name}</h3>
            <p>
              <MapPin size={13} />
              {b.city}
              {b.region ? `, ${b.region}` : ""}
            </p>
          </div>
        </div>
        <p className="category-label">
          <Building2 size={13} />
          {categories.find(([id]) => id === b.category)?.[1] ||
            b.category ||
            "Local business"}
        </p>
        {b.description && (
          <p className="business-description">{b.description}</p>
        )}
        <div className="contact-grid">
          <div>
            <MapPin size={16} />
            <span>
              <small>ADDRESS</small>
              {b.address || "Street address not listed"}
            </span>
          </div>
          <div>
            <Phone size={16} />
            <span>
              <small>PHONE</small>
              {b.phone ? (
                <a href={`tel:${b.phone.replace(/[^+\d]/g, "")}`}>{b.phone}</a>
              ) : (
                "Not listed by source"
              )}
            </span>
          </div>
          <div>
            <Mail size={16} />
            <span>
              <small>PUBLIC EMAIL</small>
              {b.email ? (
                <>
                  <a href={`mailto:${b.email}`}>{b.email}</a>
                  <small>Published address · delivery not verified</small>
                </>
              ) : b.lastVerifiedAt ? (
                b.websiteStatus === "found" ? (
                  "Not found on checked pages"
                ) : (
                  "Unable to confirm from website"
                )
              ) : b.website ? (
                "Not supplied · research website"
              ) : (
                "Not listed by source"
              )}
            </span>
          </div>
          <div>
            <Globe size={16} />
            <span>
              <small>WEBSITE</small>
              {b.website && /^https?:\/\//i.test(b.website) ? (
                <a
                  href={b.website}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => openWebsite(e, b.website!)}
                >
                  {new URL(b.website).hostname.replace(/^www\./, "")}{" "}
                  <ArrowUpRight size={12} />
                </a>
              ) : (
                "Not listed by source"
              )}
            </span>
          </div>
        </div>
        <div className="chips">
          <span>
            {b.websiteStatus === "found"
              ? "Website matched"
              : b.websiteStatus === "not_checked"
                ? "Website not researched"
                : `Website ${b.websiteStatus.replaceAll("_", " ")}`}
          </span>
          {b.opportunityScore !== null && (
            <span>Opportunity score {b.opportunityScore}</span>
          )}
        </div>
        <div className="card-actions">
          {!lead && b.website && (
            <button
              className="research-button secondary"
              disabled={busy || !!research || saved.has(b.id)}
              onClick={() =>
                void action(async () => {
                  const next = await api<{ id: string }>("verification", {
                    method: "POST",
                    headers: { "Idempotency-Key": crypto.randomUUID() },
                    body: JSON.stringify({
                      jobId: resultSources[b.id] || job!.id,
                      businessId: b.id,
                    }),
                  });
                  setResearch({ id: next.id, businessId: b.id });
                })
              }
            >
              <Sparkles size={15} />
              {research?.businessId === b.id
                ? "Researching…"
                : "Research website · 1 credit"}
            </button>
          )}
          {b.website && /^https?:\/\//i.test(b.website) && (
            <a
              href={b.website}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => openWebsite(e, b.website!)}
            >
              Website <ArrowUpRight size={15} />
            </a>
          )}
          {b.phone && (
            <a href={`tel:${b.phone.replace(/[^+\d]/g, "")}`}>Call</a>
          )}
          {!lead && (
            <button
              className="quiet"
              disabled={busy || saved.has(b.id)}
              onClick={() => void action(() => save(b))}
            >
              {saved.has(b.id) ? <Check size={16} /> : <Plus size={16} />}{" "}
              {saved.has(b.id) ? "Saved" : "Save lead"}
            </button>
          )}
        </div>
        {lead && (
          <>
            <label>
              Pipeline stage
              <select
                disabled={busy}
                value={lead.status}
                onChange={(e) => {
                  const status = e.target.value;
                  void action(async () => {
                    await api(`leads/${lead.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ status }),
                    });
                    setLeads((old) =>
                      old.map((l) => (l.id === lead.id ? { ...l, status } : l)),
                    );
                  });
                }}
              >
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <details>
              <summary>Notes</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const notes = String(
                    new FormData(e.currentTarget).get("notes"),
                  );
                  void action(async () => {
                    await api(`leads/${lead.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ notes }),
                    });
                    setLeads((old) =>
                      old.map((l) => (l.id === lead.id ? { ...l, notes } : l)),
                    );
                    setNotice("Notes saved.");
                  });
                }}
              >
                <textarea
                  aria-label={`Notes for ${b.name}`}
                  name="notes"
                  defaultValue={lead.notes}
                  maxLength={20000}
                />
                <button className="secondary" disabled={busy}>
                  Save notes
                </button>
              </form>
            </details>
          </>
        )}
        <details className="source-details">
          <summary>Business details & sources</summary>
          <p>
            <strong>Opening hours:</strong>{" "}
            {b.openingHours || "Not listed by source"}
          </p>
          <p>
            Retrieved {new Date(b.provenance.retrievedAt).toLocaleDateString()}.
            Public directory records may be incomplete or outdated.
          </p>
          {b.sourceIds
            ?.filter((s) => /^osm:(node|way|relation):\d+$/.test(s))
            .map((s) => (
              <a
                key={s}
                href={`https://www.openstreetmap.org/${s.split(":")[1]}/${s.split(":")[2]}`}
                target="_blank"
                rel="noreferrer"
              >
                View original business listing <ArrowUpRight size={12} />
              </a>
            ))}
          {b.emailSource && /^https?:\/\//i.test(b.emailSource) && (
            <p>
              <a href={b.emailSource} target="_blank" rel="noreferrer">
                Email source <ArrowUpRight size={12} />
              </a>
            </p>
          )}
          {b.evidence?.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </details>
        <small>
          {b.provenance.attribution} · {b.provenance.license}
        </small>
      </article>
    );
  }
  if (authLoading)
    return (
      <main className="welcome">
        <div className="brand">
          <ScanSearch /> Business Finder
        </div>
        <p>Opening your workspace…</p>
      </main>
    );
  if (!ready)
    return (
      <main className="welcome">
        <div className="brand">
          <ScanSearch /> Business Finder
        </div>
        <span className="eyebrow">YOUR NEXT OPPORTUNITY</span>
        <h1>
          {user?.emailVerified
            ? "Your workspace"
            : mode === "register"
              ? "Build your next connection."
              : mode === "reset"
                ? "Let’s get you back in."
                : "Local businesses.\nReal opportunities."}
        </h1>
        <p>
          Find businesses, understand their potential, and build your next
          connection.
        </p>
        {!configured ? (
          <div className="message">
            Business Finder is being set up. The online service must be
            connected before this app can sign in.
          </div>
        ) : user?.emailVerified ? (
          <>
            <p className="message" role="status">
              {error || "Connecting…"}
            </p>
            <button
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  setUsage(await connect());
                  setReady(true);
                })
              }
            >
              Reconnect
            </button>
            <button className="quiet" onClick={() => void signOut(auth!)}>
              Sign out
            </button>
          </>
        ) : (
          <>
            {mode === "login" && !Capacitor.isNativePlatform() && (
              <button
                className="google-signin secondary"
                disabled={busy}
                onClick={() =>
                  void action(async () => {
                    if (!auth) return;
                    const provider = new GoogleAuthProvider();
                    provider.setCustomParameters({ prompt: "select_account" });
                    await signInWithPopup(auth, provider);
                  })
                }
              >
                Continue with Google
              </button>
            )}
            <form onSubmit={authenticate}>
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
              {mode !== "reset" && (
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    autoComplete={
                      mode === "register" ? "new-password" : "current-password"
                    }
                    minLength={mode === "register" ? 12 : 1}
                    required
                  />
                </label>
              )}
              <button disabled={busy}>
                {busy
                  ? "Please wait…"
                  : mode === "register"
                    ? "Create account"
                    : mode === "reset"
                      ? "Send reset email"
                      : "Sign in"}
                <ArrowUpRight size={18} />
              </button>
            </form>
            {error && (
              <div className="message" role="alert">
                {error}
              </div>
            )}
            {notice && (
              <div className="message" role="status">
                {notice}
              </div>
            )}
            <div className="auth-options">
              <button
                className="text-button"
                onClick={() => {
                  setMode(mode === "register" ? "login" : "register");
                  setError("");
                }}
              >
                {mode === "register"
                  ? "Already have an account?"
                  : "Create an account"}
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setMode(mode === "reset" ? "login" : "reset");
                  setError("");
                  setNotice("");
                }}
              >
                {mode === "reset" ? "Back to sign in" : "Forgot password?"}
              </button>
            </div>
            <p className="fine">
              {Capacitor.isNativePlatform()
                ? "Use your Business Finder email and password. If you joined with Google, set a password through Forgot password first."
                : "Use the same sign-in method as the web app: Google or email and password."}{" "}
              No payment required.
            </p>
          </>
        )}
      </main>
    );
  return (
    <div className="app">
      <header>
        <div className="brand">
          <ScanSearch size={22} /> Business Finder
        </div>
        <span className="plan">{usage?.plan.name || "Free"}</span>
      </header>
      <main className="content" key={tab}>
        {error && (
          <div className="message" role="alert">
            {error}
            <button className="text-button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}
        {notice && (
          <div className="message" role="status">
            {notice}
          </div>
        )}
        {tab === "discover" && (
          <>
            <section className="discovery-hero">
              <span className="eyebrow">
                <span className="live-dot" /> YOUR DISCOVERY WORKSPACE
              </span>
              <h1>
                A new connection
                <br />
                <span className="accent">starts here.</span>
              </h1>
              <p className="intro">
                Find the right businesses. Make your next move.
              </p>
              {usage && (
                <div className="credit-meter">
                  <span>
                    <strong>
                      {Math.max(
                        0,
                        usage.plan.credits - usage.used - usage.reserved,
                      )}
                    </strong>{" "}
                    credits available
                  </span>
                  <button type="button" onClick={() => setTab("history")}>
                    <Clock size={14} /> Recent searches
                  </button>
                </div>
              )}
            </section>
            <details
              className="search-panel"
              open={!job}
              key={job?.id || "new-search"}
            >
              <summary>
                <Search size={17} />
                {job
                  ? `Search settings · ${job.input?.city || "Business research"}`
                  : "Choose your market"}
              </summary>
              <form className="search-form" onSubmit={search}>
                <h2 className="form-heading">
                  <Search size={18} /> New discovery
                </h2>
                <div className="two">
                  <label>
                    Country
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    >
                      {[
                        ["US", "United States"],
                        ["CA", "Canada"],
                        ["GB", "United Kingdom"],
                        ["AU", "Australia"],
                      ].map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    State / province
                    {country === "US" ? (
                      <select name="region" key="us">
                        <option value="">Any state</option>
                        {states.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        name="region"
                        key={country}
                        placeholder="Optional"
                        maxLength={100}
                      />
                    )}
                  </label>
                </div>
                <label>
                  City
                  <input
                    name="city"
                    placeholder="e.g. Abilene"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </label>
                <fieldset className="category-picker">
                  <legend>What are you looking for?</legend>
                  <input type="hidden" name="category" value={category} />
                  <div className="category-options">
                    {categories.map(([v, l], i) => {
                      const Icon = [
                        Utensils,
                        Coffee,
                        Stethoscope,
                        Scissors,
                        Wrench,
                        Hotel,
                      ][i];
                      return (
                        <button
                          type="button"
                          key={v}
                          aria-pressed={category === v}
                          className={category === v ? "selected" : ""}
                          onClick={() => setCategory(v)}
                        >
                          <Icon size={19} />
                          <span>{l}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <label>
                  Business name <span className="optional">optional</span>
                  <input
                    name="keyword"
                    placeholder="Filter by name"
                    maxLength={100}
                  />
                </label>
                <button
                  disabled={
                    busy ||
                    !!research ||
                    Boolean(job && ["queued", "running"].includes(job.status))
                  }
                >
                  <Search size={18} />
                  {busy ? "Please wait…" : "Discover businesses"}
                </button>
                <small>Up to 20 results · 1 search credit</small>
              </form>
            </details>
            {job && (
              <section className="results">
                <div className="results-heading">
                  <div>
                    <span className="eyebrow">YOUR DISCOVERY</span>
                    <h2>{job.input?.city || "Business"} results</h2>
                  </div>
                  <span className="result-count">{results.length} loaded</span>
                </div>
                <p className="results-note">
                  Open a website, check public contact details, or research a
                  business before saving it.
                </p>
                {results.length > 0 && (
                  <div className="result-toolbar">
                    <label className="result-search">
                      <Search size={16} />
                      <input
                        aria-label="Filter loaded businesses by name"
                        placeholder="Find in these results…"
                        value={resultQuery}
                        onChange={(e) => setResultQuery(e.target.value)}
                      />
                    </label>
                    <div className="filter-pills" aria-label="Contact filters">
                      {[
                        ["all", "All results"],
                        ["email", "Has email"],
                        ["phone", "Has phone"],
                        ["website", "Has website"],
                      ].map(([id, label]) => (
                        <button
                          type="button"
                          key={id}
                          aria-pressed={contactFilter === id}
                          onClick={() => setContactFilter(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {["queued", "running"].includes(job.status) ? (
                  <div className="message" role="status">
                    Searching… {job.error || "We’ll show your results here."}
                  </div>
                ) : job.status === "failed" ? (
                  <div className="message" role="alert">
                    {job.error || "Search failed. Try again later."}
                  </div>
                ) : job.status === "completed" && resultsLoading ? (
                  <p role="status">Loading results…</p>
                ) : job.status === "completed" && results.length === 0 ? (
                  <p className="empty">
                    No matches found. Check the location or try another
                    category.
                  </p>
                ) : null}
                {results
                  .filter(
                    (b) =>
                      b.name
                        .toLowerCase()
                        .includes(resultQuery.toLowerCase()) &&
                      (contactFilter === "all" ||
                        Boolean(
                          b[contactFilter as "email" | "phone" | "website"],
                        )),
                  )
                  .map((b) => card(b))}
                {results.length > 0 &&
                  !results.some(
                    (b) =>
                      b.name
                        .toLowerCase()
                        .includes(resultQuery.toLowerCase()) &&
                      (contactFilter === "all" ||
                        Boolean(
                          b[contactFilter as "email" | "phone" | "website"],
                        )),
                  ) && (
                    <div className="empty">
                      <Search size={28} />
                      <h3>No results match these filters</h3>
                      <p>
                        Filters apply to the businesses loaded in this search.
                      </p>
                      <button
                        className="secondary"
                        onClick={() => {
                          setResultQuery("");
                          setContactFilter("all");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                {cursor && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void action(async () => {
                        const p = await api<Page<Business>>(
                          `search/${job.id}/results?after=${cursor}`,
                        );
                        setResults((old) => [...old, ...p.items]);
                        setCursor(p.next || null);
                      })
                    }
                  >
                    Load more
                  </button>
                )}
              </section>
            )}
          </>
        )}
        {tab === "leads" && (
          <>
            <span className="eyebrow">YOUR PIPELINE</span>
            <h1>Saved leads</h1>
            <p className="intro">
              Keep your best opportunities organized and move each conversation
              forward.
            </p>
            {viewLoading ? (
              <p role="status">Loading your leads…</p>
            ) : leads.length ? (
              leads.map((l) => card(l.business, l))
            ) : (
              <div className="empty">
                <Bookmark />
                <h2>A place for your next connection</h2>
                <p>Save a business from Discover to start your pipeline.</p>
                <button onClick={() => setTab("discover")}>
                  Find businesses
                </button>
              </div>
            )}
            {leadCursor && (
              <button
                disabled={busy}
                onClick={() =>
                  void action(async () => {
                    const p = await api<Page<Lead>>(
                      `leads?after=${leadCursor}`,
                    );
                    setLeads((old) => [...old, ...p.items]);
                    setLeadCursor(p.next || null);
                  })
                }
              >
                Load more
              </button>
            )}
          </>
        )}
        {tab === "history" && (
          <>
            <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
            <h1>Search history</h1>
            {viewLoading ? (
              <p role="status">Loading search history…</p>
            ) : history.length ? (
              history.map((item) => (
                <button
                  className="history-item"
                  key={item.id}
                  onClick={() => {
                    setResultsLoading(true);
                    setResults([]);
                    setContactFilter("all");
                    setResultQuery("");
                    setCursor(null);
                    setJob(item);
                    setResearch(null);
                    setResultSources({});
                    setSaved(new Set());
                    setTab("discover");
                  }}
                >
                  <div>
                    <strong>{item.input?.city || "Business research"}</strong>
                    <p>
                      {item.input?.region} · {item.input?.category || item.kind}
                    </p>
                  </div>
                  <span>
                    {item.status}
                    <ArrowUpRight size={16} />
                  </span>
                </button>
              ))
            ) : (
              <p className="empty">Your searches will appear here.</p>
            )}
          </>
        )}
        {tab === "account" && (
          <>
            <span className="eyebrow">YOUR WORKSPACE</span>
            <h1>
              Make room
              <br />
              for opportunity.
            </h1>
            <div className="business">
              <h2>{usage?.plan.name || "Free"} plan</h2>
              <p>{user?.email}</p>
              <div className="usage">
                <strong>{usage?.used || 0}</strong>
                <span> / {usage?.plan.credits || 100} credits used</span>
              </div>
              <p>{usage?.reserved || 0} credits reserved for active jobs</p>
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  void action(async () => setUsage(await api<Usage>("usage")))
                }
              >
                <RefreshCw size={16} />
                Refresh usage
              </button>
            </div>
            <p className="fine">
              Payments are not enabled. Your workspace and saved leads are
              shared with the web app.
            </p>
            <button className="secondary" onClick={() => void signOut(auth!)}>
              <LogOut size={18} />
              Sign out
            </button>
          </>
        )}
      </main>
      <nav aria-label="Main navigation">
        {(
          [
            ["discover", Search, "Discover"],
            ["leads", Bookmark, "Leads"],
            ["history", Clock, "History"],
            ["account", UserRound, "Account"],
          ] as const
        ).map(([id, Icon, label]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => {
              setTab(id);
              setError("");
              setNotice("");
              window.scrollTo(0, 0);
            }}
          >
            <Icon size={21} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
