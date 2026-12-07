"use client";
import { PageHeading } from "@/components/workspace/page-heading";
import { Panel } from "@/components/workspace/panel";
import { modes, useTheme } from "@/components/workspace/theme";

export default function Settings() {
  const [theme, setTheme] = useTheme();
  return <main className="space-y-4"><PageHeading index="09 / Preferences" title="Settings" description="Set how the HuntTrack workspace looks on this browser." />
    <Panel title="Appearance" label="Workspace theme">
      <fieldset className="grid max-w-2xl gap-2 sm:grid-cols-3"><legend className="sr-only">Theme</legend>
        {modes.map(mode => <label key={mode} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line p-3 capitalize hover:bg-elevated"><input type="radio" name="theme" checked={theme === mode} onChange={() => setTheme(mode)} className="accent-accent" />{mode}</label>)}
      </fieldset>
    </Panel>
  </main>;
}
