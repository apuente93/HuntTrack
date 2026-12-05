import { expect, it } from "vitest";
import { assessForPreparation } from "@/lib/application-preparation";

const now = new Date("2026-12-03T17:00:00Z");
const lead = {
  listingUrl: "https://www.linkedin.com/jobs/view/123",
  company: "Company",
  title: "Senior Software Engineer",
  description: "Build services in Java and React.",
  postedAt: new Date("2026-12-02"),
  eligibility: "NEAR_BOULDER",
  baseSalaryMax: 200000
};
const evidence = ["Built React web features", "Built Java services"];

it("holds leads without a description, posting date, or verified location", () => {
  expect(assessForPreparation({ ...lead, description: "" }, evidence, now)).toBe("Job description needed");
  expect(assessForPreparation({ ...lead, postedAt: null }, evidence, now)).toBe("Verify the posting date");
  expect(assessForPreparation({ ...lead, eligibility: "UNKNOWN" }, evidence, now)).toBe("Verify Colorado eligibility");
});

it("requires approved overlap and holds an unverified signal", () => {
  expect(assessForPreparation(lead, evidence, now)).toBeNull();
  expect(assessForPreparation(lead, ["Built Java services"], now)).toBe("Not enough approved evidence");
  expect(assessForPreparation({ ...lead, description: lead.description + " Kubernetes required." }, evidence, now)).toBe("Unverified qualification");
});

it("accepts prefiltered alerts even without local fit signals, but still needs posting data", () => {
  const alert = {
    ...lead, source: "LinkedIn alert", title: "Forward Deployed Engineer", eligibility: "INELIGIBLE",
    postedAt: null, baseSalaryMax: 90000, description: "Lead a Kubernetes team."
  };
  expect(assessForPreparation(alert, [], now)).toBeNull();
  expect(assessForPreparation({ ...alert, description: "" }, [], now)).toBe("Job description needed");
  expect(assessForPreparation({ ...alert, title: "" }, [], now)).toBe("Company, title, or application link needed");
});
