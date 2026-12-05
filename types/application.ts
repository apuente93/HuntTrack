import { ActivityLog, Contact, JobApplication } from "@prisma/client";

export type JobApplicationWithRelations = JobApplication & {
  contacts: Contact[];
  activityLogs: ActivityLog[];
};
