import { PriorityLevel } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const variant = priority === "HIGH" ? "danger" : priority === "MEDIUM" ? "warning" : "secondary";

  return <Badge variant={variant}>{priority}</Badge>;
}
