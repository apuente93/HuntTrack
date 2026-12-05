import { expect, it } from "vitest";
import { parseSubmission } from "@/lib/submission";

it("does not accept a malformed screening answer or insecure destination", () => {
  const form = new FormData();
  form.set("confirmSent", "on");
  form.set("channel", "EMAIL");
  form.set("answers", "ambiguous");
  expect(parseSubmission(form).success).toBe(false);
  form.set("answers", "");
  form.set("destination", "http://example.com");
  expect(parseSubmission(form).success).toBe(false);
  form.set("destination", "https://example.com");
  expect(parseSubmission(form).success).toBe(true);
});
