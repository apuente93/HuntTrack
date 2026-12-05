import { z } from "zod";
import { db } from "@/lib/db";
import { resolveScreeningQuestion } from "@/lib/screening-answers";

async function main() {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    const buffer = Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > 32000) throw new Error("Question batch too large.");
    chunks.push(buffer);
  }
  const input = z.object({
    country: z.literal("US"),
    questions: z.array(z.string().trim().min(1).max(1000)).max(50)
  }).parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  const confirmed = await db.approvedAnswer.findMany({
    where: { key: { in: ["us_sponsorship_now", "us_sponsorship_future"] } },
    select: { key: true, answer: true }
  });
  const answers = new Map(confirmed.map(row => [row.key, row.answer]));
  const results = input.questions.map(question => ({ question, answer: resolveScreeningQuestion(question, answers) }));
  console.log(JSON.stringify({ results, requiresReview: results.some(result => result.answer === null) }));
}

main().catch(() => {
  console.error("Could not resolve questions. Provide a JSON object with country US and a questions array.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
