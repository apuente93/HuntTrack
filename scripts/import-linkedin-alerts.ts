import { z } from "zod";
import { db } from "@/lib/db";
import { importLinkedInAlerts } from "@/lib/import-linkedin-alerts";
import { maxAlertText } from "@/lib/linkedin-alerts";

async function main() {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += Buffer.byteLength(chunk);
    if (bytes > maxAlertText) throw new Error("Alert batch is too large.");
    chunks.push(Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  const input: unknown = text.startsWith("[") ? JSON.parse(text) : text;
  console.log(JSON.stringify(await importLinkedInAlerts(input)));
}

main().catch((error: unknown) => {
  console.error(error instanceof z.ZodError || error instanceof SyntaxError
    ? "The alert batch is invalid."
    : "Could not import the alert batch.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
