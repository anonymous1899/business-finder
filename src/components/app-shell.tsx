"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  Bookmark,
  History,
  ChartNoAxesCombined,
  Gauge,
  Settings,
  CreditCard,
  Shield,
  LogOut,
  Compass,
} from "lucide-react";
import { Brand } from "./marketing";
import { Theme } from "./theme";
const links = [
  ["/dashboard", "Overview", LayoutDashboard],
  ["/dashboard/search", "Discover businesses", Search],
  ["/dashboard/leads", "Saved leads", Bookmark],
  ["/dashboard/search/history", "Search history", History],
  ["/dashboard/analytics", "Analytics", ChartNoAxesCombined],
  ["/dashboard/usage", "Usage & limits", Gauge],
  ["/dashboard/billing", "Plans", CreditCard],
  ["/dashboard/settings", "Settings", Settings],
] as const;
export function AppShell({
  children,
  admin = false,
}: {
  children: React.ReactNode;
  admin?: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  return (
    <>
      <aside className="sidebar">
        <Brand />
        <span className="side-caption">WORKSPACE</span>
        <nav>
          {links.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              className={"side-link " + (path === href ? "active" : "")}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
          {admin && (
            <Link
              href="/admin"
              className={
                "side-link " + (path.startsWith("/admin") ? "active" : "")
              }
            >
              <Shield size={18} />
              Administration
            </Link>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="notice">
            <strong>A little more clarity.</strong>
            <p style={{ fontSize: 11, marginTop: 7 }}>
              Good leads start with verified information.
            </p>
          </div>
          <Link href="/" className="side-link">
            <Compass size={18} />
            Back to website
          </Link>
        </div>
      </aside>
      <main className="app-main">
        <header className="topbar">
          <span className="muted">
            Your workspace{" "}
            <span style={{ margin: "0 10px", color: "var(--border)" }}>/</span>{" "}
            <strong style={{ color: "var(--text)" }}>Business Finder</strong>
          </span>
          <div className="actions">
            <Theme />
            <button
              className="icon-button"
              aria-label="Sign out"
              onClick={async () => {
                const r = await fetch("/api/v1/logout", { method: "POST" });
                if (r.ok) {
                  router.push("/login");
                  router.refresh();
                }
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </>
  );
}
