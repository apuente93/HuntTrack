import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const db = new PrismaClient();
const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const inputSchema = z.record(z.array(z.object({
  category: z.string().trim().min(1).max(80),
  wording: z.string().trim().min(5).max(2000)
})).min(1));

async function main() {
  const paths = process.argv.slice(2);
  if (paths.length === 0 || process.stdin.isTTY) {
    throw new Error("Pass PDF paths and pipe a JSON evidence manifest keyed by filename.");
  }
  const manifest = inputSchema.parse(JSON.parse(readFileSync(0, "utf8")));
  const sources = paths.map((path) => {
    if (extname(path).toLowerCase() !== ".pdf" || !statSync(path).isFile() || statSync(path).size > 10_000_000) {
      throw new Error("Expected a PDF file no larger than 10 MB.");
    }
    const filename = basename(path);
    const entries = Object.hasOwn(manifest, filename) ? manifest[filename] : undefined;
    if (!entries) throw new Error("The evidence manifest is missing a supplied PDF.");
    const pages = z.array(z.string()).parse(JSON.parse(execFileSync(
      "/usr/bin/swift", ["scripts/read-resume.swift", path],
      { encoding: "utf8", timeout: 45_000, maxBuffer: 1_000_000 }
    )));
    const document = normalize(pages.join(" "));
    const facts = entries.map(({ category, wording }) => {
      const originalWording = normalize(wording);
      if (!document.includes(originalWording)) {
        throw new Error("An evidence quote in " + category + " could not be verified against its PDF.");
      }
      return { category, originalWording };
    });
    return { filename, id: createHash("sha256").update(readFileSync(path)).digest("hex"), facts };
  });

  await db.$transaction(async (tx) => {
    for (const { id, filename, facts } of sources) {
      await tx.resumeSource.upsert({ where: { id }, create: { id, filename }, update: {} });
      for (const fact of facts) {
        const key = { ...fact, sourceId: id };
        await tx.candidateFact.upsert({
          where: { sourceId_category_originalWording: key }, create: key, update: {}
        });
      }
    }
  });
  console.log("Verified and imported evidence from " + sources.length + " résumé files.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Résumé import failed.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
