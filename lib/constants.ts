import { ApplicationStatus, ContactType, PriorityLevel, WorkType } from "@prisma/client";

export const applicationStatuses = Object.values(ApplicationStatus);
export const priorityLevels = Object.values(PriorityLevel);
export const workTypes = Object.values(WorkType);
export const contactTypes = Object.values(ContactType);

export const sortOptions = [
  { value: "updated_desc", label: "Newest updated" },
  { value: "applied_desc", label: "Applied date descending" },
  { value: "followup_asc", label: "Follow-up soonest" },
  { value: "company_asc", label: "Company A-Z" },
  { value: "priority", label: "Priority" }
] as const;
