import { expect, it } from "vitest";
import { resolveScreeningQuestion } from "@/lib/screening-answers";

const confirmed = new Map([["us_sponsorship_now", "No"], ["us_sponsorship_future", "No"]]);

it("uses directly confirmed U.S. sponsorship answers", () => {
  expect(resolveScreeningQuestion("Do you currently require visa sponsorship in the U.S.?", confirmed)).toBe("No");
  expect(resolveScreeningQuestion("Will you need sponsorship in the future?", confirmed)).toBe("No");
  expect(resolveScreeningQuestion("Will you now or in the future require visa sponsorship?", confirmed)).toBe("No");
});

it("does not guess about legal authorization, another country, or sensitive disclosures", () => {
  expect(resolveScreeningQuestion("Are you legally authorized to work in the U.S.?", confirmed)).toBeNull();
  expect(resolveScreeningQuestion("Do you require sponsorship in Canada?", confirmed)).toBeNull();
  expect(resolveScreeningQuestion("What is your race or ethnicity?", confirmed)).toBeNull();
  expect(resolveScreeningQuestion("Will you now or in the future require visa sponsorship?", new Map([["us_sponsorship_now", "No"]]))).toBeNull();
});
