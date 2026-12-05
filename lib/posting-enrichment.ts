import { z } from "zod";
import { calendarDay, normalizeBoardListing, normalizeManualListing } from "./board-leads";
import { db } from "./db";

const boardUrl = z.string().trim().max(2000).transform((value, ctx) => {
  const parsed = normalizeBoardListing(value);
  if (parsed?.source === "LinkedIn") return parsed.listingUrl;
  ctx.addIssue({ code: "custom", message: "Expected an existing LinkedIn job URL." });
  return z.NEVER;
});
const detailsUrl = z.string().trim().max(2000).transform((value, ctx) => {
  const parsed = normalizeManualListing(value);
  if (parsed) return parsed.listingUrl;
  ctx.addIssue({ code: "custom", message: "Expected a direct HTTPS posting URL." });
  return z.NEVER;
});

const enrichmentSchema = z.array(z.discriminatedUnion("status", [
  z.object({ status: z.literal("blocked"), listingUrl: boardUrl }),
  z.object({
    status: z.literal("verified"),
    listingUrl: boardUrl,
    detailsUrl,
    applyUrl: detailsUrl.refine(value => !normalizeBoardListing(value), "Expected an employer URL.").optional(),
    description: z.string().trim().min(100).max(30_000),
    company: z.string().trim().min(1).max(120).optional(),
    title: z.string().trim().min(1).max(180).optional(),
    location: z.string().trim().min(1).max(160).optional(),
    postedAt: z.string().date().optional(),
    postedAgoDays: z.number().int().min(0).max(30).optional(),
    compensation: z.string().trim().min(1).max(500).optional(),
    baseSalaryMax: z.number().int().positive().max(10_000_000).optional(),
    eligibility: z.enum(["NEAR_BOULDER", "COLORADO_REMOTE", "INELIGIBLE"]).optional()
  })
])).max(10).superRefine((items, ctx) => {
  const found = new Set<string>();
  for (const [index, item] of items.entries()) {
    const error = (message: string) => ctx.addIssue({ code: "custom", path: [index], message });
    if (found.has(item.listingUrl)) error("Duplicate job URL in batch.");
    found.add(item.listingUrl);
    if (item.status !== "verified") continue;
    if (normalizeBoardListing(item.detailsUrl) && item.detailsUrl !== item.listingUrl) error("The verified board URL must identify the same listing.");
    if (item.baseSalaryMax && !item.compensation) error("A salary ceiling requires the published compensation text.");
    if (item.postedAt && item.postedAgoDays !== undefined) error("Use an exact date or a relative age, not both.");
    if (item.postedAt && new Date(item.postedAt).getTime() > Date.now() + 86_400_000) error("Posting date is in the future.");
  }
});

export function parsePostingEnrichment(input: unknown) {
  return enrichmentSchema.parse(input);
}

export async function listPendingEnrichment(now = new Date()) {
  const cutoff = new Date(now.getTime() - 8 * 86_400_000);
  const retryAfter = new Date(now.getTime() - 18 * 3_600_000);
  return db.boardLead.findMany({
    where: {
      source: "LinkedIn alert", importedAt: { gte: cutoff },
      AND: [
        { OR: [{ description: "" }, { postedAt: null }, { eligibility: "UNKNOWN" }] },
        { OR: [{ detailsCheckedAt: null }, { detailsCheckedAt: { lt: retryAfter } }] }
      ]
    },
    orderBy: [{ detailsCheckedAt: "asc" }, { importedAt: "desc" }, { id: "asc" }],
    take: 10,
    select: { listingUrl: true, applyUrl: true, company: true, title: true, location: true, postedAt: true, eligibility: true }
  });
}

export async function savePostingEnrichment(input: unknown, now = new Date()) {
  const records = parsePostingEnrichment(input);
  return db.$transaction(async tx => {
    const summary = { verified: 0, blocked: 0, missing: 0 };
    for (const record of records) {
      const where = { listingUrl: record.listingUrl };
      const lead = await tx.boardLead.findUnique({ where });
      if (lead?.source !== "LinkedIn alert") { summary.missing++; continue; }
      if (record.status === "blocked") {
        await tx.boardLead.update({ where, data: { detailsCheckedAt: now } });
        summary.blocked++;
        continue;
      }
      const exactDate = record.postedAt && (!lead.postedAt || lead.postedAtEstimated) ? new Date(record.postedAt) : undefined;
      const estimate = !lead.postedAt && record.postedAgoDays !== undefined
        ? new Date(calendarDay(now) - record.postedAgoDays * 86_400_000) : undefined;
      await tx.boardLead.update({
        where,
        data: {
          detailsCheckedAt: now,
          detailsUrl: lead.detailsUrl ?? record.detailsUrl,
          description: lead.description || record.description,
          title: lead.title || record.title,
          company: lead.company || record.company,
          location: lead.location || record.location,
          applyUrl: lead.applyUrl ?? record.applyUrl,
          postedAt: exactDate ?? estimate,
          postedAtEstimated: exactDate ? false : estimate ? true : undefined,
          eligibility: lead.eligibility === "UNKNOWN" ? record.eligibility : undefined,
          compensation: lead.compensation ?? record.compensation,
          baseSalaryMax: lead.baseSalaryMax ?? record.baseSalaryMax
        }
      });
      summary.verified++;
    }
    return summary;
  });
}
