"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { deleteApplication } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function DeleteButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="destructive"
      disabled={isPending}
      onClick={() => {
        const confirmed = window.confirm("Delete this application? This cannot be undone.");
        if (!confirmed) return;

        startTransition(async () => {
          await deleteApplication(id);
          toast.success("Application deleted");
        });
      }}
    >
      Delete
    </Button>
  );
}
