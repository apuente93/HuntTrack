import { z } from "zod";
import { normalizeBoardListing } from "./board-leads";

export const maxAlertText = 80_000;
const maxListings = 100;
const itemSchema = z.object({
  url: z.string().trim().max(2000),
  title: z.string().trim().max(180).default(""),
  company: z.string().trim().max(120).default(""),
  location: z.string().trim().max(160).default("")
});

export type LinkedInAlertLead = Omit<z.output<typeof itemSchema>, "url"> & {
  listingUrl: string;
};

export function parseLinkedInAlerts(input: unknown): LinkedInAlertLead[] {
  const rows = typeof input === "string"
    ? (z.string().max(maxAlertText).parse(input)
      .match(/https:\/\/(?:www\.)?linkedin\.com\/[^\s<>"')\]]+/gi) ?? [])
      .map((url) => ({ url }))
    : z.array(itemSchema).max(maxListings).parse(input);

  const unique = new Map<string, LinkedInAlertLead>();
  for (const row of rows) {
    const { url, ...facts } = itemSchema.parse(row);
    const listing = normalizeBoardListing(url.replace(/&amp;/gi, "&"));
    if (listing?.source !== "LinkedIn") continue;
    if (unique.has(listing.listingUrl)) continue;
    unique.set(listing.listingUrl, { ...facts, listingUrl: listing.listingUrl });
    if (unique.size === maxListings) break;
  }
  return [...unique.values()];
}
