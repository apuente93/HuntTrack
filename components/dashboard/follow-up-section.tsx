import Link from "next/link";
import { JobApplication } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FollowUpBadge } from "@/components/dashboard/follow-up-badge";
import { formatDate } from "@/lib/utils";

type FollowUpGroup = {
  title: string;
  items: JobApplication[];
};

export function FollowUpSection({ groups }: { groups: FollowUpGroup[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Follow-ups</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title} className="rounded-lg border border-slate-200 p-3">
              <h3 className="mb-2 text-sm font-semibold text-slate-800">{group.title}</h3>
              {group.items.length === 0 ? (
                <p className="text-sm text-slate-500">No items</p>
              ) : (
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li key={item.id} className="rounded-md bg-slate-50 p-2">
                      <div className="flex items-center justify-between gap-2">
                        <Link href={`/applications/${item.id}`} className="text-sm font-medium text-slate-800 hover:underline">
                          {item.company}
                        </Link>
                        <FollowUpBadge followUpDate={item.followUpDate} />
                      </div>
                      <p className="text-xs text-slate-600">{item.roleTitle}</p>
                      <p className="text-xs text-slate-500">{formatDate(item.followUpDate)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
