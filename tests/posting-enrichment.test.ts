import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";

const listingUrl = "https://www.linkedin.com/jobs/view/1234";
const posting = {
  status: "verified",
  listingUrl,
  detailsUrl: "https://boards.greenhouse.io/example/jobs/1234",
  applyUrl: "https://boards.greenhouse.io/example/jobs/1234",
  description: "Build and maintain Java and React applications. Own product delivery, reliability, instrumentation, documentation, and incident response.",
  compensation: "Annual US base: $180,000 to $220,000",
  baseSalaryMax: 220000
};

it("rejects mismatched LinkedIn IDs, insecure URLs, and a ceiling without published compensation", async () => {
  const { parsePostingEnrichment } = await import("@/lib/posting-enrichment");
  expect(() => parsePostingEnrichment([{...posting, detailsUrl: "https://www.linkedin.com/jobs/view/5678"}])).toThrow();
  expect(() => parsePostingEnrichment([{...posting, detailsUrl: "http://example.com/job"}])).toThrow();
  expect(() => parsePostingEnrichment([{...posting, compensation: undefined}])).toThrow();
});

it("enriches existing alerts without inventing fields or replacing reviewed values", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hunttrack-enrichment-test-"));
  vi.stubEnv("DATABASE_URL", "file:" + join(directory, "alerts.db"));
  vi.resetModules();
  vi.stubGlobal("prisma", undefined);
  const { db } = await import("@/lib/db");
  try {
    execFileSync("./node_modules/.bin/tsx", ["prisma/migrate.ts"], { env: process.env });
    const { importLinkedInAlerts } = await import("@/lib/import-linkedin-alerts");
    const { listPendingEnrichment, savePostingEnrichment } = await import("@/lib/posting-enrichment");
    await importLinkedInAlerts([{url: listingUrl, company: "Example"}]);
    const where = { listingUrl };
    expect(await listPendingEnrichment()).toMatchObject([{listingUrl}]);
    await db.boardLead.update({where, data: {eligibility: "NEAR_BOULDER", baseSalaryMax: 230000}});
    expect(await savePostingEnrichment([{...posting, eligibility: "INELIGIBLE"}])).toEqual({verified: 1, blocked: 0, missing: 0});
    expect(await db.boardLead.findUniqueOrThrow({where})).toMatchObject({
      description: posting.description, postedAt: null, compensation: posting.compensation, eligibility: "NEAR_BOULDER",
      baseSalaryMax: 230000, applyUrl: posting.applyUrl, detailsCheckedAt: expect.any(Date)
    });
    expect(await listPendingEnrichment()).toEqual([]);
    await savePostingEnrichment([{...posting, postedAgoDays: 1}], new Date("2026-12-04T17:00:00Z"));
    expect(await db.boardLead.findUniqueOrThrow({where})).toMatchObject({
      postedAt: new Date("2026-12-03"), postedAtEstimated: true
    });
    await savePostingEnrichment([{...posting, postedAt: "2026-12-02"}]);
    expect(await db.boardLead.findUniqueOrThrow({where})).toMatchObject({
      postedAt: new Date("2026-12-02"), postedAtEstimated: false
    });
    await savePostingEnrichment([{status: "blocked", listingUrl}]);
    expect((await db.boardLead.findUniqueOrThrow({where})).description).toBe(posting.description);
    expect(await db.jobApplication.count()).toBe(0);
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await rm(directory, { recursive: true });
  }
});
