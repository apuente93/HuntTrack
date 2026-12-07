import type { ReactNode } from "react";

export function PageHeading({ index, title, description, actions }: {
  index: string; title: string; description: string; actions?: ReactNode;
}) {
  return <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <p className="ht-label mb-2 flex items-center gap-2"><span className="size-1.5 bg-accent" aria-hidden="true" />{index}</p>
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.045em] text-foreground sm:text-[32px]">{title}</h1>
      <p className="mt-2 max-w-prose text-sm leading-6 text-muted">{description}</p>
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>;
}
