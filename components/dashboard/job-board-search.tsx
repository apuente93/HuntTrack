"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { boardSearchLinks, defaultBoardKeywords, type SearchAge } from "@/lib/board-leads";
import { buttonVariants } from "@/components/ui/button";

export function JobBoardSearch() {
  const [keywords, setKeywords] = useState(defaultBoardKeywords);
  const [location, setLocation] = useState("Boulder, CO");
  const [remote, setRemote] = useState(false);
  const [days, setDays] = useState<SearchAge>(7);
  const searches = boardSearchLinks({ keywords, location, remote, days });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Job title or keywords
          <Input value={keywords} onChange={(event) => setKeywords(event.target.value)} maxLength={300} />
        </label>
        <label className="text-sm">Work location
          <Input value={remote ? "United States" : location} onChange={(event) => setLocation(event.target.value)} disabled={remote} maxLength={100} />
        </label>
        <label className="text-sm">Work arrangement
          <Select value={remote ? "remote" : "local"} onChange={(event) => setRemote(event.target.value === "remote")}>
            <option value="local">Hybrid or on-site within 50 miles</option>
            <option value="remote">Remote in the US</option>
          </Select>
        </label>
        <label className="text-sm">Date posted
          <Select value={days} onChange={(event) => {
            const next = Number(event.target.value);
            if (next === 1 || next === 7 || next === 30) setDays(next);
          }}>
            <option value={1}>Past 24 hours</option>
            <option value={7}>Past week</option>
            <option value={30}>Past month</option>
          </Select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {searches.map(({ name, href }) => (
          <a key={name} href={href} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "default" })}>Search {name}</a>
        ))}
      </div>
      <p className="text-sm text-slate-600">Results open on each job board. Paste a listing below to review it in HuntTrack.</p>
    </div>
  );
}
