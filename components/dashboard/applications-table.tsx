import Link from "next/link";
import { JobApplication, Contact, ActivityLog } from "@prisma/client";
import { QuickActions } from "@/components/applications/quick-actions";
import { PriorityBadge } from "@/components/applications/priority-badge";
import { StatusBadge } from "@/components/applications/status-badge";
import { FollowUpBadge } from "@/components/dashboard/follow-up-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

type RowType = JobApplication & {
  contacts: Contact[];
  activityLogs: ActivityLog[];
};

export function ApplicationsTable({ applications }: { applications: RowType[] }) {
  if (applications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <h3 className="text-lg font-semibold text-slate-900">No applications found</h3>
        <p className="mt-1 text-sm text-slate-600">Try adjusting filters or add a new application.</p>
        <Link href="/applications/new" className="mt-4 inline-block text-sm font-medium text-blue-600 underline">
          Add application
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Company</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Applied</TableHead>
            <TableHead>Follow-up</TableHead>
            <TableHead>Recruiter</TableHead>
            <TableHead>Manager</TableHead>
            <TableHead>Referral</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {applications.map((app) => (
            <TableRow key={app.id}>
              <TableCell>
                <div className="font-medium text-slate-900">{app.company}</div>
                <div className="text-xs text-slate-500">Updated {formatDate(app.updatedAt)}</div>
              </TableCell>
              <TableCell>{app.roleTitle}</TableCell>
              <TableCell>
                <StatusBadge status={app.status} />
              </TableCell>
              <TableCell>
                <PriorityBadge priority={app.priority} />
              </TableCell>
              <TableCell>{formatDate(app.dateApplied)}</TableCell>
              <TableCell>
                <div className="space-y-1">
                  <div>{formatDate(app.followUpDate)}</div>
                  <FollowUpBadge followUpDate={app.followUpDate} />
                </div>
              </TableCell>
              <TableCell>{app.recruiterContacted ? "Yes" : "No"}</TableCell>
              <TableCell>{app.hiringManagerContacted ? "Yes" : "No"}</TableCell>
              <TableCell>{app.referralAttempted ? "Yes" : "No"}</TableCell>
              <TableCell className="space-y-2">
                <div className="flex gap-2">
                  <Link href={`/applications/${app.id}`} className="text-xs text-blue-600 underline">
                    View
                  </Link>
                  <Link href={`/applications/${app.id}/edit`} className="text-xs text-blue-600 underline">
                    Edit
                  </Link>
                </div>
                <QuickActions id={app.id} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
