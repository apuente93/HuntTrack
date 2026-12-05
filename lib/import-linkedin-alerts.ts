import { randomUUID } from "node:crypto";
import { db } from "./db";
import { parseLinkedInAlerts } from "./linkedin-alerts";

export async function importLinkedInAlerts(input: unknown) {
  const leads = parseLinkedInAlerts(input);
  const counts = await db.$transaction(leads.map((lead) => db.$executeRaw`
    INSERT INTO "BoardLead" ("id", "source", "listingUrl", "title", "company", "location", "eligibility", "description")
    VALUES (${randomUUID()}, 'LinkedIn alert', ${lead.listingUrl}, ${lead.title}, ${lead.company}, ${lead.location}, 'UNKNOWN', '')
    ON CONFLICT ("listingUrl") DO NOTHING
  `));
  return { found: leads.length, added: counts.reduce((sum, count) => sum + count, 0) };
}
