import { it, expect, vi } from "vitest";
vi.mock("../src/lib/security/fetch", () => ({ safeFetch: vi.fn() }));
import { safeFetch } from "../src/lib/security/fetch";
import { verifyBusiness } from "../src/lib/verification";
import type { Business } from "../src/lib/domain";
const b = {
  name: "Cedar Dental",
  city: "Austin",
  phone: null,
  website: null,
  evidence: [],
} as unknown as Business;
it("missing provider website remains uncertain", async () => {
  const result = await verifyBusiness(b);
  expect(result.websiteStatus).toBe("uncertain");
  expect(result.opportunityScore).toBeNull();
});
it("matches name and location", async () => {
  vi.mocked(safeFetch).mockResolvedValue({
    url: "https://cedar.example/",
    status: 200,
    html: "<html><title>Cedar</title><body>Cedar Dental in Austin</body></html>",
  });
  const result = await verifyBusiness(
    { ...b, website: "https://cedar.example/" },
    true,
  );
  expect(result.websiteStatus).toBe("found");
  expect(result.audit?.description).toBe(false);
});
it("unrelated pages stay uncertain", async () => {
  vi.mocked(safeFetch).mockResolvedValue({
    url: "https://other.example/",
    status: 200,
    html: "<body>Unrelated business in Boston</body>",
  });
  expect(
    (await verifyBusiness({ ...b, website: "https://other.example/" }))
      .websiteStatus,
  ).toBe("uncertain");
});
it("network failures do not mean no website", async () => {
  vi.mocked(safeFetch).mockRejectedValue(new Error("timeout"));
  expect(
    (await verifyBusiness({ ...b, website: "https://cedar.example/" }))
      .websiteStatus,
  ).toBe("unavailable");
});

it("extracts a published email only from a matched business website", async () => {
  vi.mocked(safeFetch).mockResolvedValue({
    url: "https://cedar.example/",
    status: 200,
    html: '<body>Cedar Dental Austin<a href="mailto:hello@cedar.example?subject=Hi">Email</a></body>',
  });
  const result = await verifyBusiness({
    ...b,
    website: "https://cedar.example/",
  });
  expect(result.email).toBe("hello@cedar.example");
  expect(result.emailSource).toBe("https://cedar.example/");
});
it("does not attach an unrelated website email to a business", async () => {
  vi.mocked(safeFetch).mockResolvedValue({
    url: "https://other.example/",
    status: 200,
    html: '<body>Different company<a href="mailto:wrong@other.example">Email</a></body>',
  });
  expect(
    (await verifyBusiness({ ...b, website: "https://other.example/" })).email,
  ).toBeUndefined();
});
it("checks a same-origin contact page without losing the website match on failure", async () => {
  vi.mocked(safeFetch)
    .mockResolvedValueOnce({
      url: "https://cedar.example/",
      status: 200,
      html: '<body>Cedar Dental Austin<a href="/contact">Contact</a></body>',
    })
    .mockRejectedValueOnce(new Error("timeout"));
  const result = await verifyBusiness({
    ...b,
    website: "https://cedar.example/",
  });
  expect(result.websiteStatus).toBe("found");
  expect(result.email).toBeNull();
});
it("records the contact page as the source of a published email", async () => {
  vi.mocked(safeFetch)
    .mockResolvedValueOnce({
      url: "https://cedar.example/",
      status: 200,
      html: '<body>Cedar Dental Austin<a href="/contact">Contact</a></body>',
    })
    .mockResolvedValueOnce({
      url: "https://cedar.example/contact",
      status: 200,
      html: '<a href="mailto:office@cedar.example">Email us</a>',
    });
  const result = await verifyBusiness({
    ...b,
    website: "https://cedar.example/",
  });
  expect(result.email).toBe("office@cedar.example");
  expect(result.emailSource).toBe("https://cedar.example/contact");
});
