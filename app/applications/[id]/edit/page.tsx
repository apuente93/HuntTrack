import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationForm } from "@/components/applications/application-form";
import { getApplicationById } from "@/lib/application-data";

export default async function EditApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const application = await getApplicationById(id);

  if (!application) {
    notFound();
  }

  return (
    <main className="space-y-5">
      <div className="space-y-1">
        <Link href={`/applications/${id}`} className="text-sm text-blue-600 underline">
          Back to details
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Edit Application</h1>
      </div>

      <ApplicationForm mode="edit" applicationId={id} initialValues={application as any} />
    </main>
  );
}
