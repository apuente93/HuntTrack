"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { boardLeadInput } from "@/lib/board-leads";
import { db } from "@/lib/db";
import { generateTailoredResume } from "@/lib/tailored-resume";
import { isSeniorEngineeringTitle } from "@/lib/discovery-shortlist";
import { readPublicJobDetails } from "@/lib/manual-job-details";

export async function importBoardLead(_state: string, form: FormData) {
  const input = boardLeadInput.safeParse(Object.fromEntries(form));
  if (!input.success) return input.error.issues[0].message;
  const { listingUrl: listing, applyUrl, title, company, location, description, ...criteria } = input.data;
  try {
    const lookupUrl = applyUrl ?? listing?.listingUrl;
    const details = lookupUrl && !description ? await readPublicJobDetails(lookupUrl) : null;
    const firstLine = description.split(/\r?\n/, 1)[0]?.trim() ?? "";
    const inferredTitle = firstLine.length <= 180 && isSeniorEngineeringTitle(firstLine) ? firstLine : "";
    const data = {
      ...criteria,
      applyUrl,
      source: listing?.source ?? "Pasted description",
      listingUrl: listing?.listingUrl ?? "text:" + createHash("sha256").update(description).digest("hex"),
      title: title || details?.title || inferredTitle,
      company: company || details?.company || "",
      location: location || details?.location || "",
      description: description || details?.description || ""
    };

    await db.boardLead.upsert({
      where: { listingUrl: data.listingUrl },
      create: data,
      update: {
        applyUrl: data.applyUrl ?? undefined,
        title: data.title || undefined,
        company: data.company || undefined,
        location: data.location || undefined,
        description: data.description || undefined,
        eligibility: data.eligibility !== "UNKNOWN" ? data.eligibility : undefined,
        postedAt: data.postedAt ?? undefined,
        postedAtEstimated: data.postedAt ? false : undefined,
        baseSalaryMax: data.baseSalaryMax ?? undefined
      }
    });
    revalidatePath("/discovery");
    return data.description ? "Job saved for review." : "Link saved. Paste the job description to assess its requirements.";
  } catch {
    return "Could not save the job. Try again.";
  }
}

export async function prepareLeadApplication(id: string) {
  const lead = await db.boardLead.findUnique({ where: { id } });
  if (!lead?.title || !lead.company || !lead.listingUrl.startsWith("https://")) return;

  const draft = await db.$transaction(async (tx) => {
    const existing = await tx.jobApplication.findFirst({
      where: { jobUrl: lead.listingUrl }, select: { id: true }
    });
    if (existing) return existing;
    return tx.jobApplication.create({
      data: {
        company: lead.company,
        roleTitle: lead.title,
        jobUrl: lead.listingUrl,
        source: lead.source,
        location: lead.location || null,
        workType: lead.eligibility === "COLORADO_REMOTE" ? "REMOTE" : "UNKNOWN",
        salaryNotes: lead.compensation,
        status: "SAVED",
        notes: "Prepared from the job review inbox. Confirm posting requirements before submitting.",
        activityLogs: { create: { type: "CREATED", description: "Prepared an application draft" } }
      },
      select: { id: true }
    });
  });
  try {
    await generateTailoredResume(draft.id);
  } catch {
    // The saved draft can be retried from the application page.
  }
  revalidatePath("/");
  redirect(`/applications/${draft.id}`);
}
