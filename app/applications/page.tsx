import Link from "next/link";
import { PageHeading } from "@/components/workspace/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { applicationStatuses, priorityLevels, workTypes } from "@/lib/constants";
import { ApplicationsTable } from "@/components/dashboard/applications-table";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { listApplications, listDistinctSources } from "@/lib/application-data";

export const dynamic = "force-dynamic";

type Params = { [key: string]: string | string[] | undefined };

function getString(params: Params, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function ApplicationsPage({ searchParams }: { searchParams?: Promise<Params> }) {
  const resolved = (await searchParams) || {};

  const valid = (key: string, values: readonly string[]) => {
    const value = getString(resolved, key) || "";
    return values.includes(value) ? value : "";
  };
  const filters = {
    search: getString(resolved, "search") || "",
    status: valid("status", applicationStatuses),
    priority: valid("priority", priorityLevels),
    source: getString(resolved, "source") || "",
    workType: valid("workType", workTypes),
    sort: getString(resolved, "sort") || "updated_desc"
  };

  const [applications, sources] = await Promise.all([listApplications(filters), listDistinctSources()]);

  return (
    <main className="space-y-5">
      <PageHeading index="02 / Tracker" title="Applications" description="Track active roles, outreach, and next steps in one place." actions={<Link href="/applications/new" className={buttonVariants()}>New application</Link>} />
      <FilterBar
        search={filters.search}
        status={filters.status}
        priority={filters.priority}
        source={filters.source}
        workType={filters.workType}
        sort={filters.sort}
        sources={sources}
      />

      <p className="ht-label" aria-live="polite">{applications.length} matching applications</p>
      <ApplicationsTable applications={applications} />
    </main>
  );
}
