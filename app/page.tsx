import Link from "next/link";
import { BriefcaseBusiness, Clock3, Handshake, Send, Trophy } from "lucide-react";
import { ApplicationsTable } from "@/components/dashboard/applications-table";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { FollowUpSection } from "@/components/dashboard/follow-up-section";
import { SummaryStatCard } from "@/components/dashboard/summary-stat-card";
import { getDashboardStats, getFollowUpBuckets, listApplications, listDistinctSources } from "@/lib/application-data";

type Params = { [key: string]: string | string[] | undefined };

function getString(params: Params, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function DashboardPage({ searchParams }: { searchParams?: Promise<Params> }) {
  const resolved = (await searchParams) || {};

  const filters = {
    search: getString(resolved, "search") || "",
    status: getString(resolved, "status") || "",
    priority: getString(resolved, "priority") || "",
    source: getString(resolved, "source") || "",
    workType: getString(resolved, "workType") || "",
    sort: getString(resolved, "sort") || "updated_desc"
  };

  const [applications, stats, followUps, sources] = await Promise.all([
    listApplications(filters),
    getDashboardStats(),
    getFollowUpBuckets(),
    listDistinctSources()
  ]);

  return (
    <main className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">HuntTrack</h1>
          <p className="mt-1 text-sm text-slate-600">CandidateOS: track applications, outreach, and follow-ups in one place.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/outcomes" className="text-sm font-medium text-blue-700 underline">Application outcomes</Link>
          <Link href="/candidate" className="text-sm font-medium text-blue-700 underline">Candidate profile</Link>
          <Link href="/discovery" className="text-sm font-medium text-blue-700 underline">Find jobs</Link>
          <Link href="/applications/new" className="inline-flex h-10 items-center rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800">Add Application</Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryStatCard label="Total Applications" value={stats.total} icon={BriefcaseBusiness} />
        <SummaryStatCard label="Applied" value={stats.applied} icon={Send} />
        <SummaryStatCard label="Interviewing" value={stats.interviewing} icon={Handshake} />
        <SummaryStatCard label="Offers" value={stats.offers} icon={Trophy} />
        <SummaryStatCard label="Overdue Follow-ups" value={stats.overdueCount} icon={Clock3} />
      </section>

      <FilterBar
        search={filters.search}
        status={filters.status}
        priority={filters.priority}
        source={filters.source}
        workType={filters.workType}
        sort={filters.sort}
        sources={sources}
      />

      <FollowUpSection
        groups={[
          { title: "Overdue", items: followUps.overdue },
          { title: "Due Today", items: followUps.dueToday },
          { title: "Next 7 Days", items: followUps.upcoming }
        ]}
      />

      <ApplicationsTable applications={applications} />
    </main>
  );
}
