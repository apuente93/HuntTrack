import Link from "next/link";
import { PageHeading } from "@/components/workspace/page-heading";
import { Panel } from "@/components/workspace/panel";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export default async function Interviews() {
  const records = await db.jobApplication.findMany({ where: { status: { in: ["INTERVIEWING", "OFFER"] } }, orderBy: { updatedAt: "desc" }, select: { id: true, status: true, company: true, roleTitle: true, followUpDate: true } });
  return <main className="space-y-4"><PageHeading index="05 / Pipeline" title="Interviews" description="See applications marked Interviewing or Offer and any recorded follow-up dates." />
    <div className="grid items-start gap-4 md:grid-cols-2">
      {(["INTERVIEWING", "OFFER"] as const).map(stage => {
        const items = records.filter(rec => rec.status === stage);
        return <Panel key={stage} title={stage === "INTERVIEWING" ? "Interviewing" : "Offers"} label={`${items.length} applications`}>
          {items.length ? <ul className="space-y-2">{items.map(item => <li key={item.id}><Link href={`/applications/${item.id}`} className="block rounded-lg border border-line p-3 hover:bg-elevated"><strong className="font-medium">{item.roleTitle}</strong><span className="block text-sm text-muted">{item.company} · {item.followUpDate ? `Follow-up ${formatDate(item.followUpDate)}` : "No follow-up saved"}</span></Link></li>)}</ul> : <p className="text-sm text-muted">No applications in this stage.</p>}
        </Panel>;
      })}
    </div>
  </main>;
}
