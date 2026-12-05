import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { submissionChannels } from "@/lib/submission";

export default async function OutcomesPage() {
  const receipts = await db.applicationSubmission.findMany({
    orderBy: { submittedAt: "desc" },
    select: {
      applicationId: true, channel: true, source: true, resumeFilename: true, submittedAt: true,
      application: { select: { company: true, roleTitle: true, status: true, activityLogs: {
        where: { type: "STATUS_CHANGED", OR: [
          { description: { endsWith: "INTERVIEWING" } }, { description: { endsWith: "OFFER" } }
        ] }, take: 1, select: { id: true }
      } } }
    }
  });
  const counts = new Map<string, { total: number; advanced: number }>();
  for (const row of receipts) {
    const key = (row.source || "Unknown source") + " / " + (submissionChannels[row.channel as keyof typeof submissionChannels] ?? row.channel);
    const count = counts.get(key) ?? { total: 0, advanced: 0 };
    count.total++;
    if (["INTERVIEWING", "OFFER"].includes(row.application.status) || row.application.activityLogs.length) count.advanced++;
    counts.set(key, count);
  }

  return <main className="space-y-6">
    <Link href="/" className="text-sm text-blue-700 underline">Back to applications</Link>
    <h1 className="text-3xl font-bold">Application outcomes</h1>
    <p className="text-sm text-slate-600">Only logged submissions count. Advance an application to Interviewing or Offer to record progress. Recent submissions may still be waiting for a response.</p>
    <Card><CardHeader><CardTitle>By discovery source and submission channel</CardTitle></CardHeader><CardContent>
      {!counts.size ? <p className="text-sm text-slate-600">No submission receipts yet.</p> :
        <ul className="divide-y">{[...counts].map(([key, count]) => <li key={key} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
          <strong>{key}</strong><span>{count.advanced} of {count.total} reached interview or offer ({Math.round(count.advanced / count.total * 100)}%)</span>
        </li>)}</ul>}
    </CardContent></Card>
    <Card><CardHeader><CardTitle>Logged submissions</CardTitle></CardHeader><CardContent>
      <ul className="divide-y">{receipts.map(row => <li key={row.applicationId} className="space-y-1 py-3 text-sm">
        <Link href={`/applications/${row.applicationId}`} className="font-medium text-blue-700 underline">{row.application.company} | {row.application.roleTitle}</Link>
        <p>{row.resumeFilename} | {row.application.status} | {row.submittedAt.toLocaleDateString("en-US", { timeZone: "America/Denver" })}</p>
      </li>)}</ul>
    </CardContent></Card>
  </main>;
}
