import { normalizeManualListing, screenBoardLead } from "./board-leads";
import { db } from "./db";
import { matchEvidence } from "./evidence-match";
import { generateTailoredResume } from "./tailored-resume";

export function assessForPreparation(lead: {
  listingUrl: string; company: string; title: string; description: string; source?: string;
  postedAt: Date | null; eligibility: string; baseSalaryMax: number | null;
}, evidence: string[], now = new Date()) {
  if (!lead.description.trim()) return "Job description needed";
  if (!lead.company.trim() || !lead.title.trim() || !normalizeManualListing(lead.listingUrl)) return "Company, title, or application link needed";
  // Job alerts are the shortlist; only manual leads still use HuntTrack's fit rules.
  if (lead.source === "LinkedIn alert") return null;
  const screen = screenBoardLead(lead, now);
  if (screen !== "Review qualifications") return screen;
  const matches = matchEvidence(lead.description, evidence);
  if (matches.filter(match => match.evidence).length < 2) return "Not enough approved evidence";
  if (matches.some(match => !match.evidence)) return "Unverified qualification";
  return null;
}

export async function prepareApplicationQueue(dryRun: boolean) {
  const [leads, facts] = await Promise.all([
    db.boardLead.findMany({ orderBy: [{ importedAt: "desc" }, { id: "asc" }], take: 100 }),
    db.candidateFact.findMany({ where: { approvedAt: { not: null }, approvedWording: { not: null } }, select: { approvedWording: true } })
  ]);
  const evidence = facts.flatMap(fact => fact.approvedWording ? [fact.approvedWording] : []);
  const rows = [];
  const batchSize = 10;
  const queuedEmployerUrls = new Set<string>();
  let attempted = 0;
  for (const lead of leads) {
    const blocked = assessForPreparation(lead, evidence);
    const entry = { leadId: lead.id, company: lead.company, title: lead.title };
    if (blocked) { rows.push({ ...entry, result: blocked }); continue; }
    const alternateListings = lead.applyUrl ? await db.boardLead.findMany({
      where: { applyUrl: lead.applyUrl, id: { not: lead.id } }, select: { listingUrl: true }
    }) : [];
    const jobUrls = [lead.listingUrl, ...(lead.applyUrl ? [lead.applyUrl] : []), ...alternateListings.map(row => row.listingUrl)];
    const existingApplications = await db.jobApplication.findMany({
      where: { jobUrl: { in: jobUrls } },
      orderBy: { createdAt: "asc" },
      select: { id: true, status: true, dateApplied: true, resumePacket: { select: { applicationId: true } }, submission: { select: { applicationId: true } } }
    });
    if (existingApplications.some(application => application.resumePacket || application.submission || application.dateApplied || application.status !== "SAVED")) {
      rows.push({ ...entry, result: "Already prepared or tracked" });
      continue;
    }
    const application = existingApplications[0];
    if (lead.applyUrl && queuedEmployerUrls.has(lead.applyUrl)) {
      rows.push({ ...entry, result: "Same employer posting already queued" });
      continue;
    }
    if (lead.applyUrl) queuedEmployerUrls.add(lead.applyUrl);
    if (dryRun || attempted >= batchSize) { rows.push({ ...entry, result: "Eligible for draft preparation" }); continue; }
    attempted++;
    const draft = application ?? await db.$transaction(async tx => {
      const existing = await tx.jobApplication.findFirst({ where: { jobUrl: { in: jobUrls } }, select: { id: true } });
      return existing ?? tx.jobApplication.create({ data: {
        company: lead.company, roleTitle: lead.title, jobUrl: lead.listingUrl, source: lead.source, location: lead.location,
        workType: lead.eligibility === "COLORADO_REMOTE" ? "REMOTE" : "UNKNOWN",
        salaryNotes: lead.compensation,
        activityLogs: { create: { type: "CREATED", description: "Prepared by the daily job review. No submission attempted." } }
      }, select: { id: true } });
    });
    try {
      const result = await generateTailoredResume(draft.id);
      rows.push({ ...entry, applicationId: draft.id, result });
    } catch {
      rows.push({ ...entry, applicationId: draft.id, result: "Resume generation failed; review draft" });
    }
  }
  const summary: Record<string, number> = {};
  for (const row of rows) summary[row.result] = (summary[row.result] ?? 0) + 1;
  return { checked: rows.length, attempted, summary, rows };
}
