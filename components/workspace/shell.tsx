"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Command, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { navigation } from "./navigation";
import { CommandPalette } from "./command-palette";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => { try { setCollapsed(localStorage.getItem("hunttrack-rail") === "true"); } catch {} }, []);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(v => !v); }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  const active = navigation.find(item => item.href === "/" ? path === "/" : path === item.href || path.startsWith(item.href + "/"));
  return <div className="ht-workspace" data-collapsed={collapsed}>
    <a href="#workspace" className="sr-only z-50 rounded-md bg-accent p-3 text-accent-ink focus:absolute focus:top-2 focus:left-2 focus:not-sr-only">Skip to content</a>
    <aside id="workspace-navigation" className="ht-sidebar flex flex-col" data-mobile-open={mobileOpen}>
      <Link href="/" onClick={() => setMobileOpen(false)} className="flex h-14 items-center gap-3 px-4 border-b border-line" aria-label="HuntTrack overview">
        <img src="/icon.svg" width="30" height="30" alt="" className="shrink-0" />
        <span className="ht-nav-label text-[17px] font-semibold tracking-tight">HuntTrack</span>
      </Link>
      <nav className="flex-1 p-2.5" aria-label="Main navigation">
        <p className="ht-nav-label ht-label px-2.5 pb-2 pt-3">Workspace</p>
        {navigation.map(item => {
          const Icon = item.icon;
          const selected = active?.href === item.href;
          return <div key={item.href}>
            {item.href === "/automation" && <p className="ht-nav-label ht-label mt-4 border-t border-line px-2.5 pb-2 pt-4">System</p>}
            <Link href={item.href} title={collapsed ? item.label : undefined} aria-label={item.label} aria-current={selected ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              className={"ht-nav-link relative mb-0.5 flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium " + (selected ? "bg-accent-soft text-accent" : "text-muted hover:bg-elevated hover:text-foreground")}>
              <Icon size={16} strokeWidth={1.7} aria-hidden="true" /><span className="ht-nav-label">{item.label}</span>
              {selected && <span aria-hidden="true" className="absolute inset-y-2 right-0 w-[2px] rounded-l bg-accent" />}
            </Link>
          </div>;
        })}
      </nav>
      <div className="flex min-h-12 items-center justify-between gap-2 border-t border-line px-3">
        <span className="ht-nav-label ht-label">Local workspace</span>
        <button type="button" className="hidden size-8 items-center justify-center rounded-md text-muted hover:bg-elevated md:inline-flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => { const next = !collapsed; setCollapsed(next); try { localStorage.setItem("hunttrack-rail", String(next)); } catch {} }}>
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="ht-topbar ht-gutter flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <button type="button" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border md:hidden" aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-controls="workspace-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(v => !v)}>{mobileOpen ? <X size={16} /> : <Menu size={16} />}</button>
          <span className="hidden text-muted sm:inline">Workspace</span><ChevronRight className="hidden text-muted sm:block" size={13} aria-hidden="true" />
          <span className="truncate font-medium">{active?.label ?? "HuntTrack"}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setSearchOpen(true)} className="flex h-8 items-center gap-2 rounded-md border bg-surface px-2.5 text-xs text-muted hover:text-foreground" aria-label="Open command palette">
            <Search size={14} /><span className="hidden sm:inline">Search</span><kbd className="hidden items-center gap-0.5 rounded border px-1 font-mono text-[10px] sm:inline-flex"><Command size={10} />K</kbd>
          </button>
          <Link href="/applications/new" className={buttonVariants({ size: "sm" })}><Plus size={15} /><span className="hidden sm:inline">New application</span><span className="sm:hidden">New</span></Link>
        </div>
      </header>
      <div id="workspace" tabIndex={-1} className="ht-content">{children}</div>
    </div>
    <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
  </div>;
}
