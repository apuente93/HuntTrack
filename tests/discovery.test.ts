import { describe, expect, it } from "vitest";
import { boardInput, normalizePostings } from "@/lib/discovery";

describe("public board intake", () => {
  it("rejects board identifiers that could alter the fetch URL", () => {
    expect(boardInput.safeParse({ company: "Example", provider: "ashby", boardKey: "../example" }).success).toBe(false);
  });

  it("uses the Greenhouse posting ID and leaves publication date unknown", () => {
    const [job] = normalizePostings("greenhouse", { jobs: [{
      id: 42, title: "Staff Engineer", absolute_url: "https://example.com/jobs/42",
      content: "Description", location: { name: "Boulder" }, updated_at: "2026-12-01T00:00:00Z"
    }] });
    expect(job).toMatchObject({ externalId: "42", location: "Boulder", publishedAt: null });
  });

  it("excludes unlisted Ashby postings and retains published dates", () => {
    const posting = {
      title: "Staff Engineer", applyUrl: "https://example.com/one/application",
      jobUrl: "https://example.com/one", descriptionPlain: "Description", publishedAt: "2026-12-01T00:00:00Z"
    };
    const rows = normalizePostings("ashby", { jobs: [posting, { ...posting, isListed: false }] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ externalId: "/one", publishedAt: new Date(posting.publishedAt) });
  });

  it("normalizes a Lever posting and rejects a non-HTTPS apply link", () => {
    const posting = { id: "42", text: "Lead Engineer", applyUrl: "https://example.com/apply", descriptionPlain: "Description" };
    expect(normalizePostings("lever", [posting])[0]).toMatchObject({ externalId: "42", title: "Lead Engineer" });
    expect(() => normalizePostings("lever", [{ ...posting, applyUrl: "javascript:alert(1)" }])).toThrow();
  });
});
