import { expect, it } from "vitest";
import { assistedApplicationLink } from "@/lib/assisted-application";

const approved = {
  id: "sample-123",
  workspace: "/Users/example/Job Search",
  destination: "https://example.com/job?id=123",
  status: "SAVED",
  dateApplied: null,
  approvedAt: new Date(),
  submittedAt: null,
  hasReceipt: false
};

it("opens a prefilled Codex composer with the right workspace and posting", () => {
  const url = new URL(assistedApplicationLink(approved)!);
  expect(url.protocol + "//" + url.host + url.pathname).toBe("codex://threads/new");
  expect(url.searchParams.get("path")).toBe(approved.workspace);
  expect(url.searchParams.get("browserUrl")).toBe(approved.destination);
  expect(url.searchParams.get("prompt")).toContain(approved.id);
  expect(url.searchParams.get("prompt")).toContain("ask me in this chat");
});

it("does not launch for an unsafe destination, unapproved resume, or prior submission", () => {
  expect(assistedApplicationLink({ ...approved, destination: "javascript:alert(1)" })).toBeNull();
  expect(assistedApplicationLink({ ...approved, destination: "https://a:b@example.com" })).toBeNull();
  expect(assistedApplicationLink({ ...approved, approvedAt: null })).toBeNull();
  expect(assistedApplicationLink({ ...approved, dateApplied: new Date() })).toBeNull();
  expect(assistedApplicationLink({ ...approved, submittedAt: new Date() })).toBeNull();
  expect(assistedApplicationLink({ ...approved, hasReceipt: true })).toBeNull();
});
