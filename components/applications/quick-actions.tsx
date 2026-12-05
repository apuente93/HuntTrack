"use client";

import { ApplicationStatus } from "@prisma/client";
import { useTransition } from "react";
import { toast } from "sonner";
import { quickUpdateFlag, quickUpdateFollowUp, quickUpdateStatus } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QuickActions({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  const markFlag = (flag: "recruiterContacted" | "hiringManagerContacted" | "referralAttempted") => {
    startTransition(async () => {
      await quickUpdateFlag(id, flag);
      toast.success("Updated");
    });
  };

  const setStatus = (status: ApplicationStatus) => {
    startTransition(async () => {
      await quickUpdateStatus(id, status);
      toast.success(`Status set to ${status}`);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => markFlag("recruiterContacted")} disabled={isPending}>
        Recruiter Contacted
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => markFlag("hiringManagerContacted")}
        disabled={isPending}
      >
        Manager Contacted
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => markFlag("referralAttempted")} disabled={isPending}>
        Referral Attempted
      </Button>
      <Button type="button" size="sm" variant="secondary" onClick={() => setStatus("APPLIED")} disabled={isPending}>
        Set APPLIED
      </Button>
      <Button type="button" size="sm" variant="secondary" onClick={() => setStatus("INTERVIEWING")} disabled={isPending}>
        Set INTERVIEWING
      </Button>
      <Button type="button" size="sm" variant="secondary" onClick={() => setStatus("REJECTED")} disabled={isPending}>
        Set REJECTED
      </Button>
      <div className="flex items-center gap-2">
        <Input
          type="date"
          className="h-8"
          onChange={(event) => {
            const value = event.target.value;
            if (!value) return;
            startTransition(async () => {
              await quickUpdateFollowUp(id, value);
              toast.success("Follow-up updated");
            });
          }}
        />
      </div>
    </div>
  );
}
