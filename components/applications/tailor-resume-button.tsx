"use client";

import { useActionState } from "react";
import { tailorApplication } from "@/app/applications/[id]/tailor-actions";
import { Button } from "@/components/ui/button";

export function TailorResumeButton({ id }: { id: string }) {
  const [message, action, pending] = useActionState(tailorApplication.bind(null, id), "");
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button type="submit" variant="outline" disabled={pending}>{pending ? "Tailoring résumé…" : "Generate tailored résumé"}</Button>
      <span role="status" className="text-sm text-slate-600">{message}</span>
    </form>
  );
}
