import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ArrowUpRight, Inbox, Search } from "lucide-react";
import { SavedDiscoveryFilter } from "@/components/workspace/saved-discovery-filter";
import { PageHeading } from "@/components/workspace/page-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { screenBoardLead } from "@/lib/board-leads";
import { matchEvidence } from "@/lib/evidence-match";
import { db } from "@/lib/db";
import { prepareLeadApplication } from "./actions";
import { JobBoardSearch } from "@/components/dashboard/job-board-search";
import { AlertForm } from "./alert-form";
import { LeadForm } from "./lead-form";

type Params = Record<string, string | string[] | undefined>;
export default async function BoardInbox({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const param = (key: string) => typeof params[key] === "string" ? params[key] : "";
  const q = param("q").trim().slice(0, 150);
  const source = param("source");
  const details = param("details");
  const order = param("order");
  const savedQuery = new URLSearchParams(Object.entries({ q, source, details, order }).filter(([, value]) => value)).toString();
  const filters: Prisma.BoardLeadWhereInput = {
    ...(q ? { OR: [{ title: { contains: q } }, { company: { contains: q } }, { location: { contains: q } }] } : {}),
    ...(source ? { source } : {}),
    ...(details === "needed" ? { description: "" } : details === "available" ? { description: { not: "" } } : {})
  };
  const orderBy: Prisma.BoardLeadOrderByWithRelationInput[] = order === "posted"
    ? [{ postedAt: { sort: "desc", nulls: "last" } }, { importedAt: "desc" }]
    : [{ importedAt: "desc" }];
  const [leads, count, sources, approved] = await Promise.all([
    db.boardLead.findMany({ where: filters, orderBy, take: 100, select: { id: true, title: true, company: true, location: true, source: true, description: true } }),
    db.boardLead.count({ where: filters }),
    db.boardLead.findMany({ distinct: ["source"], select: { source: true }, orderBy: { source: "asc" } }),
    db.candidateFact.findMany({ where: { approvedAt: { not: null } }, select: { approvedWording: true } })
  ]);
  const requested = param("lead");
  const lead = requested ? await db.boardLead.findFirst({ where: { AND: [filters, { id: requested }] } }) : leads.length ? await db.boardLead.findUnique({ where: { id: leads[0].id } }) : null;
  const evidence = approved.flatMap(fact => fact.approvedWording ? [fact.approvedWording] : []);
  const matches = lead ? matchEvidence(lead.description, evidence) : [];
  const application = lead && await db.jobApplication.findFirst({ where: { jobUrl: lead.listingUrl }, select: { id: true, status: true, workType: true, contacts: { select: { id: true, name: true, contactType: true } } } });
  const link = (id: string) => ({ pathname: "/discovery" as const, query: { ...(q && { q }), ...(source && { source }), ...(details && { details }), ...(order && { order }), lead: id }, hash: "posting" });
  return <main className="space-y-4">
    <PageHeading index="01 / Intake" title="Discovery" description="Review leads from job alerts, check posting evidence, and prepare the applications you want to send." actions={<a href="#add-lead" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm hover:bg-elevated">Add a lead</a>} />
    <form aria-label="Discovery filters" action="/discovery" className="grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto_auto]">
      <Input name="q" aria-label="Search leads" placeholder="Search title, company, or location" defaultValue={q} />
      <Select name="source" aria-label="Lead source" defaultValue={source}><option value="">All sources</option>{sources.map(item => <option key={item.source}>{item.source}</option>)}</Select>
      <Select name="details" aria-label="Description availability" defaultValue={details}><option value="">Any detail status</option><option value="available">Description available</option><option value="needed">Description needed</option></Select>
      <Select name="order" aria-label="Sort leads" defaultValue={order}><option value="">Newest imported</option><option value="posted">Newest posted</option></Select>
      <Button type="submit"><Search size={15} /> Filter</Button><Link href="/discovery" className="self-center px-3 text-sm text-muted hover:text-foreground">Reset</Link>
    </form>
    <SavedDiscoveryFilter query={savedQuery} />
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.4fr)]">
      <section aria-label="Lead inbox" className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
        <p className="ht-label border-b border-line p-4">{count > leads.length ? `Showing ${leads.length} of ${count}` : count} {count === 1 ? "lead" : "leads"}</p>
        {leads.length ? <ul className="max-h-[320px] divide-y divide-line overflow-y-auto lg:max-h-[68vh]">
          {leads.map(item => <li key={item.id}><Link href={link(item.id)} aria-current={lead?.id === item.id ? "true" : undefined} className={`block border-l-2 px-3 py-3 hover:bg-elevated ${lead?.id === item.id ? "border-accent bg-accent-soft" : "border-transparent"}`}>
            <h2 className="font-medium [overflow-wrap:anywhere]">{item.title || "Job title pending"}</h2>
            <p className="mt-1 text-xs text-secondary">{[item.company, item.location].filter(Boolean).join(" · ") || "Company and location unverified"}</p>
            <p className="mt-2 flex flex-wrap gap-x-2 text-xs text-muted"><span>{item.source}</span><span className={item.description ? "text-info" : "text-warning"}>{item.description ? "Description available" : "Description needed"}</span></p>
          </Link></li>)}
        </ul> : <div className="p-5 text-muted"><Inbox size={20} /><p className="mt-2">No leads match this view.</p></div>}
      </section>
      <section id="posting" aria-label="Selected posting" className="min-w-0 scroll-mt-20 rounded-xl border border-line bg-surface">
        {!lead ? <p className="p-5 text-muted">Select a lead to review its posting and evidence.</p> : <>
          <header className="ht-bench border-b border-line p-5">
            <p className="ht-label">{lead.source} / Posting</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{lead.title || "Job title pending"}</h2>
            <p className="mt-1 text-sm text-secondary">{[lead.company, lead.location].filter(Boolean).join(" · ") || "Company and location unverified"}</p>
          </header>
          <div className="space-y-4 p-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="ht-label">Posted</dt><dd className="mt-1">{lead.postedAt ? (lead.postedAtEstimated ? "Approx. " : "") + lead.postedAt.toISOString().slice(0, 10) : "Unknown"}</dd></div><div><dt className="ht-label">Published pay</dt><dd className="mt-1">{lead.compensation || (lead.baseSalaryMax ? `Up to ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(lead.baseSalaryMax)} base` : "Not recorded")}</dd></div><div><dt className="ht-label">Location criteria</dt><dd className="mt-1">{({ COLORADO_REMOTE: "Colorado remote", NEAR_BOULDER: "Near Boulder", INELIGIBLE: "Outside criteria" } as Record<string, string>)[lead.eligibility] || "Not verified"}</dd></div><div><dt className="ht-label">Application</dt><dd className="mt-1">{application ? application.status.replaceAll("_", " ") : "Not drafted"}</dd></div></dl>
            <div className="flex flex-wrap gap-3 text-sm text-info">
              {lead.listingUrl.startsWith("https://") && <a href={lead.listingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">Original listing <ArrowUpRight size={13} /></a>}
              {lead.applyUrl && <a href={lead.applyUrl} target="_blank" rel="noreferrer" className="hover:underline">Employer application</a>}
              {lead.detailsUrl && lead.detailsUrl !== lead.listingUrl && <a href={lead.detailsUrl} target="_blank" rel="noreferrer" className="hover:underline">Posting details source</a>}
            </div>
            {application ? <Link href={`/applications/${application.id}`} className="inline-flex rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-ink">Open application</Link> : lead.title && lead.company && lead.listingUrl.startsWith("https://") && <form action={prepareLeadApplication.bind(null, lead.id)}><Button type="submit">Prepare application draft</Button></form>}
            {lead.listingUrl.startsWith("https://") && <details className="rounded-lg border border-line p-3"><summary>Edit posting details</summary><div className="mt-3"><LeadForm lead={{ ...lead, postedAt: lead.postedAtEstimated ? "" : lead.postedAt?.toISOString().slice(0, 10) ?? "" }} /></div></details>}
            <details className="rounded-lg border border-line p-3"><summary>Résumé evidence {matches.length ? ` · ${matches.filter(match => match.evidence).length} of ${matches.length} matched` : ""}</summary>
              <p className="mt-2 text-xs text-muted">Coverage checks recognized terms against approved résumé wording. It is not a hiring or eligibility score and does not block preparation.</p>
              {matches.length ? <ul className="mt-3 space-y-2 text-sm text-secondary">{matches.map(match => <li key={match.skill}><strong className="text-foreground">{match.skill}</strong> {match.evidence || "No approved evidence matched."}</li>)}</ul> : <p className="mt-2 text-sm text-muted">No evidence comparison is available.</p>}
            </details>
            {application && application.contacts.length > 0 && <details className="rounded-lg border border-line p-3"><summary>Application contacts</summary><ul className="mt-2 space-y-1 text-sm text-secondary">{application.contacts.map(contact => <li key={contact.id}>{contact.name} · {contact.contactType.replaceAll("_", " ")}</li>)}</ul></details>}
            <section className="border-t border-line pt-4"><h3 className="font-semibold">Job description</h3>
              {lead.description ? <><p className="mt-1 text-xs text-muted">{lead.source === "LinkedIn alert" ? "Included from your alert" : screenBoardLead(lead)}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-secondary [overflow-wrap:anywhere]">{lead.description}</p></> : <p className="mt-2 text-sm text-warning">Description needed. Open the listing or add the description above.</p>}
            </section>
          </div>
        </>}
      </section>
    </div>
    <section id="add-lead" aria-label="Add discovery leads" className="scroll-mt-20 space-y-2 rounded-xl border border-line bg-surface p-4">
      <h2 className="font-semibold">Add leads</h2>
      <details id="search-boards" className="scroll-mt-20 rounded-lg border border-line p-3"><summary>Search LinkedIn and Indeed</summary><div className="mt-3"><JobBoardSearch /></div></details>
      <details className="rounded-lg border border-line p-3"><summary>Import LinkedIn alerts</summary><div className="mt-3"><AlertForm /></div></details>
      <details className="rounded-lg border border-line p-3"><summary>Paste a job description or link</summary><div className="mt-3"><LeadForm /></div></details>
      <Link href="/discovery/employers" className="inline-block text-sm text-info hover:underline">Manage supplemental employer boards</Link>
    </section>
  </main>;
}
