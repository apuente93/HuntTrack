import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { db } from "@/lib/db";
import { isSeniorEngineeringTitle, locationReviewRank } from "@/lib/discovery-shortlist";
import { addBoard, refreshBoard } from "./actions";

export const dynamic = "force-dynamic";

export default async function DiscoveryPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const showAll = (await searchParams).view === "all";
  const [boards, openPostings] = await Promise.all([
    db.companyBoard.findMany({ orderBy: { company: "asc" } }),
    db.jobPosting.findMany({
      where: { available: true },
      orderBy: [{ firstSeenAt: "desc" }, { id: "desc" }],
      select: { id: true, title: true, applicationUrl: true, location: true, board: { select: { company: true } } }
    })
  ]);
  const shortlist = openPostings.filter((job) => isSeniorEngineeringTitle(job.title));
  shortlist.sort((a, b) => locationReviewRank(b.location) - locationReviewRank(a.location));
  const results = showAll ? openPostings : shortlist;
  const postings = results.slice(0, 100);

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <Link href="/discovery" className="text-sm text-blue-700 underline">Back to LinkedIn and Indeed search</Link>
        <h1 className="text-3xl font-bold tracking-tight">Supplemental employer boards</h1>
      </header>

      <Card>
        <CardHeader><CardTitle>Company boards</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <form action={addBoard} className="grid gap-3 sm:grid-cols-4">
            <Input name="company" placeholder="Company" aria-label="Company" required maxLength={120} />
            <Select name="provider" aria-label="Job board provider">
              <option value="greenhouse">Greenhouse</option>
              <option value="ashby">Ashby</option>
              <option value="lever">Lever</option>
            </Select>
            <Input name="boardKey" placeholder="Board identifier" aria-label="Board identifier" required />
            <Button type="submit">Add board</Button>
          </form>
          {boards.length === 0 && <p className="text-sm text-slate-600">Add a company board to look up its published roles.</p>}
          {boards.map((board) => (
            <div key={board.id} className="flex items-center justify-between gap-3 border-t pt-3">
              <div>
                <p className="font-medium">{board.company}</p>
                <p className="text-sm text-slate-600">{board.provider} / {board.boardKey}</p>
                {board.lastError && <p className="text-sm text-red-700">{board.lastError}</p>}
                {board.lastSuccessAt && <p className="text-xs text-slate-600">Last refreshed {board.lastSuccessAt.toLocaleString()}</p>}
              </div>
              <form action={refreshBoard.bind(null, board.id)}><Button variant="outline" type="submit">Refresh</Button></form>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{showAll ? "All open postings" : "Senior engineering leads"}</CardTitle>
          <nav aria-label="Posting views" className="mt-3 flex flex-wrap gap-4 text-sm">
            <Link href="/discovery/employers" aria-current={showAll ? undefined : "page"} className="text-blue-700 underline">Title shortlist ({shortlist.length})</Link>
            <Link href="/discovery/employers?view=all" aria-current={showAll ? "page" : undefined} className="text-blue-700 underline">All open postings ({openPostings.length})</Link>
          </nav>
          {!showAll && <p className="text-sm text-slate-600">Location, compensation, and qualifications still need verification.</p>}
        </CardHeader>
        <CardContent>
          {postings.length === 0 && <p className="text-sm text-slate-600">{showAll ? "Refresh a board to import postings." : "No open titles matched the shortlist."}</p>}
          <ul className="divide-y divide-slate-200">
            {postings.map((job) => (
              <li key={job.id} className="py-3">
                <a href={job.applicationUrl} target="_blank" rel="noreferrer" className="font-medium text-blue-700 underline">{job.title}</a>
                <p className="text-sm text-slate-600">{job.board.company} · {job.location || "Location unspecified"}</p>
              </li>
            ))}
          </ul>
          {results.length > postings.length && <p className="pt-3 text-sm text-slate-600">Showing {postings.length} of {results.length} postings.</p>}
        </CardContent>
      </Card>
    </main>
  );
}
