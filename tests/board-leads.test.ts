import { describe, expect, it } from "vitest";
import { boardSearchLinks, normalizeBoardListing, screenBoardLead } from "@/lib/board-leads";

describe("LinkedIn and Indeed lead intake", () => {
  it("deduplicates tracking variants and rejects lookalike domains", () => {
    expect(normalizeBoardListing("https://www.linkedin.com/jobs/view/staff-engineer-123456?trk=alerts"))
      .toEqual({ source: "LinkedIn", listingUrl: "https://www.linkedin.com/jobs/view/123456" });
    expect(normalizeBoardListing("https://www.indeed.com/jobs?q=dev&vjk=ABCDEF1234567890"))
      .toEqual({ source: "Indeed", listingUrl: "https://www.indeed.com/viewjob?jk=abcdef1234567890" });
    expect(normalizeBoardListing("https://linkedin.com.example.net/jobs/view/123456")).toBeNull();
  });

  const now = new Date("2026-12-04T02:00:00Z");
  const lead = { title: "Staff Software Engineer", eligibility: "COLORADO_REMOTE", postedAt: new Date("2026-11-26"), baseSalaryMax: 200000 };

  it("counts calendar dates in Mountain time", () => {
    expect(screenBoardLead(lead, now)).toBe("Review qualifications");
    expect(screenBoardLead({ ...lead, postedAt: new Date("2026-11-25") }, now)).toBe("Outside the past 7 days");
  });

  it("checks incomplete and ineligible listings before qualification", () => {
    expect(screenBoardLead({ ...lead, postedAt: null }, now)).toBe("Verify the posting date");
    expect(screenBoardLead({ ...lead, eligibility: "UNKNOWN" }, now)).toBe("Verify Colorado eligibility");
    expect(screenBoardLead({ ...lead, baseSalaryMax: 179999 }, now)).toBe("Base pay below $180,000");
    expect(screenBoardLead({ ...lead, eligibility: "INELIGIBLE" }, now)).toBe("Outside your location criteria");
  });
});

describe("LinkedIn and Indeed search links", () => {
  it("carries the role, local radius, and recency to both native boards", () => {
    const [linkedin, indeed] = boardSearchLinks({ keywords: "Staff Java Engineer", location: "Boulder, CO", remote: false, days: 1 }).map((board) => new URL(board.href));
    expect(linkedin.searchParams.get("keywords")).toBe("Staff Java Engineer");
    expect(linkedin.searchParams.get("distance")).toBe("50");
    expect(linkedin.searchParams.get("f_TPR")).toBe("r86400");
    expect(indeed.searchParams.get("q")).toBe("Staff Java Engineer");
    expect(indeed.searchParams.get("l")).toBe("Boulder, CO");
    expect(indeed.searchParams.get("radius")).toBe("50");
    expect(indeed.searchParams.get("fromage")).toBe("1");
  });

  it("searches nationwide for remote roles without applying the local radius", () => {
    const [linkedin, indeed] = boardSearchLinks({ keywords: "Senior Software Engineer", location: "Boulder, CO", remote: true, days: 7 }).map((board) => new URL(board.href));
    expect(linkedin.searchParams.get("location")).toBe("United States");
    expect(linkedin.searchParams.get("f_WT")).toBe("2");
    expect(linkedin.searchParams.has("distance")).toBe(false);
    expect(indeed.searchParams.get("l")).toBe("Remote");
    expect(indeed.searchParams.has("radius")).toBe(false);
  });
});
