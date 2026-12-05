import { afterEach, describe, expect, it, vi } from "vitest";
import { boardLeadInput } from "@/lib/board-leads";
import { matchEvidence } from "@/lib/evidence-match";
import { readPublicJobDetails } from "@/lib/manual-job-details";

afterEach(() => vi.unstubAllGlobals());

describe("manual job review", () => {
  const form = { listingUrl: "", description: "", title: "", company: "", location: "", eligibility: "UNKNOWN", postedAt: "", baseSalaryMax: "" };

  it("accepts a description or an employer link independently", () => {
    expect(boardLeadInput.safeParse(form).success).toBe(false);
    expect(boardLeadInput.parse({ ...form, description: "Senior Java Software Engineer" }).listingUrl).toBeNull();
    expect(boardLeadInput.parse({ ...form, listingUrl: "https://example.com/jobs/42?utm_source=mail#top" }).listingUrl)
      .toMatchObject({ source: "Employer link", listingUrl: "https://example.com/jobs/42" });
  });

  it("checks approved evidence without counting JavaScript as Java", () => {
    expect(matchEvidence("We use React and Java", ["Built React interfaces in JavaScript"])).toEqual([
      { skill: "Java", evidence: null }, { skill: "React", evidence: "Built React interfaces in JavaScript" }
    ]);
  });

  it("only retrieves job text from the supported public endpoint", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({
      title: "Staff Engineer", company_name: "Example", content: "&lt;p&gt;Build APIs&lt;/p&gt;"
    }));
    vi.stubGlobal("fetch", fetch);
    expect(await readPublicJobDetails("https://www.linkedin.com/jobs/view/123")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(await readPublicJobDetails("https://job-boards.greenhouse.io/example/jobs/42"))
      .toMatchObject({ title: "Staff Engineer", description: "Build APIs" });
    expect(fetch).toHaveBeenCalledWith("https://boards-api.greenhouse.io/v1/boards/example/jobs/42", expect.objectContaining({ redirect: "error" }));
  });
});
