import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { composeResumeCopy, fullSummaryOptions, resumeStrategySchema, selectResumeCopy } from "@/lib/resume-copy";
import { exportApplicationResume } from "@/lib/resume-export";
import { resumeDocumentTitle } from "@/lib/resume-name";
import { resumeTemplateSchema, tailorTemplatePdf } from "@/lib/resume-template";
import { readPublicJobDetails } from "@/lib/manual-job-details";

const profileSchema = z.object({
  name: z.string().min(1),
  contact: z.string().min(1),
  documentName: z.string().trim().min(1).optional(),
  template: resumeTemplateSchema.optional(),
  strategies: z.array(resumeStrategySchema).default([]),
  roles: z.array(z.object({ headerId: z.string(), bulletIds: z.array(z.string()) })).min(1)
});

const terms = [
  [/\breact(?:js)?\b/i, "React"],
  [/\bjava\b/i, "Java"],
  [/\bspring\b/i, "Spring"],
  [/\baws\b/i, "AWS"],
  [/\bapis?\b/i, "APIs"],
  [/\bdata pipelines?\b/i, "Data pipelines"],
  [/\bfull[- ]?stack\b/i, "Full-stack development"],
  [/\b(?:platform|systems?)\b/i, "Platform engineering"],
  [/\b(?:performance|latency)\b/i, "Performance optimization"],
  [/\b(?:agentic coding|AI[- ]assisted|AI tools)\b/i, "AI-assisted development"],
  [/\b(?:quality|testing|code coverage)\b/i, "Engineering quality"]
] as const;

