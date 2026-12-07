import type { ReactNode } from "react";

export function Panel({ title, label, children }: { title: string; label?: string; children: ReactNode }) {
  return <section className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
    <header className="border-b border-line px-4 py-3">
      {label && <p className="ht-label mb-1">{label}</p>}
      <h2 className="font-semibold">{title}</h2>
    </header>
    <div className="space-y-3 p-4">{children}</div>
  </section>;
}
