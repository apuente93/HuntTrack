"use client";
import Link from "next/link";
import { Ellipsis, X } from "lucide-react";
import { useId, useRef } from "react";
import { QuickActions } from "./quick-actions";
import { Button, buttonVariants } from "@/components/ui/button";

export function RowActions({ id, company }: { id: string; company: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <Button type="button" size="sm" variant="ghost" aria-label={`Actions for ${company}`} onClick={() => modal.current?.showModal()}><Ellipsis size={18} /></Button>
    <dialog ref={modal} aria-labelledby={titleId} className="ht-palette rounded-xl border border-line p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold">{company} actions</h2>
        <Button type="button" size="sm" variant="ghost" aria-label="Close actions" onClick={() => modal.current?.close()}><X size={16} /></Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/applications/${id}`} className={buttonVariants({ size: "sm", variant: "outline" })}>View application</Link>
        <Link href={`/applications/${id}/edit`} className={buttonVariants({ size: "sm", variant: "outline" })}>Edit details</Link>
      </div>
      <QuickActions id={id} />
    </dialog>
  </>;
}
