import Link from "next/link";
import { ApplicationForm } from "@/components/applications/application-form";

export default function NewApplicationPage() {
  return (
    <main className="space-y-5">
      <div className="space-y-1">
        <Link href="/" className="text-sm text-blue-600 underline">
          Back to dashboard
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">New Application</h1>
      </div>
      <ApplicationForm mode="create" />
    </main>
  );
}
