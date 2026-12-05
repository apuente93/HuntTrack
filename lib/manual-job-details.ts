import { z } from "zod";

const greenhousePosting = z.object({
  title: z.string(),
  company_name: z.string().optional(),
  content: z.string(),
  location: z.object({ name: z.string() }).nullish()
});

export async function readPublicJobDetails(listingUrl: string) {
  const url = new URL(listingUrl);
  if (!["job-boards.greenhouse.io", "boards.greenhouse.io"].includes(url.hostname)) return null;
  const match = /^\/([a-z0-9_-]+)\/jobs\/(\d+)\/?$/i.exec(url.pathname);
  if (!match) return null;
  const [, board, id] = match;

  try {
    const response = await fetch("https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs/" + id, {
      redirect: "error", signal: AbortSignal.timeout(8000), cache: "no-store"
    });
    if (!response.ok) return null;
    const posting = greenhousePosting.parse(await response.json());
    // Render extracted text through React. The provider markup is never inserted as HTML.
    const description = posting.content
      .replaceAll("&lt;", "<").replaceAll("&gt;", ">")
      .replace(/<\/?(?:p|br|li|div|h[1-6]|ul|ol)\b[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .replaceAll("&nbsp;", " ").replaceAll("&amp;", "&")
      .replace(/\n{3,}/g, "\n\n").trim().slice(0, 30_000);
    return { title: posting.title, company: posting.company_name ?? board, location: posting.location?.name ?? "", description };
  } catch {
    return null;
  }
}
