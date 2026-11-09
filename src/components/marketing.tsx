import Link from "next/link";
import {
  ScanSearch,
  MapPin,
  Mail,
  ArrowUpRight,
  Search,
  ShieldCheck,
  PanelsTopLeft,
  ArrowRight,
  Check,
} from "lucide-react";
import { Button } from "./ui/button";
import { Theme } from "./theme";
export function Brand() {
  return (
    <Link href="/" className="brand">
      <span className="brand-icon">
        <ScanSearch size={20} />
      </span>
      Business Finder
    </Link>
  );
}
export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap">
      <header className="nav">
        <Brand />
        <nav className="nav-links">
          <Link href="/features">Features</Link>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <div className="actions">
          <Theme />
          <Link href="/login">Sign in</Link>
          <Button asChild>
            <Link href="/register">
              Get started <ArrowUpRight size={16} />
            </Link>
          </Button>
        </div>
      </header>
      {children}
      <footer className="footer">
        <span>© {new Date().getFullYear()} Business Finder</span>
        <div className="actions">
          <Link href="/faq">FAQ</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
export function Features() {
  return (
    <div className="feature-row">
      {[
        [
          Search,
          "Find the right businesses",
          "Search local businesses by city and category. Keep the source of every result in sight.",
        ],
        [
          ShieldCheck,
          "Research with confidence",
          "Separate confirmed websites from uncertain matches. See the evidence behind an opportunity.",
        ],
        [
          PanelsTopLeft,
          "Keep your pipeline moving",
          "Save your prospects, add notes, and track the next step from first research to won project.",
        ],
      ].map(([Icon, title, copy]) => {
        const I = Icon as typeof Search;
        return (
          <div key={String(title)}>
            <I size={27} />
            <h3>{String(title)}</h3>
            <p>{String(copy)}</p>
          </div>
        );
      })}
    </div>
  );
}
export function Pricing() {
  return (
    <>
      <div className="notice">
        Early access · Payments are not enabled. Pro and Agency pricing is
        proposed; upgrades will open later.
      </div>
      <div className="pricing-grid">
        {[
          {
            name: "Free",
            price: 0,
            items: [
              "100 monthly credits",
              "100 saved leads",
              "Website verification",
            ],
          },
          {
            name: "Pro",
            price: 19,
            items: [
              "2,000 monthly credits",
              "5,000 saved leads",
              "Audits and CSV exports",
            ],
          },
          {
            name: "Agency",
            price: 49,
            items: [
              "10,000 monthly credits",
              "20,000 saved leads",
              "Higher audit allowance",
            ],
          },
        ].map((p, i) => (
          <div
            key={p.name}
            className={"price-card " + (i === 1 ? "featured" : "")}
          >
            <span className="eyebrow">
              {i === 1
                ? "For growing pipelines"
                : i === 2
                  ? "For your agency"
                  : "Start exploring"}
            </span>
            <h3>{p.name}</h3>
            <div className="price">
              ${p.price}
              <small> / month{i > 0 ? " · proposed" : ""}</small>
            </div>
            <p>
              {i === 0 ? "A focused place to start." : "Planned paid tier."}
            </p>
            <ul>
              {p.items.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            {i === 0 ? (
              <Button asChild>
                <Link href="/register">
                  Create free account <ArrowRight size={16} />
                </Link>
              </Button>
            ) : (
              <span className="pill">Payments coming later</span>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
export function FAQ() {
  return (
    <>
      {[
        [
          "Does a missing website mean there is no website?",
          "No. Missing provider data is marked uncertain. A website is only confirmed when available evidence matches the business.",
        ],
        [
          "Where does business data come from?",
          "The first adapter supports OpenStreetMap through an operator-approved Overpass endpoint. Coverage varies by city and category. Attribution is retained with results.",
        ],
        [
          "Are payments available?",
          "Not yet. Free accounts are the starting point. Payment methods and self-service upgrades will be added later.",
        ],
        [
          "Does Business Finder send outreach?",
          "No. You can organize research, notes, lead statuses, and follow-up dates. Automated bulk outreach is not included.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}
export function Home() {
  return (
    <MarketingShell>
      <section className="hero hero-split">
        <div className="hero-copy">
          <div className="eyebrow">
            <span>●</span> Local discovery. Real possibilities.
          </div>
          <h1>
            Your next client
            <br />
            <em>is out there.</em>
          </h1>
          <p>
            Find local businesses, explore their public contact details, and
            turn a promising search into your next conversation.
          </p>
          <div className="actions">
            <Button asChild>
              <Link href="/register">
                Find businesses <ArrowRight size={17} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/how-it-works">See how it works</Link>
            </Button>
          </div>
          <small>
            No payment required. Built for independent developers and agencies.
          </small>
          <div className="hero-tags">
            <span>
              <MapPin size={14} /> Search by location
            </span>
            <span>
              <ShieldCheck size={14} /> Traceable sources
            </span>
          </div>
        </div>
        <aside
          className="workflow-visual"
          aria-label="How Business Finder works"
        >
          <div className="workflow-top">
            <span className="workflow-dot" /> YOUR DISCOVERY WORKSPACE{" "}
            <ScanSearch size={20} />
          </div>
          <div className="workflow-title">
            A little research.
            <br />
            <strong>A new connection.</strong>
          </div>
          <div className="workflow-step">
            <span className="workflow-icon">
              <Search size={21} />
            </span>
            <div>
              <strong>Discover your market</strong>
              <p>A city. A category. A focused shortlist.</p>
            </div>
            <span className="step-number">01</span>
          </div>
          <div className="workflow-step">
            <span className="workflow-icon">
              <Mail size={21} />
            </span>
            <div>
              <strong>Get the details</strong>
              <p>Public contacts, websites, and sources.</p>
            </div>
            <span className="step-number">02</span>
          </div>
          <div className="workflow-step">
            <span className="workflow-icon">
              <PanelsTopLeft size={21} />
            </span>
            <div>
              <strong>Make the next move</strong>
              <p>Save leads and track your progress.</p>
            </div>
            <span className="step-number">03</span>
          </div>
          <div className="workflow-bottom">
            <span>DISCOVER</span>
            <ArrowRight size={14} />
            <span>RESEARCH</span>
            <ArrowRight size={14} />
            <span>CONNECT</span>
          </div>
        </aside>
      </section>
      <section className="preview">
        <div className="preview-top">
          <span>START WITH A PLACE YOU KNOW</span>
          <span className="pill">Your first discovery</span>
        </div>
        <div className="preview-body">
          <h3>Explore a market.</h3>
          <p>Pick a location. Find businesses worth a closer look.</p>
          <form action="/dashboard/search" className="preview-grid">
            <label>
              Country
              <select name="country">
                <option value="US">United States</option>
                <option value="CA">Canada</option>
                <option value="GB">United Kingdom</option>
                <option value="AU">Australia</option>
              </select>
            </label>
            <label>
              City
              <input
                name="city"
                placeholder="e.g. Austin"
                required
                minLength={2}
              />
            </label>
            <label>
              Category
              <select name="category">
                <option value="restaurant">Restaurants</option>
                <option value="cafe">Cafés</option>
                <option value="dentist">Dentists</option>
                <option value="hairdresser">Hair salons</option>
              </select>
            </label>
            <Button style={{ alignSelf: "end" }}>
              <Search size={16} /> Explore
            </Button>
          </form>
          <div className="notice" style={{ marginBottom: 0 }}>
            Sign in to see live results. Public contact details vary by
            business; every result keeps its source.
          </div>
        </div>
      </section>
      <Features />
      <section className="section">
        <div className="section-head">
          <span className="eyebrow">Research → evidence → opportunity</span>
          <h2>
            Less guesswork.
            <br />
            More meaningful conversations.
          </h2>
          <p>
            Build a shortlist backed by what you actually know. Website status,
            technical checks, and source attribution stay alongside every saved
            lead.
          </p>
        </div>
        <div className="feature-row" style={{ paddingBottom: 0 }}>
          {[
            "Choose your market",
            "Review the evidence",
            "Build your pipeline",
          ].map((s, i) => (
            <div key={s}>
              <span className="eyebrow">0{i + 1}</span>
              <h3>{s}</h3>
              <p style={{ marginTop: 15 }}>
                {
                  [
                    "Search a supported country, city, and business category.",
                    "Verify a website and review objective technical findings.",
                    "Save promising businesses and keep the next action clear.",
                  ][i]
                }
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="section-head">
          <span className="eyebrow">Room to grow</span>
          <h2>A plan for your next chapter.</h2>
        </div>
        <Pricing />
      </section>
      <section className="section">
        <h2>Good questions. Clear answers.</h2>
        <div style={{ marginTop: 24 }}>
          <FAQ />
        </div>
      </section>
      <section className="section" style={{ textAlign: "center" }}>
        <Check style={{ margin: "0 auto 20px", color: "var(--accent)" }} />
        <h2>Make your next search count.</h2>
        <p style={{ margin: "20px 0" }}>
          Your next client starts with a better understanding of their business.
        </p>
        <Button asChild>
          <Link href="/register">
            Get started for free <ArrowUpRight size={16} />
          </Link>
        </Button>
      </section>
    </MarketingShell>
  );
}
