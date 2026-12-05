"use server";

import {
  ActivityType,
  ApplicationStatus,
  ContactType,
  Prisma,
  type PriorityLevel,
  type WorkType
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { applicationFormSchema, parseDateInput, type ApplicationFormInput, type ApplicationFormValues, mapContactPayload } from "@/lib/validators";

function contactsFromPayload(payload: ApplicationFormValues) {
  return [
    mapContactPayload(payload, ContactType.RECRUITER, "recruiterContact"),
    mapContactPayload(payload, ContactType.HIRING_MANAGER, "hiringManagerContact"),
    mapContactPayload(payload, ContactType.REFERRAL, "referralContact")
  ].filter(Boolean) as Prisma.ContactCreateWithoutJobApplicationInput[];
}

async function createActivity(jobApplicationId: string, type: ActivityType, description: string) {
  await db.activityLog.create({
    data: { jobApplicationId, type, description }
  });
}

export async function createApplication(payload: ApplicationFormInput) {
  const parsed = applicationFormSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.flatten().fieldErrors
    };
  }

  try {
    const data = parsed.data;
    const created = await db.jobApplication.create({
      data: {
        company: data.company,
        roleTitle: data.roleTitle,
        jobUrl: data.jobUrl,
        source: data.source,
        location: data.location,
        workType: data.workType,
        salaryNotes: data.salaryNotes,
        status: data.status,
        priority: data.priority,
        dateApplied: data.dateApplied,
        followUpDate: data.followUpDate,
        notes: data.notes,
        recruiterContacted: data.recruiterContacted,
        hiringManagerContacted: data.hiringManagerContacted,
        referralAttempted: data.referralAttempted,
        contacts: {
          create: contactsFromPayload(data)
        }
      }
    });

    await createActivity(created.id, ActivityType.CREATED, "Application created");

    revalidatePath("/");
    return { ok: true };
  } catch {
    return { ok: false, error: { _form: ["Failed to create application"] } };
  }
}

export async function updateApplication(id: string, payload: ApplicationFormInput) {
  const parsed = applicationFormSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.flatten().fieldErrors
    };
  }

  try {
    const data = parsed.data;

    await db.$transaction(async (tx) => {
      await tx.jobApplication.update({
        where: { id },
        data: {
          company: data.company,
          roleTitle: data.roleTitle,
          jobUrl: data.jobUrl,
          source: data.source,
          location: data.location,
          workType: data.workType,
          salaryNotes: data.salaryNotes,
          status: data.status,
          priority: data.priority,
          dateApplied: data.dateApplied,
          followUpDate: data.followUpDate,
          notes: data.notes,
          recruiterContacted: data.recruiterContacted,
          hiringManagerContacted: data.hiringManagerContacted,
          referralAttempted: data.referralAttempted
        }
      });

      await tx.contact.deleteMany({ where: { jobApplicationId: id } });
      const contacts = contactsFromPayload(data);
      if (contacts.length > 0) {
        await tx.contact.createMany({
          data: contacts.map((contact) => ({ ...contact, jobApplicationId: id }))
        });
      }

      await tx.activityLog.create({
        data: {
          jobApplicationId: id,
          type: ActivityType.UPDATED,
          description: "Application updated"
        }
      });
    });

    revalidatePath("/");
    revalidatePath(`/applications/${id}`);
    return { ok: true };
  } catch {
    return { ok: false, error: { _form: ["Failed to update application"] } };
  }
}

export async function deleteApplication(id: string) {
  await db.jobApplication.delete({ where: { id } });
  revalidatePath("/");
  redirect("/");
}

