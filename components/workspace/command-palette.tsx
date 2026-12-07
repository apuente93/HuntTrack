"use client";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { navigation } from "./navigation";
import { useTheme } from "./theme";

type Entry = { label: string; detail: string; href?: string; theme?: "dark" | "light" | "system" };
const commands: Entry[] = [
  ...navigation.map(item => ({ label: item.label, detail: "Navigate", href: item.href })),
  { label: "New application", detail: "Action", href: "/applications/new" },
  { label: "Open job-board search", detail: "Discovery", href: "/discovery#search-boards" },
  { label: "Dark theme", detail: "Appearance", theme: "dark" },
  { label: "Light theme", detail: "Appearance", theme: "light" },
  { label: "System theme", detail: "Appearance", theme: "system" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [, setTheme] = useTheme();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [remote, setRemote] = useState<Entry[]>([]);
  const search = query.trim().toLowerCase();
  const entries = [...commands.filter(x => x.label.toLowerCase().includes(search)), ...(search.length >= 2 ? remote : [])];
  const selected = Math.max(0, Math.min(index, entries.length - 1));

  useEffect(() => {
    const node = dialog.current;
    if (open && node && !node.open) { node.showModal(); input.current?.focus(); }
    else if (!open && node?.open) node.close();
  }, [open]);
  useEffect(() => {
    if (!open || search.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch("/api/workspace-search?q=" + encodeURIComponent(search), { signal: controller.signal })
        .then(res => res.ok ? res.json() : []).then(setRemote).catch(() => {});
    }, 150);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search, open]);
  useEffect(() => { document.getElementById("ht-result-" + selected)?.scrollIntoView({ block: "nearest" }); }, [selected]);

  function choose(entry?: Entry) {
    if (!entry) return;
    setQuery(""); setRemote([]); setIndex(0); onClose();
    if (entry.theme) setTheme(entry.theme);
    if (entry.href) router.push(entry.href as Route);
  }
  function keydown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIndex(Math.max(0, Math.min(entries.length - 1, selected + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Enter") { event.preventDefault(); choose(entries[selected]); }
  }
  return <dialog ref={dialog} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    aria-label="Command palette" className="ht-palette max-h-[70vh] overflow-hidden rounded-xl border border-line">
    <div>
      <div className="flex items-center gap-3 border-b px-4">
        <Search size={17} className="text-muted" /><input ref={input} role="combobox" aria-label="Search workspace" aria-expanded={open}
          aria-controls="ht-palette-results" aria-autocomplete="list" aria-activedescendant={entries.length ? "ht-result-" + selected : undefined}
          className="h-13 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" value={query}
          onChange={e => { setQuery(e.target.value); setIndex(0); setRemote([]); }} onKeyDown={keydown} placeholder="Search applications, people, or actions..." />
        <button type="button" className="rounded border px-2 py-1 text-xs text-muted" onClick={onClose}>Esc</button>
      </div>
      <div className="max-h-[45vh] overflow-auto p-2" role="listbox" id="ht-palette-results">
        {entries.map((entry, i) => <div role="option" aria-selected={selected === i} id={"ht-result-" + i} key={entry.label + entry.href}
          className={"flex cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-sm " + (i === selected ? "bg-accent-soft text-accent" : "text-foreground")}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(entry)}>
          <span className="min-w-0 flex-1 truncate">{entry.label}</span>
          <span className="shrink-0 text-xs text-muted">{entry.detail}</span><ArrowUpRight size={13} aria-hidden="true" />
        </div>)}
        {!entries.length && <p className="p-5 text-sm text-muted">No matching commands or records.</p>}
      </div>
      <div className="border-t px-4 py-2 text-xs text-muted">Arrow keys to navigate <span className="mx-2">|</span> Enter to open</div>
    </div>
  </dialog>;
}
