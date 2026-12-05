import { Badge } from "@/components/ui/badge";
import { getFollowUpBucket } from "@/lib/utils";

export function FollowUpBadge({ followUpDate }: { followUpDate?: Date | null }) {
  const bucket = getFollowUpBucket(followUpDate);

  if (bucket === "none") {
    return <Badge variant="secondary">Not set</Badge>;
  }

  if (bucket === "overdue") {
    return <Badge variant="danger">Overdue</Badge>;
  }

  if (bucket === "today") {
    return <Badge variant="warning">Due today</Badge>;
  }

  return <Badge variant="info">Upcoming</Badge>;
}
