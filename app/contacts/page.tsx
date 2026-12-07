import Link from "next/link";
import { PageHeading } from "@/components/workspace/page-heading";
import { Panel } from "@/components/workspace/panel";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Contacts() {
  const contacts = await db.contact.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], include: { jobApplication: { select: { id: true, company: true, roleTitle: true, recruiterContacted: true, hiringManagerContacted: true, referralAttempted: true } } } });
  return <main className="space-y-4"><PageHeading index="04 / Outreach" title="Contacts" description="See recruiters, hiring managers, and referral contacts alongside the applications they belong to." />
    <Panel title="Contact directory" label={`${contacts.length} saved`}>
      {contacts.length ? <ul className="divide-y divide-line">{contacts.map(({ id, name, title, contactType, email, linkedinUrl, notes, jobApplication: job }) => {
        const outreach = contactType === "RECRUITER" ? job.recruiterContacted : contactType === "HIRING_MANAGER" ? job.hiringManagerContacted : contactType === "REFERRAL" ? job.referralAttempted : null;
        return <li key={id} className="flex flex-wrap justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div><p className="font-medium">{name}</p><p className="text-sm text-muted">{[title, contactType.replaceAll("_", " "), job.company].filter(Boolean).join(" · ")}</p>{notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-secondary">{notes}</p>}<div className="mt-2 flex flex-wrap gap-3 text-xs text-info">{linkedinUrl && /^https?:\/\//i.test(linkedinUrl) && <a href={linkedinUrl} target="_blank" rel="noreferrer">LinkedIn</a>}{email && <a href={`mailto:${email}`}>{email}</a>}</div></div>
          <div className="text-sm"><Link href={`/applications/${job.id}`} className="text-info hover:underline">{job.roleTitle}</Link>{outreach !== null && <p className="text-xs text-muted">{outreach ? "Outreach recorded on application" : "No outreach recorded on application"}</p>}</div>
        </li>;
      })}</ul> : <p className="text-sm text-muted">No contacts saved yet. Add a recruiter, hiring manager, or referral when you edit an application.</p>}
    </Panel>
  </main>;
}