export async function generateTailoredResume(applicationId: string, options: { refreshUnsubmitted?: boolean } = {}) {
  const application = await db.jobApplication.findUnique({
    where: { id: applicationId },
    include: { resumePacket: { select: { approvedAt: true, submittedAt: true, sha256: true } } }
  });
  if (!application?.jobUrl) return "Add the job listing URL before tailoring.";
  if (application.resumePacket?.submittedAt || (application.resumePacket?.approvedAt && !options.refreshUnsubmitted)) {
    return "Revoke approval before replacing this draft résumé.";
  }
  if (options.refreshUnsubmitted && (application.status !== "SAVED" || application.dateApplied || !application.resumePacket)) {
    return "Only existing, unsubmitted saved drafts can be refreshed.";
  }

  let profile: z.infer<typeof profileSchema>;
  try {
    profile = profileSchema.parse(JSON.parse(await readFile(join(process.cwd(), "private", "resume-profile.json"), "utf8")));
  } catch {
    return "The local résumé profile needs to be configured.";
  }

  const [lead, approved] = await Promise.all([
    db.boardLead.findUnique({ where: { listingUrl: application.jobUrl }, select: { description: true, applyUrl: true } }),
    db.candidateFact.findMany({ where: { approvedAt: { not: null }, approvedWording: { not: null } }, orderBy: { id: "asc" } })
  ]);
  const description = lead?.description || (await readPublicJobDetails(lead?.applyUrl ?? application.jobUrl))?.description;
  if (!description) return "Paste the job description in Find jobs and prepare the draft again.";

  const facts = new Map<string, string>();
  for (const fact of approved) if (fact.approvedWording) facts.set(fact.id, fact.approvedWording);
  const targetTerms = terms.filter(([pattern]) => pattern.test(application.roleTitle + " " + description));
  const score = (text: string) => targetTerms.reduce((sum, [pattern, label]) =>
    sum + (pattern.test(text) ? (label === "Data pipelines" ? 5 : 1) : 0), 0);
  const rank = (texts: string[]) => texts.sort((a, b) => score(b) - score(a));
  const skills = targetTerms.filter(([pattern]) => [...facts.values()].some((item) => pattern.test(item))).map(([, label]) => label);
  const blocks = [
    { style: "name", text: profile.name },
    { style: "headline", text: "Software Engineering | " + (skills.slice(0, 4).join(" · ") || "Application Development") },
    { style: "contact", text: profile.contact }
  ];
  if (skills.length) {
    blocks.push({ style: "section", text: "TECHNICAL SKILLS" }, { style: "text", text: skills.join(" · ") });
  }
  blocks.push({ style: "section", text: "EXPERIENCE" });
  for (const role of profile.roles) {
    const header = facts.get(role.headerId);
    if (!header) continue;
    const roleHeading = header.replace(/\s+([A-Z][a-z]{2} \d{4})/, " | $1");
    blocks.push({ style: "role", text: roleHeading });
    const bullets = rank(role.bulletIds.flatMap((id) => facts.get(id) ?? [])).slice(0, 5);
    blocks.push(...bullets.map((text) => ({ style: "bullet", text })));
  }
  const education = approved.find((fact) => fact.category === "Education")?.approvedWording;
  if (!education || !profile.roles.some((role) => facts.has(role.headerId))) return "Approve employment and education facts first.";
  const projects = rank(approved.flatMap((fact) => fact.category === "Project" && fact.approvedWording ? [fact.approvedWording] : []))
    .filter((project) => score(project) > 0).slice(0, 1);
  if (projects.length) {
    blocks.push({ style: "section", text: "SELECTED PROJECTS" }, ...projects.map((text) => ({ style: "bullet", text })));
  }
  blocks.push({ style: "section", text: "EDUCATION" }, { style: "text", text: education });

  const title = resumeDocumentTitle(profile.documentName ?? profile.name, application.company);
  const filename = title + ".pdf";

  const directory = await mkdtemp(join(tmpdir(), "hunttrack-resume-"));
  try {
    const output = join(directory, "resume.pdf");
    let pdf: Uint8Array<ArrayBuffer>;
    let format: string;
    if (profile.template) {
      const rankIds = profile.template.slots.filter((id): id is string => id !== null && facts.has(id))
        .sort((a, b) => score(facts.get(b)!) - score(facts.get(a)!));
      pdf = Uint8Array.from(tailorTemplatePdf(await readFile(profile.template.path), profile.template, rankIds, title));
      const firstRole = profile.roles[0];
      const roleHeader = facts.get(firstRole.headerId);
      const actualTitle = roleHeader?.match(/^(.+?\b(?:Engineer|Developer|Architect))\b/i)?.[1] ?? "";
      const copy = selectResumeCopy(application.roleTitle, description, profile.strategies, new Set(facts.keys()))
        ?? composeResumeCopy(application.roleTitle, description, actualTitle, firstRole.bulletIds.flatMap((id) => facts.get(id) ?? []));
      const summaryOptions = fullSummaryOptions(application.roleTitle, description, [...facts.values()]);
      if (!copy && !summaryOptions.length && application.source !== "LinkedIn alert" && !options.refreshUnsubmitted) {
        return "The posting has too little overlap with approved experience for an automatic rewrite. Review it before generating.";
      }
      await writeFile(output, pdf);
      {
        const rewritten = join(directory, "rewritten.pdf");
        const edit = spawnSync(join(process.cwd(), "private", "pdf-runtime", "bin", "python"), [
          "scripts/rewrite-resume-copy.py", output, rewritten, String(profile.template.contentObject)
        ], { input: JSON.stringify({ headline: copy?.headline, specialization: copy?.specialization, summaries: [...summaryOptions, ...(copy ? [copy.summary] : [])] }), encoding: "utf8", timeout: 30_000 });
        if (edit.status !== 0) return "The deeper rewrite did not fit or validate in the original layout.";
        pdf = await readFile(rewritten);
        await writeFile(output, pdf);
      }
      const check = spawnSync("/usr/bin/swift", ["scripts/read-resume.swift", output], {
        encoding: "utf8", timeout: 30_000
      });
      const pages = check.status === 0 ? z.array(z.string()).safeParse(JSON.parse(check.stdout)) : null;
      if (!pages?.success || pages.data.length !== 1 || !pages.data[0].includes("PROFESSIONAL EXPERIENCE")) {
        return "The original-layout PDF did not pass validation.";
      }
      format = copy || summaryOptions.length ? "Original_Format_Rewritten" : "Original_Format_No_Rewrite";
    } else {
      const render = spawnSync("/usr/bin/swift", ["scripts/render-resume.swift", output], {
        input: JSON.stringify({ title, blocks }), encoding: "utf8", timeout: 60_000
      });
      if (render.status !== 0) return "The tailored PDF could not be rendered or verified.";
      pdf = await readFile(output);
      format = "ATS";
    }
    const sha256 = createHash("sha256").update(pdf).digest("hex");

    return await db.$transaction(async (tx) => {
      const current = await tx.applicationResume.findUnique({ where: { applicationId }, select: { approvedAt: true, submittedAt: true, sha256: true } });
      const state = options.refreshUnsubmitted ? await tx.jobApplication.findUnique({
        where: { id: applicationId }, select: { status: true, dateApplied: true, submission: { select: { applicationId: true } } }
      }) : null;
      if (current?.submittedAt || (current?.approvedAt && !options.refreshUnsubmitted)
        || (options.refreshUnsubmitted && (!state || state.status !== "SAVED" || state.dateApplied || state.submission))
        || current?.approvedAt?.getTime() !== application.resumePacket?.approvedAt?.getTime()
        || current?.sha256 !== application.resumePacket?.sha256) {
        return "The résumé changed while generating. Refresh and try again.";
      }
      await tx.applicationResume.upsert({
        where: { applicationId }, create: { applicationId, filename, sha256, pdf },
        update: { filename, sha256, pdf, createdAt: new Date(), approvedAt: current?.sha256 === sha256 ? current.approvedAt : null }
      });
      await tx.activityLog.create({
        data: { jobApplicationId: applicationId, type: "UPDATED", description: format === "ATS"
          ? "Generated a tailored ATS résumé from approved evidence."
          : format === "Original_Format_No_Rewrite"
            ? "Prepared the original-layout résumé without rewriting its claims; no supported rewrite was available."
            : "Refreshed role-specific wording and prioritized experience without dropping any original bullets." }
      });
      await exportApplicationResume({ applicationId, filename, sha256, pdf, replaceSha256: options.refreshUnsubmitted ? current?.sha256 : undefined });
      return format === "Original_Format_No_Rewrite"
        ? "Original-layout résumé is ready for review; no rewrite was applied."
        : "Tailored résumé is ready for review.";
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
