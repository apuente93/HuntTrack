import Link from "next/link";
import { PageHeading } from "@/components/workspace/page-heading";
import { Panel } from "@/components/workspace/panel";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
const timestamp = new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", dateStyle: "medium", timeStyle: "short" });

export default async function Automation() {
  const [latestImport, latestCheck, latestResume, latestReceipt, missing] = await Promise.all([
    db.boardLead.findFirst({ where: { source: "LinkedIn alert" }, orderBy: { importedAt: "desc" }, select: { importedAt: true } }),
    db.boardLead.findFirst({ where: { source: "LinkedIn alert", detailsCheckedAt: { not: null } }, orderBy: { detailsCheckedAt: "desc" }, select: { detailsCheckedAt: true } }),
    db.applicationResume.findFirst({ orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    db.applicationSubmission.findFirst({ orderBy: { submittedAt: "desc" }, select: { submittedAt: true } }),
    db.boardLead.count({ where: { source: "LinkedIn alert", description: "" } })
  ]);
  const signals = [
    { title: "LinkedIn alert import", detail: "Most recent LinkedIn lead saved", date: latestImport?.importedAt, href: "/discovery" },
    { title: "Posting enrichment", detail: "Most recent LinkedIn posting check", date: latestCheck?.detailsCheckedAt, href: "/discovery?details=needed" },
    { title: "Résumé preparation", detail: "Most recent application PDF saved", date: latestResume?.createdAt, href: "/studio" },
    { title: "Submission logging", detail: "Most recent recorded submission", date: latestReceipt?.submittedAt, href: "/outcomes" }
  ] as const;
  return <main className="space-y-4"><PageHeading index="07 / Operations" title="Automation" description="See what the local pipeline has recorded, from LinkedIn alert intake through submission logging." />
    <div className="grid gap-4 sm:grid-cols-2">{signals.map(signal => <Panel key={signal.title} title={signal.title} label="Local record"><p className="text-sm text-muted">{signal.detail}</p><p className="font-mono text-sm">{signal.date ? timestamp.format(signal.date) + " MT" : "No activity recorded"}</p><Link href={signal.href} className="text-sm text-info hover:underline">View records</Link></Panel>)}</div>
    <Panel title="Observability limits"><p className="text-sm text-secondary">{missing} LinkedIn {missing === 1 ? "lead has" : "leads have"} no saved description. Timestamps show database activity, not schedule or connector health. This view cannot confirm a run, retry a schedule, or tell whether an import found zero new leads.</p></Panel>
  </main>;
}
