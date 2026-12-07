import Link from "next/link";
import { assistedApplicationLink } from "@/lib/assisted-application";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/applications/delete-button";
import { PriorityBadge } from "@/components/applications/priority-badge";
import { StatusBadge } from "@/components/applications/status-badge";
import { ContactsList } from "@/components/applications/contacts-list";
import { QuickActions } from "@/components/applications/quick-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FollowUpBadge } from "@/components/dashboard/follow-up-badge";
import { getApplicationById } from "@/lib/application-data";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { reviewApplicationResume } from "./resume-actions";
import { TailorResumeButton } from "@/components/applications/tailor-resume-button";
import { formatDate } from "@/lib/utils";
import { submissionChannels, answerList } from "@/lib/submission";

export default async function ApplicationDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [application, packet, submission] = await Promise.all([
    getApplicationById(id),
    db.applicationResume.findUnique({ where: { applicationId: id }, select: { filename: true, sha256: true, approvedAt: true, submittedAt: true } }),
    db.applicationSubmission.findUnique({ where: { applicationId: id } })
  ]);

  if (!application) {
    notFound();
  }

  const lead = application.jobUrl ? await db.boardLead.findUnique({
    where: { listingUrl: application.jobUrl }, select: { applyUrl: true }
  }) : null;

  const assistedLink = packet ? assistedApplicationLink({
    id, workspace: process.cwd(), destination: lead?.applyUrl ?? application.jobUrl,
    status: application.status, dateApplied: application.dateApplied, approvedAt: packet.approvedAt,
    submittedAt: packet.submittedAt, hasReceipt: Boolean(submission)
  }) : null;

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/applications" className="text-sm text-info underline">
            Back to applications
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{application.company}</h1>
          <p className="text-slate-600">{application.roleTitle}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/applications/${application.id}/edit`}
            className="inline-flex h-10 items-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            Edit
          </Link>
          <DeleteButton id={application.id} />
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Application approval</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {application.jobUrl && <div className="flex flex-wrap gap-4 text-sm text-blue-700 underline">
            <a href={application.jobUrl} target="_blank" rel="noreferrer">Open original listing</a>
            {lead?.applyUrl && <a href={lead.applyUrl} target="_blank" rel="noreferrer">Open employer application</a>}
          </div>}
          {!packet?.approvedAt && !packet?.submittedAt && <TailorResumeButton id={id} />}
          {!packet ? <p className="text-sm text-slate-600">No résumé attached for review. No submitted résumé is recorded.</p> : (
            <>
              <p className="font-medium">{packet.filename}</p>
              <p className="text-sm text-slate-600">{packet.submittedAt ? "Submission recorded with this exact PDF" : packet.approvedAt ? "Approved · No submission recorded" : "Awaiting approval · No submission recorded"}</p>
              <a href={`/applications/${id}/resume`} target="_blank" rel="noreferrer" className="inline-block text-sm text-blue-700 underline">Preview exact résumé PDF</a>
              {!packet.submittedAt && <form action={reviewApplicationResume.bind(null, id, packet.sha256)} className="flex flex-wrap items-center gap-3">
                <Button type="submit" name="review" value={packet.approvedAt ? "revoke" : "approve"} variant={packet.approvedAt ? "outline" : "default"}>
                  {packet.approvedAt ? "Revoke approval" : "Approve this résumé"}
                </Button>
                <span className="text-sm text-slate-600">Approval is saved in HuntTrack. Submission is a separate step.</span>
              </form>}
              {assistedLink && <div className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                <a href={assistedLink} className="inline-flex min-h-10 items-center rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2">
                  Start assisted application
                </a>
                <p className="text-sm text-slate-600">Opens the employer page and a prepared message in Codex. Press Send there to start. Codex can ask for missing answers before submitting.</p>
              </div>}
              {packet.approvedAt && !packet.submittedAt && <details className="text-sm text-slate-700">
                <summary className="cursor-pointer">Record a submission made outside HuntTrack</summary>
                <form action={reviewApplicationResume.bind(null, id, packet.sha256)} className="mt-2 grid max-w-xl gap-3">
                  <label>Channel <select name="channel" required className="block rounded border p-2">{Object.entries(submissionChannels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label>Application URL (optional) <input name="destination" type="url" defaultValue={lead?.applyUrl ?? ""} pattern="https://.*" maxLength={2000} className="block w-full rounded border p-2" /></label>
                  <label>Confirmation ID (optional) <input name="reference" maxLength={500} className="block w-full rounded border p-2" /></label>
                  <label>Screening questions <select name="questionState" className="block rounded border p-2"><option value="UNKNOWN">Unknown / not logged</option><option value="NONE">No questions asked</option></select></label>
                  <label>Questions and answers (one <code>Question =&gt; Answer</code> per line)
                    <textarea name="answers" rows={4} maxLength={12000} className="block w-full rounded border p-2" placeholder="Will you need sponsorship? => No" />
                  </label>
                  <p className="text-xs text-slate-600">Leave out passwords, identity numbers, and voluntary demographic answers. Entering answers overrides the screening questions selection.</p>
                  <label className="flex items-center gap-2"><input name="confirmSent" type="checkbox" required /> I submitted this exact PDF.</label>
                  <Button type="submit" name="review" value="record" variant="outline" size="sm">Record submission</Button>
                </form>
              </details>}
            </>
          )}
        </CardContent>
      </Card>

      {submission && <Card>
        <CardHeader><CardTitle>Submission receipt</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{submissionChannels[submission.channel as keyof typeof submissionChannels] ?? submission.channel} | {submission.submittedAt.toLocaleString("en-US", { timeZone: "America/Denver", timeZoneName: "short" })}</p>
          {submission.destination && <a href={submission.destination} target="_blank" rel="noreferrer" className="text-blue-700 underline">Application destination</a>}
          {submission.reference && <p>Confirmation: {submission.reference}</p>}
          <p>Resume: {submission.resumeFilename}</p>
          <p className="break-all text-xs text-slate-600">SHA-256: {submission.resumeSha256}</p>
          <p>{submission.questionState === "NONE" ? "No screening questions asked." : submission.questionState === "UNKNOWN" ? "Screening questions not recorded." : "Screening questions and answers"}</p>
          <dl className="space-y-2">{answerList.parse(submission.answers).map((entry, index) => <div key={index}><dt className="font-medium">{entry.question}</dt><dd>{entry.answer}</dd></div>)}</dl>
          {submission.jobDescription && <details><summary className="cursor-pointer">Saved job description</summary><p className="mt-2 whitespace-pre-wrap break-words">{submission.jobDescription}</p></details>}
        </CardContent>
      </Card>}

      <Card>
        <CardHeader>
          <CardTitle>Application Info</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-sm text-slate-500">Status</p>
            <StatusBadge status={application.status} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Priority</p>
            <PriorityBadge priority={application.priority} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Date Applied</p>
            <p>{formatDate(application.dateApplied)}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Follow-up</p>
            <p>{formatDate(application.followUpDate)}</p>
            <FollowUpBadge followUpDate={application.followUpDate} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Source</p>
            <p>{application.source || "-"}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Work Type</p>
            <p>{application.workType}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Recruiter Contacted</p>
            <p>{application.recruiterContacted ? "Yes" : "No"}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Hiring Manager Contacted</p>
            <p>{application.hiringManagerContacted ? "Yes" : "No"}</p>
          </div>
        </CardContent>
      </Card>

      <QuickActions id={application.id} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div id="contacts" className="scroll-mt-20"><ContactsList contacts={application.contacts} /></div>

        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{application.notes || "No notes yet."}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Application timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {application.activityLogs.length === 0 ? (
            <p className="text-sm text-slate-500">No activity yet.</p>
          ) : (
            <ol className="ml-2 space-y-3 border-l border-line pl-4">
              {application.activityLogs.map((entry) => (
                <li key={entry.id} className="relative rounded-lg border border-line p-3 before:absolute before:-left-[21px] before:top-4 before:size-2 before:rounded-full before:bg-accent">
                  <p className="text-sm font-medium text-slate-900">{entry.type.replaceAll("_", " ")}</p>
                  <p className="text-sm text-slate-600">{entry.description}</p>
                  <p className="text-xs text-slate-500">{formatDate(entry.createdAt)}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
