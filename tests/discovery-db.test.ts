import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("imports, updates, and retires postings without changing the application tracker", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hunttrack-test-"));
  const url = "file:" + join(directory, "discovery.db");
  vi.stubEnv("DATABASE_URL", url);
  const { db } = await import("@/lib/db");
  try {
    execFileSync("./node_modules/.bin/tsx", ["prisma/migrate.ts"], { env: process.env });
    await db.jobApplication.create({ data: { company: "Example", roleTitle: "Existing application" } });
    const { addBoard, refreshBoard } = await import("@/app/discovery/employers/actions");
    const form = new FormData();
    form.set("company", "Example");
    form.set("provider", "greenhouse");
    form.set("boardKey", "example");
    await addBoard(form);
    await addBoard(form);
    const [board] = await db.companyBoard.findMany();
    expect(await db.companyBoard.count()).toBe(1);

    const posting = { id: 42, title: "Staff Engineer", absolute_url: "https://example.com/jobs/42", content: "Description" };
    vi.stubGlobal("fetch", vi.fn()
      .mockImplementationOnce(async () => Response.json({ jobs: [posting] }))
      .mockImplementationOnce(async () => Response.json({ jobs: [{ ...posting, title: "Lead Engineer" }] }))
      .mockImplementationOnce(async () => new Response("", { status: 503 }))
      .mockImplementationOnce(async () => Response.json({ jobs: [] })));

    await refreshBoard(board.id);
    const initial = await db.jobPosting.findFirstOrThrow();
    await refreshBoard(board.id);
    expect(await db.jobPosting.findMany()).toMatchObject([{ id: initial.id, title: "Lead Engineer", available: true }]);
    await refreshBoard(board.id);
    expect(await db.jobPosting.findFirstOrThrow()).toMatchObject({ available: true });
    expect(await db.companyBoard.findFirstOrThrow()).toMatchObject({ lastError: "Board returned HTTP 503" });
    await refreshBoard(board.id);
    expect(await db.jobPosting.findFirstOrThrow()).toMatchObject({ available: false });
    expect(await db.jobApplication.count()).toBe(1);
  } finally {
    await db.$disconnect();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true });
  }
});
