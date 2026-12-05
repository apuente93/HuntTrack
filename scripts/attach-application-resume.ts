import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { basename } from "node:path";
import { db } from "@/lib/db";
import { exportApplicationResume } from "@/lib/resume-export";

async function main() {
  const [applicationId, path] = process.argv.slice(2);
  if (!applicationId || !path) throw new Error("Provide an application ID and PDF path.");
  const stats = statSync(path);
  if (!stats.isFile() || stats.size > 10_000_000) throw new Error("Expected a PDF file up to 10 MB.");
  const pdf = readFileSync(path);
  if (pdf.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("The file is not a PDF.");
  const sha256 = createHash("sha256").update(pdf).digest("hex");

  const destination = await db.$transaction(async (tx) => {
    const packet = await tx.applicationResume.upsert({
      where: { applicationId },
      create: { applicationId, filename: basename(path), sha256, pdf },
      update: {}
    });
    if (packet.sha256 !== sha256) throw new Error("This application already has a different résumé attached.");
    return exportApplicationResume(packet);
  });
  console.log("Attached exact PDF for local review. Desktop copy:", destination);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not attach PDF.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
