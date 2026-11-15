import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { randomUUID } from "expo-crypto";
import { api, ApiError, auth } from "../lib/api";
import type { Business, Job, Lead, Usage, Page } from "../lib/types";
import { authErrorMessage } from "../lib/auth-error";

function useModel() {
  const [user, setUser] = useState<User | null>(null),
    [authReady, setAuthReady] = useState(false),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [usage, setUsage] = useState<Usage | null>(null),
    [job, setJob] = useState<Job | null>(null),
    [results, setResults] = useState<Business[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]),
    [leadCursor, setLeadCursor] = useState<string | null>(null),
    [history, setHistory] = useState<Job[]>([]),
    [saved, setSaved] = useState<string[]>([]),
    [sources, setSources] = useState<Record<string, string>>({});
  const [research, setResearch] = useState<{
    id: string;
    businessId: string;
  } | null>(null);
  const action = useCallback(async (task: () => Promise<void>) => {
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
  }, []);
  const connect = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    try {
      await api("workspaces/current");
    } catch (e) {
      if (!(e instanceof ApiError) || e.code !== "WORKSPACE_REQUIRED") throw e;
      await api("mobile/session", { method: "POST" });
    }
    const value = await api<Usage>("usage");
    if (auth.currentUser?.uid === uid) {
      setUsage(value);
      setReady(true);
    }
  }, []);
  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setUser(next);
        setAuthReady(true);
        setReady(false);
        setJob(null);
        setResearch(null);
        setResults([]);
        setLeads([]);
        setHistory([]);
        setUsage(null);
        setSaved([]);
        setSources({});
        setError("");
        setNotice("");
        if (next?.emailVerified)
          void connect().catch((e) => setError(authErrorMessage(e)));
      }),
    [connect],
  );

  const refresh = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    const [l, h, u] = await Promise.all([
      api<Page<Lead>>("leads"),
      api<Page<Job>>("search"),
      api<Usage>("usage"),
    ]);
    if (auth.currentUser?.uid !== uid) return;
    setLeads(l.items);
    setLeadCursor(l.next || null);
    setHistory(h.items);
    setUsage(u);
  }, []);

  const [loadVersion, setLoadVersion] = useState(0);
  const jobId = job?.id;
  useEffect(() => {
    if (!jobId || !ready) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const j = await api<Job>(`search/${jobId}`);
        if (stopped) return;
        setJob({ ...j, id: jobId! });
        if (j.status === "completed") {
          const p = await api<Page<Business>>(`search/${jobId}/results`);
          if (stopped) return;
          setResults(p.items);
          setCursor(p.next || null);
          setLoading(false);
        } else if (["failed", "cancelled"].includes(j.status)) {
          setLoading(false);
          setError(j.error || "Search did not complete. Try another search.");
        } else timer = setTimeout(poll, 4000);
      } catch (e) {
        if (!stopped) {
          setError(authErrorMessage(e));
          timer = setTimeout(poll, 10000);
        }
      }
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [jobId, ready, loadVersion]);
  useEffect(() => {
    if (!research || !ready) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const j = await api<Job>(`search/${research!.id}`);
        if (stopped) return;
        if (j.status === "completed") {
          const p = await api<Page<Business>>(`search/${research!.id}/results`);
          if (stopped) return;
          const updated = p.items[0];
          if (updated) {
            setResults((old) =>
              old.map((b) => (b.id === updated.id ? updated : b)),
            );
            setSources((old) => ({ ...old, [updated.id]: research!.id }));
            setNotice(
              updated.email
                ? "Public email found. Delivery has not been verified."
                : "Research completed. Check the contact details and evidence below.",
            );
          }
          setResearch(null);
        } else if (["failed", "cancelled"].includes(j.status)) {
          setError(j.error || "Research did not complete.");
          setResearch(null);
        } else timer = setTimeout(poll, 4000);
      } catch (e) {
        if (!stopped) {
          setError(authErrorMessage(e));
          timer = setTimeout(poll, 10000);
        }
      }
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [research, ready]);
  function selectJob(next: Job) {
    setLoading(true);
    setLoadVersion((v) => v + 1);
    setResults([]);
    setCursor(null);
    setSaved([]);
    setSources({});
    setResearch(null);
    setJob(next);
  }
  async function search(input: {
    country: string;
    region: string;
    city: string;
    category: string;
    keyword: string;
  }) {
    if (!input.city.trim()) throw new Error("Enter a city to search.");
    const next = await api<{ id: string }>("search", {
      method: "POST",
      headers: { "Idempotency-Key": randomUUID() },
      body: JSON.stringify({ ...input, limit: 20 }),
    });
    selectJob({ id: next.id, status: "queued", input });
  }
  async function save(b: Business) {
    await api("leads", {
      method: "POST",
      body: JSON.stringify({
        jobId: sources[b.id] || job!.id,
        businessId: b.id,
      }),
    });
    setSaved((old) => [...old, b.id]);
    setNotice(`${b.name} saved.`);
  }
  async function verify(b: Business) {
    const next = await api<{ id: string }>("verification", {
      method: "POST",
      headers: { "Idempotency-Key": randomUUID() },
      body: JSON.stringify({
        jobId: sources[b.id] || job!.id,
        businessId: b.id,
      }),
    });
    setResearch({ id: next.id, businessId: b.id });
  }
  async function more() {
    const p = await api<Page<Business>>(
      `search/${job!.id}/results?after=${encodeURIComponent(cursor!)}`,
    );
    setResults((old) => [...old, ...p.items]);
    setCursor(p.next || null);
  }
  async function moreLeads() {
    const p = await api<Page<Lead>>(
      `leads?after=${encodeURIComponent(leadCursor!)}`,
    );
    setLeads((old) => [...old, ...p.items]);
    setLeadCursor(p.next || null);
  }
  async function updateLead(
    id: string,
    patch: { status?: string; notes?: string },
  ) {
    await api(`leads/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    setLeads((old) => old.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setNotice("Lead updated.");
  }
  return {
    user,
    setUser,
    authReady,
    ready,
    busy,
    error,
    notice,
    setNotice,
    action,
    connect,
    usage,
    job,
    results,
    cursor,
    loading,
    leads,
    leadCursor,
    history,
    saved,
    research,
    refresh,
    selectJob,
    search,
    save,
    verify,
    more,
    moreLeads,
    updateLead,
  };
}
const Context = createContext<ReturnType<typeof useModel> | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const value = useModel();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw new Error("Workspace provider missing");
  return context;
}
