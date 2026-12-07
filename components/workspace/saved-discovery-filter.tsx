"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const key = "hunttrack-discovery-filter";
export function SavedDiscoveryFilter({ query }: { query: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    try { setSaved(localStorage.getItem(key)); } catch {}
  }, []);
  return <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
    <Button size="sm" variant="ghost" type="button" disabled={!query || query === saved} onClick={() => {
      try { localStorage.setItem(key, query); setSaved(query); setMessage("Filters saved on this browser."); }
      catch { setMessage("Browser storage is unavailable."); }
    }}>{query && query === saved ? "Current filters saved" : "Save current filters"}</Button>
    {saved && saved !== query && <Button size="sm" variant="outline" type="button" onClick={() => router.push(`/discovery?${new URLSearchParams(saved)}`)}>Load saved filters</Button>}
    {saved && <Button size="sm" variant="ghost" type="button" onClick={() => {
      try { localStorage.removeItem(key); setSaved(null); setMessage("Saved filters removed."); }
      catch { setMessage("Browser storage is unavailable."); }
    }}>Forget saved filters</Button>}
    <span className="text-muted" role="status">{message}</span>
  </div>;
}
