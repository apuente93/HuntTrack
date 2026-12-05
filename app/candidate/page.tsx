import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/lib/db";
import { reviewFact } from "./actions";

export const dynamic = "force-dynamic";

export default async function CandidatePage() {
  const sources = await db.resumeSource.findMany({
    orderBy: [{ importedAt: "desc" }, { filename: "asc" }],
    include: { facts: { orderBy: [{ category: "asc" }, { id: "asc" }] } }
  });

  const facts = sources.flatMap((source) => source.facts);
  const approvedCount = facts.filter((fact) => fact.approvedAt).length;

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <Link href="/" className="text-sm text-blue-700 underline">Back to applications</Link>
        <h1 className="text-3xl font-bold tracking-tight">Candidate profile</h1>
        <p className="text-sm text-slate-600">{approvedCount} of {facts.length} facts approved for future applications.</p>
      </header>
      {sources.length === 0 && <p>No résumé evidence has been imported.</p>}
      {sources.map((source) => (
        <section key={source.id} className="space-y-3">
          <h2 className="text-xl font-semibold">{source.filename}</h2>
          {source.facts.map((fact) => {
            const approved = fact.approvedAt !== null;
            const wording = fact.approvedWording ?? fact.originalWording;

            return (
              <article key={fact.id} className="space-y-3 rounded-xl border bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{fact.category}</h3>
                  <span className="text-sm text-slate-600">{approved ? "Approved" : "Needs review"}</span>
                </div>
                {approved && <p className="text-sm text-slate-700">{wording}</p>}
                <details key={fact.updatedAt.toISOString()} open={!approved}>
                  <summary className="w-fit cursor-pointer rounded text-sm font-medium text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4">
                    {approved ? "Edit or revoke approval" : "Review wording"}
                  </summary>
                  {wording !== fact.originalWording && (
                    <blockquote className="mt-3 border-l-2 pl-3 text-sm text-slate-600">
                      <span className="block font-medium">Original résumé wording</span>
                      {fact.originalWording}
                    </blockquote>
                  )}
                  <form action={reviewFact.bind(null, fact.id)} className="mt-3 space-y-2">
                    <label htmlFor={fact.id} className="text-sm font-medium">{approved ? "Approved wording" : "Wording to approve"}</label>
                    <Textarea id={fact.id} name="wording" maxLength={2000} defaultValue={wording} required />
                    <div className="flex flex-wrap gap-2">
                      <Button name="review" value="approve" type="submit" size="sm">{approved ? "Save approved wording" : "Approve wording"}</Button>
                      {approved && <Button name="review" value="revoke" type="submit" variant="outline" size="sm" formNoValidate>Revoke approval</Button>}
                    </div>
                  </form>
                </details>
              </article>
            );
          })}
        </section>
      ))}
    </main>
  );
}
