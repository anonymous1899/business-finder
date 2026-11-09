import { load } from "cheerio";
import {
  type Business,
  normalizedName,
  normalizeEmail,
  scoreBusiness,
} from "./domain";
import { safeFetch } from "./security/fetch";
const social = [
  "facebook.com",
  "instagram.com",
  "linkedin.com",
  "yelp.com",
  "tripadvisor.com",
  "x.com",
];
export async function verifyBusiness(
  b: Business,
  audit = false,
): Promise<Business> {
  const result = {
    ...b,
    evidence: [...b.evidence],
    lastVerifiedAt: new Date().toISOString(),
  };
  if (!b.website) {
    result.websiteStatus = "uncertain";
    result.websiteConfidence = 0;
    result.evidence = [
      "No provider URL. Independent search is not configured; absence is unproven.",
    ];
  } else if (
    social.some(
      (h) =>
        new URL(b.website!).hostname === h ||
        new URL(b.website!).hostname.endsWith("." + h),
    )
  ) {
    result.websiteStatus = "uncertain";
    result.evidence = ["Provider URL points to a social network or directory."];
  } else
    try {
      const page = await safeFetch(b.website);
      if (page.status >= 400) {
        result.websiteStatus = "unavailable";
        result.evidence = ["Website returned HTTP " + page.status];
      } else {
        const $ = load(page.html);
        $("script,style,noscript").remove();
        const text = normalizedName($("body").text());
        const name = normalizedName(b.name);
        const phone = b.phone?.replace(/\D/g, "");
        const nameMatch = name.length >= 4 && text.includes(name);
        const location = !!b.city && text.includes(normalizedName(b.city));
        const phoneMatch =
          !!phone &&
          phone.length >= 7 &&
          $("body").text().replace(/\D/g, "").includes(phone);
        result.websiteStatus =
          nameMatch && (location || phoneMatch) ? "found" : "uncertain";
        result.websiteConfidence =
          result.websiteStatus === "found" ? 0.85 : 0.3;
        result.evidence = [
          nameMatch ? "Business name matched." : "Business name not confirmed.",
          location ? "City matched." : "City not confirmed.",
          phoneMatch ? "Phone matched." : "Phone not confirmed.",
        ];
        if (result.websiteStatus === "found") {
          result.website = page.url;
          if (!result.phone) {
            const phoneLink = $('a[href^="tel:"]')
              .first()
              .attr("href")
              ?.slice(4)
              .trim();
            if (phoneLink && /^\+?[\d\s().-]{7,30}$/.test(phoneLink))
              result.phone = phoneLink;
          }
          result.description ||=
            $('meta[name="description"]')
              .attr("content")
              ?.trim()
              .slice(0, 600) || null;
          // Only use published mail links on a website matched to this business.
          const readEmail = (html: string) => {
            const doc = load(html);
            return (
              doc('a[href^="mailto:"]')
                .toArray()
                .map((a) => normalizeEmail(doc(a).attr("href") || ""))
                .find(Boolean) || null
            );
          };
          if (!result.email) {
            result.email = readEmail(page.html);
            result.emailSource = result.email ? page.url : null;
            if (!result.email) {
              const contact = $("a[href]")
                .toArray()
                .map((a) => ({ href: $(a).attr("href")!, text: $(a).text() }))
                .find(
                  (a) =>
                    /contact/i.test(a.text + " " + a.href) &&
                    (() => {
                      try {
                        return (
                          new URL(a.href, page.url).origin ===
                          new URL(page.url).origin
                        );
                      } catch {
                        return false;
                      }
                    })(),
                );
              if (contact)
                try {
                  const contactPage = await safeFetch(
                    new URL(contact.href, page.url).toString(),
                  );
                  if (
                    contactPage.status < 400 &&
                    new URL(contactPage.url).origin === new URL(page.url).origin
                  ) {
                    result.email = readEmail(contactPage.html);
                    result.emailSource = result.email ? contactPage.url : null;
                  }
                } catch {
                  /* Contact page failure does not invalidate the website match. */
                }
            }
          }
          if (audit)
            result.audit = {
              checkedAt: new Date().toISOString(),
              title: !!$("title").text().trim(),
              description: !!$('meta[name="description"]')
                .attr("content")
                ?.trim(),
              viewport: !!$('meta[name="viewport"]')
                .attr("content")
                ?.includes("width=device-width"),
              https: page.url.startsWith("https:"),
              mobilePerformance: null,
            };
        }
      }
    } catch {
      result.websiteStatus = "unavailable";
      result.evidence = [
        "Website could not be safely retrieved. This does not prove it is absent.",
      ];
    }
  result.score = scoreBusiness(result);
  result.opportunityScore = result.score.value;
  return result;
}
