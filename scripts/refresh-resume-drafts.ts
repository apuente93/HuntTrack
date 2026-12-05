import { db } from "@/lib/db";
import { generateTailoredResume } from "@/lib/tailored-resume";

async function main() {
  const ids = process.argv.slice(2);
  const drafts = await db.jobApplication.findMany({
    where: {
      status: "SAVED", dateApplied: null, submission: null,
      resumePacket: { is: { submittedAt: null } },
      ...(ids.length ? { id: { in: ids } } : {})
    },
    select: { id: true, company: true },
    orderBy: { company: "asc" }
  });
  for (const { id, company } of drafts) {
    try {
      const result = await generateTailoredResume(id, { refreshUnsubmitted: true });
      console.log(JSON.stringify({ id, company, result }));
      if (!result.includes("ready for review")) process.exitCode = 1;
    } catch (error) {
      console.error(JSON.stringify({ id, company, result: error instanceof Error ? error.message : "Could not refresh draft." }));
      process.exitCode = 1;
    }
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
