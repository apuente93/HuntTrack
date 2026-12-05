"use client";

import { ApplicationStatus, ContactType, PriorityLevel, WorkType } from "@prisma/client";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createApplication, updateApplication } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { type ApplicationFormInput } from "@/lib/validators";

type ContactInput = {
  name?: string;
  title?: string;
  linkedinUrl?: string;
  email?: string;
  notes?: string;
};

type FormProps = {
  mode: "create" | "edit";
  applicationId?: string;
  initialValues?: Partial<ApplicationFormInput>;
};

function contactFromType(contacts: Array<{ contactType: ContactType } & ContactInput>, type: ContactType): ContactInput {
  return contacts.find((contact) => contact.contactType === type) ?? {};
}

function toDateInputValue(value: unknown): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "yyyy-MM-dd");
}

export function ApplicationForm({ mode, applicationId, initialValues }: FormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const defaults = useMemo<ApplicationFormInput>(() => {
    const contacts = ((initialValues as any)?.contacts || []) as Array<{ contactType: ContactType } & ContactInput>;
    const recruiter = contactFromType(contacts, ContactType.RECRUITER);
    const manager = contactFromType(contacts, ContactType.HIRING_MANAGER);
    const referral = contactFromType(contacts, ContactType.REFERRAL);

    return {
      company: initialValues?.company || "",
      roleTitle: initialValues?.roleTitle || "",
      jobUrl: initialValues?.jobUrl || "",
      source: initialValues?.source || "",
      location: initialValues?.location || "",
      workType: (initialValues?.workType as WorkType) || WorkType.UNKNOWN,
      salaryNotes: initialValues?.salaryNotes || "",
      status: (initialValues?.status as ApplicationStatus) || ApplicationStatus.SAVED,
      priority: (initialValues?.priority as PriorityLevel) || PriorityLevel.MEDIUM,
      dateApplied: toDateInputValue(initialValues?.dateApplied),
      followUpDate: toDateInputValue(initialValues?.followUpDate),
      notes: initialValues?.notes || "",
      recruiterContacted: Boolean(initialValues?.recruiterContacted),
      hiringManagerContacted: Boolean(initialValues?.hiringManagerContacted),
      referralAttempted: Boolean(initialValues?.referralAttempted),
      recruiterContact: {
        name: recruiter.name || "",
        title: recruiter.title || "",
        linkedinUrl: recruiter.linkedinUrl || "",
        email: recruiter.email || "",
        notes: recruiter.notes || ""
      },
      hiringManagerContact: {
        name: manager.name || "",
        title: manager.title || "",
        linkedinUrl: manager.linkedinUrl || "",
        email: manager.email || "",
        notes: manager.notes || ""
      },
      referralContact: {
        name: referral.name || "",
        title: referral.title || "",
        linkedinUrl: referral.linkedinUrl || "",
        email: referral.email || "",
        notes: referral.notes || ""
      }
    };
  }, [initialValues]);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<ApplicationFormInput>({
    defaultValues: defaults
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      const result = mode === "create" ? await createApplication(values) : await updateApplication(applicationId as string, values);

      if (!result.ok) {
        setFormError((result.error as any)?._form?.[0] ?? "Please check the form fields.");
        return;
      }

      toast.success(mode === "create" ? "Application added" : "Application updated");
      router.push(mode === "create" ? "/" : `/applications/${applicationId}`);
      router.refresh();
    });
  });

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>{mode === "create" ? "New Application" : "Edit Application"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="company">Company *</Label>
            <Input id="company" {...register("company", { required: true })} />
            {errors.company ? <p className="text-xs text-red-600">Company is required</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="roleTitle">Role Title *</Label>
            <Input id="roleTitle" {...register("roleTitle", { required: true })} />
            {errors.roleTitle ? <p className="text-xs text-red-600">Role title is required</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="jobUrl">Job URL</Label>
            <Input id="jobUrl" placeholder="https://..." {...register("jobUrl")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="source">Source</Label>
            <Input id="source" placeholder="LinkedIn, Referral, Careers" {...register("source")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input id="location" {...register("location")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="workType">Work Type</Label>
            <Select id="workType" {...register("workType")}>
              {Object.values(WorkType).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status *</Label>
            <Select id="status" {...register("status")}>
              {Object.values(ApplicationStatus).map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Priority *</Label>
            <Select id="priority" {...register("priority")}>
              {Object.values(PriorityLevel).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dateApplied">Date Applied</Label>
            <Input id="dateApplied" type="date" {...register("dateApplied")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="followUpDate">Follow-up Date</Label>
            <Input id="followUpDate" type="date" {...register("followUpDate")} />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="salaryNotes">Salary Notes</Label>
            <Textarea id="salaryNotes" {...register("salaryNotes")} />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" {...register("notes")} />
          </div>

          <div className="md:col-span-2 grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox {...register("recruiterContacted")} /> Recruiter contacted
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox {...register("hiringManagerContacted")} /> Hiring manager contacted
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox {...register("referralAttempted")} /> Referral attempted
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Recruiter Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input {...register("recruiterContact.name")} />
            </div>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input {...register("recruiterContact.title")} />
            </div>
            <div className="space-y-1">
              <Label>LinkedIn URL</Label>
              <Input placeholder="https://linkedin.com/in/..." {...register("recruiterContact.linkedinUrl")} />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" {...register("recruiterContact.email")} />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea {...register("recruiterContact.notes")} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hiring Manager Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input {...register("hiringManagerContact.name")} />
            </div>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input {...register("hiringManagerContact.title")} />
            </div>
            <div className="space-y-1">
              <Label>LinkedIn URL</Label>
              <Input placeholder="https://linkedin.com/in/..." {...register("hiringManagerContact.linkedinUrl")} />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" {...register("hiringManagerContact.email")} />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea {...register("hiringManagerContact.notes")} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Referral Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input {...register("referralContact.name")} />
            </div>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input {...register("referralContact.title")} />
            </div>
            <div className="space-y-1">
              <Label>LinkedIn URL</Label>
              <Input placeholder="https://linkedin.com/in/..." {...register("referralContact.linkedinUrl")} />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" {...register("referralContact.email")} />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea {...register("referralContact.notes")} />
            </div>
          </CardContent>
        </Card>
      </div>

      {formError ? <p className="text-sm text-red-600">{formError}</p> : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {mode === "create" ? "Save Application" : "Save Changes"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