export async function quickUpdateFlag(id: string, flag: "recruiterContacted" | "hiringManagerContacted" | "referralAttempted") {
  const updates = {
    recruiterContacted: flag === "recruiterContacted",
    hiringManagerContacted: flag === "hiringManagerContacted",
    referralAttempted: flag === "referralAttempted"
  } as const;

  const activityType =
    flag === "recruiterContacted"
      ? ActivityType.RECRUITER_CONTACTED
      : flag === "hiringManagerContacted"
        ? ActivityType.HIRING_MANAGER_CONTACTED
        : ActivityType.REFERRAL_ATTEMPTED;

  await db.jobApplication.update({
    where: { id },
    data: {
      [flag]: true
    }
  });

  await createActivity(id, activityType, `${flag} marked complete`);
  revalidatePath("/");
  revalidatePath(`/applications/${id}`);

  return updates;
}

export async function quickUpdateStatus(id: string, status: ApplicationStatus) {
  await db.jobApplication.update({
    where: { id },
    data: { status }
  });

  await createActivity(id, ActivityType.STATUS_CHANGED, `Status changed to ${status}`);
  revalidatePath("/");
  revalidatePath(`/applications/${id}`);
}

export async function quickUpdateFollowUp(id: string, followUpDate: string) {
  if (!followUpDate) {
    await db.jobApplication.update({
      where: { id },
      data: { followUpDate: null }
    });

    await createActivity(id, ActivityType.FOLLOW_UP_SET, "Follow-up date cleared");
    revalidatePath("/");
    revalidatePath(`/applications/${id}`);
    return;
  }

  const parsed = parseDateInput(followUpDate);
  if (!parsed) {
    return;
  }

  await db.jobApplication.update({
    where: { id },
    data: {
      followUpDate: parsed
    }
  });

  await createActivity(id, ActivityType.FOLLOW_UP_SET, "Follow-up date updated");
  revalidatePath("/");
  revalidatePath(`/applications/${id}`);
}

export async function fromFormData(formData: FormData) {
  return {
    company: String(formData.get("company") || ""),
    roleTitle: String(formData.get("roleTitle") || ""),
    jobUrl: String(formData.get("jobUrl") || ""),
    source: String(formData.get("source") || ""),
    location: String(formData.get("location") || ""),
    workType: (String(formData.get("workType") || "UNKNOWN") as WorkType) || "UNKNOWN",
    salaryNotes: String(formData.get("salaryNotes") || ""),
    status: (String(formData.get("status") || "SAVED") as ApplicationStatus) || "SAVED",
    priority: (String(formData.get("priority") || "MEDIUM") as PriorityLevel) || "MEDIUM",
    dateApplied: String(formData.get("dateApplied") || ""),
    followUpDate: String(formData.get("followUpDate") || ""),
    notes: String(formData.get("notes") || ""),
    recruiterContacted: formData.get("recruiterContacted") === "on",
    hiringManagerContacted: formData.get("hiringManagerContacted") === "on",
    referralAttempted: formData.get("referralAttempted") === "on",
    recruiterContact: {
      name: String(formData.get("recruiterContact.name") || ""),
      title: String(formData.get("recruiterContact.title") || ""),
      linkedinUrl: String(formData.get("recruiterContact.linkedinUrl") || ""),
      email: String(formData.get("recruiterContact.email") || ""),
      notes: String(formData.get("recruiterContact.notes") || "")
    },
    hiringManagerContact: {
      name: String(formData.get("hiringManagerContact.name") || ""),
      title: String(formData.get("hiringManagerContact.title") || ""),
      linkedinUrl: String(formData.get("hiringManagerContact.linkedinUrl") || ""),
      email: String(formData.get("hiringManagerContact.email") || ""),
      notes: String(formData.get("hiringManagerContact.notes") || "")
    },
    referralContact: {
      name: String(formData.get("referralContact.name") || ""),
      title: String(formData.get("referralContact.title") || ""),
      linkedinUrl: String(formData.get("referralContact.linkedinUrl") || ""),
      email: String(formData.get("referralContact.email") || ""),
      notes: String(formData.get("referralContact.notes") || "")
    }
  } satisfies ApplicationFormInput;
}
