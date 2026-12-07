import { applicationStatuses, priorityLevels, workTypes, sortOptions } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function FilterBar({
  search,
  status,
  priority,
  source,
  workType,
  sort,
  sources
}: {
  search?: string;
  status?: string;
  priority?: string;
  source?: string;
  workType?: string;
  sort?: string;
  sources: string[];
}) {
  return (
    <form action="/applications" aria-label="Application filters" className="grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      <Input name="search" aria-label="Search applications" placeholder="Company, role, or contact" defaultValue={search} className="sm:col-span-2" />

      <Select aria-label="status" name="status" defaultValue={status || ""}>
        <option value="">All status</option>
        {applicationStatuses.map((value) => (
          <option key={value} value={value}>
            {value.replaceAll("_", " ")}
          </option>
        ))}
      </Select>

      <Select aria-label="priority" name="priority" defaultValue={priority || ""}>
        <option value="">All priority</option>
        {priorityLevels.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </Select>

      <Select aria-label="source" name="source" defaultValue={source || ""}>
        <option value="">All sources</option>
        {sources.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </Select>

      <Select aria-label="Work type" name="workType" defaultValue={workType || ""}>
        <option value="">All work types</option>
        {workTypes.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </Select>

      <div className="flex gap-2 sm:col-span-2 lg:col-span-2 xl:col-span-3">
        <Select aria-label="Sort applications" name="sort" defaultValue={sort || "updated_desc"}>
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Button type="submit">Apply</Button>
        <a href="/applications" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50">Reset</a>
      </div>
    </form>
  );
}
