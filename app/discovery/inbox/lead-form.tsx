"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { importBoardLead } from "./actions";

type LeadFields = {
  listingUrl: string; applyUrl: string | null; company: string; title: string; location: string;
  eligibility: string; postedAt: string; baseSalaryMax: number | null; description: string;
};

export function LeadForm({ lead }: { lead?: LeadFields }) {
  const [message, action, pending] = useActionState(importBoardLead, "");
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">Original listing URL<Input name="listingUrl" type="url" readOnly={Boolean(lead)} defaultValue={lead?.listingUrl} /></label>
      <label className="text-sm sm:col-span-2">Employer application URL (optional)<Input name="applyUrl" type="url" defaultValue={lead?.applyUrl ?? ""} /></label>
      <label className="text-sm">Company<Input name="company" defaultValue={lead?.company} /></label>
      <label className="text-sm">Job title<Input name="title" defaultValue={lead?.title} /></label>
      <label className="text-sm">Listed location<Input name="location" defaultValue={lead?.location} /></label>
      <label className="text-sm">
        Location eligibility
        <Select name="eligibility" defaultValue={lead?.eligibility ?? "UNKNOWN"}>
          <option value="UNKNOWN">Still needs verification</option>
          <option value="COLORADO_REMOTE">Remote and open to Colorado</option>
          <option value="NEAR_BOULDER">Within 50 miles of Boulder</option>
          <option value="INELIGIBLE">Outside my location criteria</option>
        </Select>
      </label>
      <label className="text-sm">Date posted, if shown<Input name="postedAt" type="date" defaultValue={lead?.postedAt} /></label>
      <label className="text-sm">Maximum annual base pay in USD, if shown<Input name="baseSalaryMax" inputMode="numeric" defaultValue={lead?.baseSalaryMax ?? ""} /></label>
      <label className="text-sm sm:col-span-2">Job description<Textarea name="description" maxLength={30000} defaultValue={lead?.description} /></label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save job for review"}</Button>
        <p role="status" className="text-sm text-slate-700">{message}</p>
      </div>
    </form>
  );
}
