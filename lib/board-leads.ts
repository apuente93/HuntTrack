import { z } from "zod";
import { isSeniorEngineeringTitle } from "./discovery-shortlist";

export const recentDays = 7;
export const baseSalaryFloor = 180_000;

export const defaultBoardKeywords = "(Senior OR Staff OR Principal OR Lead) AND (Software Engineer OR Backend Engineer OR Full Stack Engineer OR Platform Engineer)";
export type SearchAge = 1 | 7 | 30;

export function boardSearchLinks(filters: { keywords: string; location: string; remote: boolean; days: SearchAge }) {
  const keywords = filters.keywords.trim() || defaultBoardKeywords;
  const location = filters.location.trim() || "Boulder, CO";
  const linkedin = new URLSearchParams({
    keywords,
    location: filters.remote ? "United States" : location,
    f_TPR: "r" + filters.days * 86400,
    f_JT: "F",
    f_WT: filters.remote ? "2" : "1,3",
    sortBy: "DD"
  });
  const indeed = new URLSearchParams({
    q: keywords,
    l: filters.remote ? "Remote" : location,
    fromage: String(filters.days),
    jt: "fulltime",
    sort: "date"
  });
  if (!filters.remote) {
    linkedin.set("distance", "50");
    indeed.set("radius", "50");
  }
  return [
    { name: "LinkedIn", href: "https://www.linkedin.com/jobs/search/?" + linkedin },
    { name: "Indeed", href: "https://www.indeed.com/jobs?" + indeed }
  ];
}

export function normalizeBoardListing(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
  const host = url.hostname;
  if (host === "linkedin.com" || host === "www.linkedin.com") {
    const id = url.pathname.match(/^\/(?:comm\/)?jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1]
      ?? (url.pathname === "/jobs/search/" ? url.searchParams.get("currentJobId") : null);
    if (id && /^\d+$/.test(id)) {
      return { source: "LinkedIn", listingUrl: "https://www.linkedin.com/jobs/view/" + id };
    }
  }
  if (host === "indeed.com" || host === "www.indeed.com") {
    const id = url.searchParams.get("jk") ?? url.searchParams.get("vjk");
    if (id && /^[a-f0-9]{16}$/i.test(id)) {
      return { source: "Indeed", listingUrl: "https://www.indeed.com/viewjob?jk=" + id.toLowerCase() };
    }
  }
  return null;
}

export function normalizeManualListing(value: string) {
  const board = normalizeBoardListing(value);
  if (board) return board;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
    if (/^(?:[^.]+\.)*(?:linkedin|indeed)\.com$/i.test(url.hostname)) return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_|gh_src$)/i.test(key)) url.searchParams.delete(key);
    }
    return { source: "Employer link", listingUrl: url.toString() };
  } catch {
    return null;
  }
}

export const boardLeadInput = z.object({
  listingUrl: z.string().trim().max(2000).transform((value, ctx) => {
    if (!value) return null;
    const listing = normalizeManualListing(value);
    if (listing) return listing;
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Paste a direct job listing or employer application link using HTTPS." });
    return z.NEVER;
  }),
  applyUrl: z.string().trim().max(2000).default("").transform((value, ctx) => {
    if (!value) return null;
    const listing = normalizeManualListing(value);
    if (listing?.source === "Employer link") return listing.listingUrl;
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a direct employer application link using HTTPS." });
    return z.NEVER;
  }),
  title: z.string().trim().max(180),
  company: z.string().trim().max(120),
  location: z.string().trim().max(160),
  eligibility: z.enum(["COLORADO_REMOTE", "NEAR_BOULDER", "UNKNOWN", "INELIGIBLE"]),
  postedAt: z.union([z.literal(""), z.string().date()]).transform((value) => value ? new Date(value) : null),
  baseSalaryMax: z.string().trim().regex(/^\d{0,7}$/).transform((value) => value ? Number(value) : null),
  description: z.string().trim().max(30_000)
}).refine((value) => value.listingUrl || value.description, { message: "Paste a job description or application link." });

export const calendarDay = (value: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"));
};

export function screenBoardLead(
  lead: { title: string; postedAt: Date | null; eligibility: string; baseSalaryMax: number | null },
  now = new Date()
) {
  const age = lead.postedAt ? (calendarDay(now) - lead.postedAt.getTime()) / 86_400_000 : null;
  if (age !== null && age > recentDays) return "Outside the past 7 days";
  if (lead.eligibility === "INELIGIBLE") return "Outside your location criteria";
  if (lead.baseSalaryMax !== null && lead.baseSalaryMax < baseSalaryFloor) return "Base pay below $180,000";
  if (!isSeniorEngineeringTitle(lead.title)) return "Title needs a closer look";
  if (age === null || age < 0) return "Verify the posting date";
  if (lead.eligibility === "UNKNOWN") return "Verify Colorado eligibility";
  return "Review qualifications";
}
