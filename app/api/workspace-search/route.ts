import { db } from "@/lib/db";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 120);
  if (!q || q.length < 2) return Response.json([]);
  const [applications, leads, contacts] = await Promise.all([
    db.jobApplication.findMany({ where: { OR: [{ company: { contains: q } }, { roleTitle: { contains: q } }] },
      take: 7, select: { id: true, company: true, roleTitle: true, resumePacket: { select: { applicationId: true } } } }),
    db.boardLead.findMany({ where: { OR: [{ company: { contains: q } }, { title: { contains: q } }] },
      take: 5, select: { id: true, company: true, title: true } }),
    db.contact.findMany({ where: { name: { contains: q } }, take: 5, select: { id: true, name: true, jobApplicationId: true } })
  ]);
  return Response.json([
    ...applications.map(x => ({ label: x.company + ": " + x.roleTitle, detail: "Application", href: "/applications/" + x.id })),
    ...leads.map(x => ({ label: x.company + ": " + x.title, detail: "Opportunity", href: "/discovery?lead=" + x.id })),
    ...contacts.map(x => ({ label: x.name, detail: "Contact", href: "/applications/" + x.jobApplicationId + "#contacts" })),
    ...applications.filter(x => x.resumePacket).map(x => ({ label: x.company + " resume", detail: "Resume", href: "/studio?application=" + x.id }))
  ], { headers: { "Cache-Control": "no-store" } });
}
