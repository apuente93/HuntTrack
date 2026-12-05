import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { screenBoardLead } from "@/lib/board-leads";
import { matchEvidence } from "@/lib/evidence-match";
import { db } from "@/lib/db";
import { prepareLeadApplication } from "./actions";
import { JobBoardSearch } from "@/components/dashboard/job-board-search";
import { AlertForm } from "./alert-form";
import { LeadForm } from "./lead-form";

export default async function BoardInbox() {
  const [leads, approved] = await Promise.all([
    db.boardLead.findMany({ orderBy: { importedAt: "desc" }, take: 100 }),
    db.candidateFact.findMany({ where: { approvedAt: { not: null } }, select: { approvedWording: true } })
  ]);
  const evidence = approved.flatMap((fact) => fact.approvedWording ? [fact.approvedWording] : []);
  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <Link href="/" className="text-sm text-blue-700 underline">Back to applications</Link>
        <h1 className="text-3xl font-bold tracking-tight">Job discovery</h1>
      </header>
      <Card>
        <CardHeader><CardTitle>Search LinkedIn and Indeed</CardTitle></CardHeader>
        <CardContent><JobBoardSearch /></CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Import LinkedIn alerts</CardTitle>
          <p className="text-sm text-slate-600">Add job links from the alerts you already receive. Only job records are saved.</p>
        </CardHeader>
        <CardContent><AlertForm /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Review a job you found</CardTitle><p className="text-sm text-slate-600">Paste a description, an application link, or both. Other fields are optional.</p></CardHeader>
        <CardContent><LeadForm /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Job review inbox</CardTitle></CardHeader>
        <CardContent>
          {leads.length === 0 && <p className="text-sm text-slate-600">No jobs have been added for review.</p>}
          <ul className="divide-y divide-slate-200">
            {leads.map((lead) => {
              const matches = matchEvidence(lead.description, evidence);
              const hasLink = lead.listingUrl.startsWith("https://");
              return (
                <li key={lead.id} className="space-y-1 py-3">
                  <h3 className="font-medium">{lead.title || "Job title pending"}</h3>
                  <p className="text-sm text-slate-700">{[lead.company, lead.location, lead.source].filter(Boolean).join(" · ")}</p>
                  <p className="text-sm text-slate-700">{lead.description ? lead.source === "LinkedIn alert" ? "Included from your alert" : screenBoardLead(lead) : "Job description needed"} · {lead.postedAt ? (lead.postedAtEstimated ? "Approx. " : "") + lead.postedAt.toISOString().slice(0, 10) : "Posting date unknown"}</p>
                  {lead.compensation && <p className="text-sm text-slate-700"><span className="font-medium">Published pay:</span> {lead.compensation}</p>}
                  {lead.detailsUrl && lead.detailsUrl !== lead.listingUrl && <p className="text-sm"><a href={lead.detailsUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">Posting details source</a></p>}
                  {matches.length > 0 && <details className="text-sm text-slate-700">
                    <summary className="cursor-pointer">Compare with approved résumé evidence</summary>
                    <ul className="mt-2 space-y-1">
                      {matches.map((match) => (
                        <li key={match.skill}><strong>{match.skill}</strong> {match.evidence ?? "Check this requirement."}</li>
                      ))}
                    </ul>
                  </details>}
                  {hasLink && <a href={lead.listingUrl} target="_blank" rel="noreferrer" className="inline-block text-sm text-blue-700 underline">Open original listing</a>}
                  {lead.applyUrl && <a href={lead.applyUrl} target="_blank" rel="noreferrer" className="ml-3 inline-block text-sm text-blue-700 underline">Open employer application</a>}
                  {hasLink && <details className="text-sm text-slate-700">
                    <summary className="cursor-pointer">Add or edit description and employer link</summary>
                    <div className="mt-3"><LeadForm lead={{ ...lead, postedAt: lead.postedAtEstimated ? "" : lead.postedAt?.toISOString().slice(0, 10) ?? "" }} /></div>
                  </details>}
                  {hasLink && lead.title && lead.company && <form action={prepareLeadApplication.bind(null, lead.id)} className="pt-1">
                    <Button type="submit" size="sm" variant="outline">Prepare application draft</Button>
                  </form>}
                  {lead.description && <details className="text-sm text-slate-600">
                    <summary className="cursor-pointer">Job description</summary>
                    <p className="mt-2 whitespace-pre-wrap break-words">{lead.description}</p>
                  </details>}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
      <Link href="/discovery/employers" className="inline-block text-sm text-slate-600 underline">Manage supplemental employer boards</Link>
    </main>
  );
}
