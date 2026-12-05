"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { parseSubmission } from "@/lib/submission";

export async function reviewApplicationResume(id: string, sha256: string, form: FormData) {
  const action = z.enum(["approve", "revoke", "record"]).parse(form.get("review"));
  const receipt = action === "record" ? parseSubmission(form) : null;
  if (receipt && !receipt.success) return;

  await db.$transaction(async (tx) => {
    const packet = await tx.applicationResume.findUnique({ where: { applicationId: id } });
    if (!packet || packet.sha256 !== sha256 || packet.submittedAt) return;

    if (action === "record") {
      if (!packet.approvedAt || !receipt?.success) return;
      const now = new Date();
      const application = await tx.jobApplication.findUniqueOrThrow({ where: { id } });
      const lead = application.jobUrl ? await tx.boardLead.findUnique({
        where: { listingUrl: application.jobUrl }, select: { description: true }
      }) : null;
      const posting = !lead?.description && application.jobUrl ? await tx.jobPosting.findFirst({
        where: { applicationUrl: application.jobUrl }, select: { description: true }
      }) : null;
      await tx.applicationSubmission.create({
        data: {
          ...receipt.data, applicationId: id, source: application.source,
          submittedAt: now, resumeFilename: packet.filename, resumeSha256: packet.sha256,
          jobDescription: lead?.description || posting?.description || null
        }
      });
      await tx.applicationResume.update({ where: { applicationId: id }, data: { submittedAt: now } });
      await tx.jobApplication.update({
        where: { id },
        data: {
          dateApplied: application.dateApplied ?? now,
          status: application.status === "SAVED" ? "APPLIED" : undefined,
          activityLogs: { create: { type: "UPDATED", description: "User recorded submission with the attached résumé." } }
        }
      });
      return;
    }

    if ((action === "approve") === Boolean(packet.approvedAt)) return;
    await tx.applicationResume.update({
      where: { applicationId: id }, data: { approvedAt: action === "approve" ? new Date() : null }
    });
    await tx.activityLog.create({
      data: { jobApplicationId: id, type: "UPDATED", description: action === "approve" ? "Application résumé approved." : "Application résumé approval revoked." }
    });
  });

  revalidatePath("/applications/" + id);
  revalidatePath("/");
}
