import { notFound } from "next/navigation";
import { MarketingShell, Features, Pricing, FAQ } from "@/components/marketing";
import { AuthForm } from "@/components/auth-form";
const titles: Record<string, string> = {
  features: "Your research, working together.",
  pricing: "Start small. Build a better pipeline.",
  "how-it-works": "From a new market to your next opportunity.",
  faq: "Frequently asked questions",
  contact: "Let’s talk.",
  terms: "Terms of Service",
  privacy: "Privacy Policy",
};
export default async function Page({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (["login", "register", "forgot-password"].includes(page))
    return <AuthForm mode={page} />;
  if (!titles[page]) notFound();
  return (
    <MarketingShell>
      <section className="section">
        <div className="section-head">
          <span className="eyebrow">Business Finder</span>
          <h1 style={{ fontSize: 44 }}>{titles[page]}</h1>
        </div>
        {page === "features" ? (
          <Features />
        ) : page === "pricing" ? (
          <Pricing />
        ) : page === "faq" ? (
          <FAQ />
        ) : page === "how-it-works" ? (
          <>
            <Features />
            <p>
              Sign up, verify your email, then search a supported city and
              category. Results preserve their source. Request verification,
              inspect the evidence, and save businesses to your workspace. Use
              lead notes and statuses to track your next action.
            </p>
          </>
        ) : page === "contact" ? (
          <p>
            {process.env.NEXT_PUBLIC_CONTACT_EMAIL ? (
              <a
                className="text-link"
                href={"mailto:" + process.env.NEXT_PUBLIC_CONTACT_EMAIL}
              >
                Email the Business Finder team
              </a>
            ) : (
              "The contact channel has not been configured yet. Contact the platform owner directly during early access."
            )}
          </p>
        ) : (
          <div className="legal">
            <div className="notice">
              Draft template for legal review. These terms are not legally
              approved. The operator must complete its legal entity,
              jurisdiction, retention policy, and contact details before public
              launch.
            </div>
            {page === "privacy" ? (
              <>
                <h2>Information processed</h2>
                <p>
                  The service processes account identifiers, workspace
                  membership, search activity, saved business records, notes,
                  and usage counts to provide its features.
                </p>
                <h2>Service providers</h2>
                <p>
                  Firebase provides authentication and database services.
                  Hosting and configured data providers process requests as
                  needed. Website verification contacts public business
                  websites.
                </p>
                <h2>Retention and your choices</h2>
                <p>
                  You can remove saved leads. Account deletion requests
                  currently require the platform operator. The operator must
                  publish its final retention schedule and data request contact
                  before launch.
                </p>
              </>
            ) : (
              <>
                <h2>Acceptable use</h2>
                <p>
                  Use the service for permitted business research. Do not abuse
                  providers, circumvent quotas, share unauthorized personal
                  information, or use the platform for unsolicited bulk
                  messaging.
                </p>
                <h2>Data limitations</h2>
                <p>
                  Business information may be incomplete or outdated.
                  Verification and opportunity scores represent available
                  evidence, not guarantees about a business.
                </p>
                <h2>Access and payments</h2>
                <p>
                  Payments are deferred. Published Pro and Agency prices are
                  proposals. Usage limits apply to each workspace. Third-party
                  attribution and license conditions remain applicable to
                  exports.
                </p>
              </>
            )}
          </div>
        )}
      </section>
    </MarketingShell>
  );
}
