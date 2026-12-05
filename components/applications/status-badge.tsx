import { ApplicationStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

const statusToVariant: Record<ApplicationStatus, "secondary" | "info" | "warning" | "success" | "danger"> = {
  SAVED: "secondary",
  APPLIED: "info",
  RECRUITER_MESSAGED: "warning",
  HIRING_MANAGER_MESSAGED: "warning",
  REFERRAL_REQUESTED: "warning",
  INTERVIEWING: "info",
  OFFER: "success",
  REJECTED: "danger",
  ARCHIVED: "secondary"
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge variant={statusToVariant[status]}>{status.replaceAll("_", " ")}</Badge>;
}
