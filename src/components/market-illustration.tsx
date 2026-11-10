import { ArrowUpRight, MapPin, Search, Bookmark, Globe } from "lucide-react";
import Link from "next/link";

/** Decorative discovery illustration, not a map of real search results. */
export function MarketIllustration() {
  return (
    <aside
      className="market-scene"
      aria-label="Business discovery illustration"
    >
      <div className="scene-label">
        <span /> A WORLD OF LOCAL OPPORTUNITY
      </div>
      <svg className="neighborhood" viewBox="0 0 520 440" aria-hidden="true">
        <defs>
          <pattern
            id="blocks"
            width="104"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <rect x="10" y="10" width="82" height="78" rx="12" fill="#e7e3da" />
            <rect x="18" y="18" width="66" height="62" rx="7" fill="#f0ece5" />
          </pattern>
        </defs>
        <rect width="520" height="440" fill="#f6f3ed" />
        <rect width="520" height="440" fill="url(#blocks)" />
        <path
          d="M-20 370 Q130 220 250 270T550 80"
          stroke="#d5e1d4"
          strokeWidth="38"
          fill="none"
        />
        <path
          d="M52 0V440M156 0V440M260 0V440M364 0V440M468 0V440M0 100H520M0 200H520M0 300H520"
          stroke="#fffdf8"
          strokeWidth="12"
        />
        <circle
          cx="260"
          cy="205"
          r="108"
          fill="#df5a3210"
          stroke="#ce5634"
          strokeOpacity=".3"
          strokeDasharray="4 7"
        />
        <circle cx="260" cy="205" r="62" fill="#df5a3210" />
        <circle
          cx="260"
          cy="205"
          r="17"
          fill="#c84b27"
          stroke="white"
          strokeWidth="7"
        />
        <circle
          cx="156"
          cy="100"
          r="8"
          fill="#30352f"
          stroke="white"
          strokeWidth="4"
        />
        <circle
          cx="364"
          cy="300"
          r="8"
          fill="#30352f"
          stroke="white"
          strokeWidth="4"
        />
        <circle
          cx="468"
          cy="100"
          r="8"
          fill="#30352f"
          stroke="white"
          strokeWidth="4"
        />
      </svg>
      <div className="scene-search">
        <Search size={17} />
        <span>Your city. Your next connection.</span>
        <span className="scene-shortcut">↵</span>
      </div>
      <div className="scene-pin">
        <MapPin size={26} />
      </div>
      <div className="scene-card">
        <div className="scene-card-icon">
          <Globe size={20} />
        </div>
        <div>
          <small>FROM DISCOVERY TO ACTION</small>
          <strong>Find your next opportunity</strong>
          <p>Contacts, website evidence, and a clear next step.</p>
        </div>
      </div>
      <div className="scene-footer">
        <span>
          <Bookmark size={14} /> Keep the possibilities.
        </span>
        <Link href="/register">
          Start exploring <ArrowUpRight size={15} />
        </Link>
      </div>
      <span className="scene-caption">Discovery, illustrated</span>
    </aside>
  );
}
