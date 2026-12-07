import Link from "next/link";
import { PageHeading } from "@/components/workspace/page-heading";
import { Panel } from "@/components/workspace/panel";
import { StatusBadge } from "@/components/applications/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { matchEvidence } from "@/lib/evidence-match";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Studio({ searchParams }: { searchParams: Promise<{ application?: string }> }) {
  const { application } = await searchParams;
  const [packets, sources] = await Promise.all([
    db.applicationResume.findMany({ orderBy: { createdAt: "desc" }, select: { applicationId: true, filename: true, approvedAt: true, submittedAt: true, sha256: true, application: { select: { company: true, roleTitle: true, status: true, jobUrl: true } } } }),
    db.resumeSource.findMany({ orderBy: { importedAt: "desc" }, select: { id: true, filename: true, _count: { select: { facts: true } } } })
  ]);
  const packet = packets.find(p => p.applicationId === application) ?? packets[0];
  const posting = packet?.application.jobUrl ? await db.boardLead.findUnique({ where: { listingUrl: packet.application.jobUrl }, select: { description: true } }) : null;
  const facts = posting?.description ? await db.candidateFact.findMany({ where: { approvedAt: { not: null } }, select: { approvedWording: true } }) : [];
  const matches = matchEvidence(posting?.description ?? "", facts.flatMap(x => x.approvedWording ? [x.approvedWording] : []));
  const state = (p: typeof packet) => p.submittedAt ? "Submitted" : p.approvedAt ? "Approved" : "Needs review";
  return <main className="space-y-4">
    <PageHeading index="03 / Documents" title="Résumé Studio" description="Preview the exact job-specific PDF and check its review status before moving to submission." actions={<Link href="/candidate" className={buttonVariants({ variant: "outline" })}>Candidate evidence</Link>} />
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.7fr)]">
      <div className="space-y-4">
        <Panel title="Application PDFs" label={`${packets.length} saved versions`}>
          {packets.length ? <ul className="max-h-[52vh] space-y-1 overflow-y-auto">{packets.map(p => <li key={p.applicationId}><Link href={`/studio?application=${p.applicationId}#resume-preview`} aria-current={packet?.applicationId === p.applicationId ? "true" : undefined} className={`block rounded-lg px-3 py-2 hover:bg-elevated ${packet?.applicationId === p.applicationId ? "bg-accent-soft" : ""}`}><span className="block font-medium">{p.application.company}</span><span className="block text-xs text-muted">{p.application.roleTitle} · {state(p)}</span></Link></li>)}</ul> : <p className="text-sm text-muted">No application PDFs yet. Prepare an application from Discovery, or tailor a saved application.</p>}
        </Panel>
        {packet && <Panel title="Posting and evidence" label="Review context">
          <p className="text-sm text-muted">Use the saved requirements and approved facts to review the exact PDF. A term match is not a claim-by-claim validation.</p>
          {posting?.description ? <details className="rounded-lg border border-line p-3"><summary>Saved job description</summary><p className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-sm text-secondary [overflow-wrap:anywhere]">{posting.description}</p></details> : <p className="text-sm text-muted">No saved description is linked to this application.</p>}
          {matches.length > 0 && <ul className="space-y-2 text-sm">{matches.map(match => <li key={match.skill}><strong>{match.skill}</strong><p className={match.evidence ? "text-secondary" : "text-warning"}>{match.evidence ?? "No approved evidence matched."}</p></li>)}</ul>}
        </Panel>}
        <Panel title="Source résumés" label="Candidate evidence">{sources.length ? <ul className="space-y-2">{sources.map(s => <li key={s.id}><p className="break-words text-sm">{s.filename}</p><p className="text-xs text-muted">{s._count.facts} extracted facts</p></li>)}</ul> : <p className="text-sm text-muted">No source résumés imported.</p>}</Panel>
      </div>
      <section id="resume-preview" className="min-w-0 scroll-mt-20">
        <Panel title={packet?.filename ?? "PDF preview"} label={packet ? state(packet) : undefined}>
          {packet ? <><div className="flex flex-wrap items-center gap-3"><StatusBadge status={packet.application.status} /><Link href={`/applications/${packet.applicationId}`} className="text-sm text-info hover:underline">Open application and review controls</Link><a href={`/applications/${packet.applicationId}/resume`} target="_blank" rel="noreferrer" className="text-sm text-info hover:underline">Open exact PDF</a><a href={`/applications/${packet.applicationId}/resume`} download={packet.filename} className="text-sm text-info hover:underline">Download PDF</a></div><iframe title={packet.filename} src={`/applications/${packet.applicationId}/resume`} className="ht-bench h-[65vh] min-h-[360px] w-full rounded-lg border border-line" /><p className="break-all font-mono text-xs text-muted">SHA-256: {packet.sha256}</p></> : <p className="text-sm text-muted">An exact preview will appear here once a PDF is saved.</p>}
        </Panel>
      </section>
    </div>
  </main>;
}
