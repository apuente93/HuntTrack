"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { maxAlertText } from "@/lib/linkedin-alerts";
import { pasteLinkedInAlerts } from "./alert-actions";

export function AlertForm() {
  const [message, action, pending] = useActionState(pasteLinkedInAlerts, "");
  return (
    <form action={action} className="space-y-3">
      <label className="block space-y-1 text-sm">
        <span>LinkedIn alert text or job links</span>
        <Textarea name="alerts" required maxLength={maxAlertText} placeholder="Paste one or more LinkedIn job links" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Importing…" : "Import job links"}</Button>
        <p role="status" className="text-sm text-slate-700">{message}</p>
      </div>
    </form>
  );
}
