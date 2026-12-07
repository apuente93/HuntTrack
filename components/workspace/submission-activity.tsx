import { Panel } from "./panel";

const zone = "America/Denver";
const dateKey = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" });

export function SubmissionActivity({ dates, now }: { dates: Date[]; now: Date }) {
  const end = new Date(dateKey.format(now) + "T12:00:00Z");
  const counts = new Map<string, number>();
  for (const date of dates) {
    const key = dateKey.format(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(end.getTime() - (6 - i) * 86_400_000);
    return { key: day.toISOString().slice(0, 10), label: weekday.format(day), count: counts.get(day.toISOString().slice(0, 10)) ?? 0 };
  });
  const maximum = Math.max(1, ...days.map(day => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  return <Panel title="Submission activity" label="Past 7 days / Mountain Time">
    <p className="text-sm text-secondary">{total ? `${total} logged ${total === 1 ? "submission" : "submissions"} · ${days[6].count} today` : "No submissions logged in this period."}</p>
    <ul className="grid grid-cols-7 gap-2 sm:gap-4">
      {days.map(day => <li key={day.key} aria-label={`${day.key}: ${day.count} submissions`} className="flex flex-col items-center gap-1.5">
        <div aria-hidden="true" className="flex h-16 w-full items-end rounded-sm border-b border-line bg-elevated"><span className="w-full rounded-t-sm bg-accent/70" style={{ height: `${day.count / maximum * 100}%` }} /></div>
        <span className="font-mono text-[10px] text-muted">{day.label}</span>
      </li>)}
    </ul>
  </Panel>;
}
