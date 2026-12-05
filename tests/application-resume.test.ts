import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("keeps exact-résumé approval separate from recording submission", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hunttrack-resume-test-"));
  vi.stubEnv("DATABASE_URL", "file:" + join(directory, "test.db"));
  const { db } = await import("@/lib/db");
  try {
    execFileSync("./node_modules/.bin/tsx", ["prisma/migrate.ts"], { env: process.env });
    const { id } = await db.jobApplication.create({ data: { company: "Example", roleTitle: "Staff Engineer" } });
    const where = { applicationId: id };
    await db.applicationResume.create({ data: { ...where, filename: "test.pdf", sha256: "exact", pdf: Buffer.from("%PDF-test") } });
    const { reviewApplicationResume } = await import("@/app/applications/[id]/resume-actions");
    const form = new FormData();
    form.set("review", "approve");
    await reviewApplicationResume(id, "stale", form);
    expect((await db.applicationResume.findUniqueOrThrow({ where })).approvedAt).toBeNull();
    await reviewApplicationResume(id, "exact", form);
    expect(await db.applicationResume.findUniqueOrThrow({ where })).toMatchObject({ approvedAt: expect.any(Date), submittedAt: null });
    expect((await db.jobApplication.findUniqueOrThrow({ where: { id } })).status).toBe("SAVED");
    form.set("review", "record");
    await reviewApplicationResume(id, "exact", form);
    expect((await db.applicationResume.findUniqueOrThrow({ where })).submittedAt).toBeNull();
    form.set("confirmSent", "on");
    form.set("channel", "EMPLOYER_PORTAL");
    form.set("answers", "Will you need sponsorship? => No");
    form.set("reference", "receipt-123");
    await reviewApplicationResume(id, "exact", form);
    expect((await db.applicationResume.findUniqueOrThrow({ where })).submittedAt).toBeInstanceOf(Date);
    await reviewApplicationResume(id, "exact", form);
    expect(await db.applicationSubmission.findUniqueOrThrow({ where })).toMatchObject({
      channel: "EMPLOYER_PORTAL", resumeSha256: "exact", reference: "receipt-123", questionState: "RECORDED",
      answers: [{ question: "Will you need sponsorship?", answer: "No" }]
    });
    expect((await db.jobApplication.findUniqueOrThrow({ where: { id } })).status).toBe("APPLIED");
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true });
  }
});
