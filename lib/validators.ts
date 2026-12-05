import { ApplicationStatus, ContactType, PriorityLevel, WorkType } from "@prisma/client";
import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export function parseDateInput(value?: string | null): Date | null {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);

    const localNoon = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (Number.isNaN(localNoon.getTime())) return null;

    return localNoon;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed;
}

const optionalDate = z
  .string()
  .optional()
  .transform((value) => {
    if (!value || value.length === 0) return undefined;

    const parsed = parseDateInput(value);
    return parsed ?? new Date("");
  })
  .refine((value) => value === undefined || !Number.isNaN(value.getTime()), {
    message: "Please enter a valid date"
  });

const contactSchema = z.object({
  name: optionalText,
  title: optionalText,
  linkedinUrl: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .refine((value) => !value || z.string().url().safeParse(value).success, {
      message: "LinkedIn URL must be valid"
    }),
  email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .refine((value) => !value || z.string().email().safeParse(value).success, {
      message: "Email must be valid"
    }),
  notes: optionalText
});

export const applicationFormSchema = z.object({
  company: z.string().trim().min(1, "Company is required"),
  roleTitle: z.string().trim().min(1, "Role title is required"),
  jobUrl: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .refine((value) => !value || z.string().url().safeParse(value).success, {
      message: "Job URL must be valid"
    }),
  source: optionalText,
  location: optionalText,
  workType: z.nativeEnum(WorkType),
  salaryNotes: optionalText,
  status: z.nativeEnum(ApplicationStatus),
  priority: z.nativeEnum(PriorityLevel),
  dateApplied: optionalDate,
  followUpDate: optionalDate,
  notes: optionalText,
  recruiterContacted: z.boolean().default(false),
  hiringManagerContacted: z.boolean().default(false),
  referralAttempted: z.boolean().default(false),
  recruiterContact: contactSchema,
  hiringManagerContact: contactSchema,
  referralContact: contactSchema
});

export type ApplicationFormInput = z.input<typeof applicationFormSchema>;
export type ApplicationFormValues = z.infer<typeof applicationFormSchema>;

export function mapContactPayload(
  payload: ApplicationFormValues,
  contactType: ContactType,
  key: "recruiterContact" | "hiringManagerContact" | "referralContact"
) {
  const contact = payload[key];

  if (!contact.name) {
    return null;
  }

  return {
    name: contact.name,
    title: contact.title,
    contactType,
    linkedinUrl: contact.linkedinUrl,
    email: contact.email,
    notes: contact.notes
  };
}
