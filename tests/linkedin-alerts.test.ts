import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { parseLinkedInAlerts } from "@/lib/linkedin-alerts";

it("extracts direct job links from alert text and ignores navigation and lookalikes", () => {
  const text = [
    "https://www.linkedin.com/comm/jobs/view/123456/?trackingId=test",
    "https://www.linkedin.com/jobs/view/staff-engineer-123456?trk=test",
    "https://www.linkedin.com/jobs/search/?keywords=staff",
    "https://www.linkedin.com/help/linkedin/answer/1",
    "https://linkedin.com.example.net/jobs/view/987654"
  ].join("\n");
  expect(parseLinkedInAlerts(text)).toEqual([
    { listingUrl: "https://www.linkedin.com/jobs/view/123456", title: "", company: "", location: "" }
  ]);
});

it("imports repeatedly without overwriting reviewed fields or inventing dates", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hunttrack-alert-test-"));
  vi.stubEnv("DATABASE_URL", "file:" + join(directory, "alerts.db"));
  const { db } = await import("@/lib/db");
  try {
    execFileSync("./node_modules/.bin/tsx", ["prisma/migrate.ts"], { env: process.env });
    const { importLinkedInAlerts } = await import("@/lib/import-linkedin-alerts");
    const item = { url: "https://www.linkedin.com/comm/jobs/view/123456", title: "Staff Engineer" };
    expect(await importLinkedInAlerts([item])).toEqual({ found: 1, added: 1 });
    const first = await db.boardLead.findFirstOrThrow();
    expect(first).toMatchObject({ title: "Staff Engineer", postedAt: null, eligibility: "UNKNOWN" });
    await db.boardLead.update({
      where: { id: first.id }, data: { description: "Description verified by the candidate", eligibility: "COLORADO_REMOTE" }
    });
    expect(await importLinkedInAlerts([item])).toEqual({ found: 1, added: 0 });
    expect(await db.boardLead.findFirstOrThrow()).toMatchObject({
      description: "Description verified by the candidate", eligibility: "COLORADO_REMOTE"
    });
    expect(await db.jobApplication.count()).toBe(0);
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true });
  }
});
