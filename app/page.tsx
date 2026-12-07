import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDownRight, ArrowRight, BriefcaseBusiness, Compass, Send, Target, Trophy } from "lucide-react";
import { SubmissionActivity } from "@/components/workspace/submission-activity";
import { PageHeading } from "@/components/workspace/page-heading";
import { StatusBadge } from "@/components/applications/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { getDashboardStats, getFollowUpBuckets } from "@/lib/application-data";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Overview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["search", "status", "priority", "workType", "source", "sort"]) {
    const value = params[key];
    if (typeof value === "string" && value) query.set(key, value);
  }
  if (query.size) redirect(`/applications?${query}`);
  const now = new Date();
  const [stats, followUps, leads, recent, drafts, recentReceipts] = await Promise.all([
    getDashboardStats(),
    getFollowUpBuckets(),
    db.boardLead.count(),
    db.jobApplication.findMany({ orderBy: { updatedAt: "desc" }, take: 6, select: { id: true, company: true, roleTitle: true, status: true, updatedAt: true } }),
    db.applicationResume.count({ where: { approvedAt: null, submittedAt: null } }),
    db.applicationSubmission.findMany({ where: { submittedAt: { gte: new Date(now.getTime() - 8 * 86_400_000), lte: now } }, select: { submittedAt: true } })
  ]);
  const metrics = [
    { label: "Discovery leads", value: leads, icon: Compass, href: "/discovery" },
    { label: "Applications", value: stats.total, icon: BriefcaseBusiness, href: "/applications" },
    { label: "Applied", value: stats.applied, icon: Send, href: "/applications?status=APPLIED" },
    { label: "Interviewing", value: stats.interviewing, icon: Target, href: "/interviews" },
    { label: "Offers", value: stats.offers, icon: Trophy, href: "/applications?status=OFFER" },
  ] as const;
  const attention = [
    { label: "Overdue", items: followUps.overdue, color: "text-critical" },
    { label: "Due today", items: followUps.dueToday, color: "text-warning" },
    { label: "Next seven days", items: followUps.upcoming, color: "text-info" }
  ].filter(group => group.items.length);
  return <main className="space-y-5">
    <PageHeading index="00 / Workspace" title="Search overview" description="Your live pipeline, résumé reviews, and follow-ups in one place." actions={<Link href="/discovery" className={buttonVariants()}>Open Discovery <ArrowRight size={15} /></Link>} />
    <section aria-label="Pipeline metrics" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 xl:grid-cols-5">
      {metrics.map(({ label, value, icon: Icon, href }) => <Link href={href} key={label} className="group min-w-0 bg-surface p-4 transition-colors hover:bg-elevated">
        <div className="flex items-center justify-between gap-1 text-muted"><Icon size={16} /><ArrowDownRight size={14} className="group-hover:text-accent" /></div>
        <p className="mt-3 font-mono text-3xl tracking-tighter">{value}</p><p className="mt-1 text-xs text-secondary">{label}</p>
      </Link>)}
    </section>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-4">
          <div><p className="ht-label">Tracker</p><h2 className="mt-1 font-semibold">Recent applications</h2></div>
          <Link href="/applications" className="flex items-center gap-1 text-xs text-accent hover:underline">All applications <ArrowRight size={13} /></Link>
        </div>
        {recent.length ? <ul className="divide-y divide-line">{recent.map(app => <li key={app.id}><Link href={`/applications/${app.id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-elevated">
          <div className="min-w-0"><p className="truncate font-medium">{app.roleTitle}</p><p className="mt-0.5 text-xs text-muted">{app.company}</p></div>
          <div className="flex shrink-0 items-center gap-4"><StatusBadge status={app.status} /><time className="hidden font-mono text-xs text-muted sm:block" dateTime={app.updatedAt.toISOString()}>{formatDate(app.updatedAt)}</time></div>
        </Link></li>)}</ul> : <p className="p-5 text-sm text-muted">No applications yet. Add one manually or prepare a lead in Discovery.</p>}
      </section>
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="ht-bench border-b border-line p-4"><p className="ht-label">Review queue</p><h2 className="mt-1 font-semibold">Needs attention</h2></div>
        <Link href="/studio" className="flex items-center justify-between gap-4 border-b border-line p-4 hover:bg-elevated"><span>Résumé drafts to review</span><span className="font-mono text-accent">{drafts}</span></Link>
        {attention.length ? attention.map(group => <div key={group.label} className="border-b border-line px-4 py-3 last:border-0">
          <h3 className={`text-xs font-medium ${group.color}`}>{group.label}{group.label === "Overdue" ? ` · ${stats.overdueCount}` : ""}</h3>
          <ul className="mt-2 space-y-2">{group.items.map(app => <li key={app.id}><Link href={`/applications/${app.id}`} className="flex justify-between gap-3 text-sm hover:underline"><span className="truncate">{app.company} · {app.roleTitle}</span><span className="shrink-0 font-mono text-xs text-muted">{formatDate(app.followUpDate)}</span></Link></li>)}</ul>
        </div>) : <p className="px-4 py-4 text-sm text-muted">No follow-ups due in the next seven days.</p>}
      </section>
    </div>
    <SubmissionActivity dates={recentReceipts.map(receipt => receipt.submittedAt)} now={now} />
  </main>;
}
