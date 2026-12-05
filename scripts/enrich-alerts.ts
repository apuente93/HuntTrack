import { db } from "@/lib/db";
import { listPendingEnrichment, savePostingEnrichment } from "@/lib/posting-enrichment";
import { ZodError } from "zod";

async function main() {
  if (process.argv.includes("--pending")) {
    console.log(JSON.stringify(await listPendingEnrichment()));
    return;
  }
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    const buffer = Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > 330_000) throw new Error("Posting batch is too large.");
    chunks.push(buffer);
  }
  const input: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  console.log(JSON.stringify(await savePostingEnrichment(input)));
}

main().catch((error: unknown) => {
  console.error(error instanceof ZodError ? error.issues.map(issue => issue.path.join(".") + ": " + issue.message).join("\n")
    : error instanceof SyntaxError ? "Expected a valid JSON array." : "Could not run posting enrichment.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
