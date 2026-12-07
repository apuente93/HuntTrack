import Link from "next/link";
import { PageHeading } from "@/components/workspace/page-heading";
import { Panel } from "@/components/workspace/panel";
import { FollowUpSection } from "@/components/dashboard/follow-up-section";
import { getFollowUpBuckets } from "@/lib/application-data";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export default async function Attention() {
  const [followUps, review, needsDescription] = await Promise.all([
    getFollowUpBuckets(),
    db.applicationResume.count({ where: { approvedAt: null, submittedAt: null } }),
    db.boardLead.count({ where: { description: "" } })
  ]);
  return <main className="space-y-4"><PageHeading index="08 / Review queue" title="Needs attention" description="Review generated résumés, fill in missing posting details, and catch up on application follow-ups." />
    <div className="grid gap-3 sm:grid-cols-2">
      <Panel title="Résumé reviews" label="Waiting for approval"><p className="font-mono text-2xl">{review}</p><Link href="/studio" className="text-sm text-info hover:underline">Open Résumé Studio</Link></Panel>
      <Panel title="Missing job descriptions" label="Discovery"><p className="font-mono text-2xl">{needsDescription}</p><Link href="/discovery?details=needed" className="text-sm text-info hover:underline">Review these leads</Link></Panel>
    </div>
    <FollowUpSection groups={[{ title: "Overdue", items: followUps.overdue }, { title: "Due Today", items: followUps.dueToday }, { title: "Next 7 Days", items: followUps.upcoming }]} />
  </main>;
}
