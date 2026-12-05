import { describe, expect, it } from "vitest";
import { isSeniorEngineeringTitle, locationReviewRank } from "@/lib/discovery-shortlist";

describe("senior engineering title shortlist", () => {
  it.each(["Staff Backend Engineer", "Senior Software Engineer", "Technical Lead", "Software Architect"])(
    "includes %s", (title) => expect(isSeniorEngineeringTitle(title)).toBe(true)
  );
  it.each(["Senior Engineering Manager", "Platform Engineer", "Senior Software Engineer (Contract)", "Senior Software Sales Engineer"])(
    "excludes %s", (title) => expect(isSeniorEngineeringTitle(title)).toBe(false)
  );
  it("prioritizes nearby cities and remote labels without treating them as eligibility", () => {
    expect(["New York", "Remote (US)", "Denver, CO"].map(locationReviewRank)).toEqual([0, 1, 2]);
  });
});
