import { z } from "zod";

export const boardInput = z.object({
  company: z.string().trim().min(1).max(120),
  provider: z.enum(["greenhouse", "ashby", "lever"]),
  boardKey: z.string().trim().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/)
});

type Board = z.infer<typeof boardInput>;

export type Posting = {
  externalId: string;
  title: string;
  location: string | null;
  description: string;
  applicationUrl: string;
  publishedAt: Date | null;
};

const httpsUrl = z.string().url().refine((value) => new URL(value).protocol === "https:", "Expected an HTTPS link");
const greenhouse = z.object({
  jobs: z.array(z.object({
    id: z.number().int(),
    title: z.string(),
    absolute_url: httpsUrl,
    content: z.string(),
    location: z.object({ name: z.string() }).nullish()
  }))
});
const ashby = z.object({
  jobs: z.array(z.object({
    title: z.string(),
    applyUrl: httpsUrl,
    jobUrl: httpsUrl,
    descriptionPlain: z.string(),
    location: z.string().nullish(),
    publishedAt: z.string().datetime({ offset: true }).nullish(),
    isListed: z.boolean().optional()
  }))
});
const lever = z.array(z.object({
  id: z.string(),
  text: z.string(),
  applyUrl: httpsUrl,
  descriptionPlain: z.string(),
  categories: z.object({ location: z.string().nullish() }).optional()
}));

export function normalizePostings(provider: Board["provider"], data: unknown): Posting[] {
  switch (provider) {
    case "greenhouse":
      return greenhouse.parse(data).jobs.map((job) => ({
        externalId: String(job.id), title: job.title, location: job.location?.name ?? null,
        description: job.content, applicationUrl: job.absolute_url, publishedAt: null
      }));
    case "ashby":
      return ashby.parse(data).jobs.filter((job) => job.isListed !== false).map((job) => ({
        externalId: new URL(job.jobUrl).pathname, title: job.title, location: job.location ?? null,
        description: job.descriptionPlain, applicationUrl: job.applyUrl,
        publishedAt: job.publishedAt ? new Date(job.publishedAt) : null
      }));
    case "lever":
      return lever.parse(data).map((job) => ({
        externalId: job.id, title: job.text, location: job.categories?.location ?? null,
        description: job.descriptionPlain, applicationUrl: job.applyUrl, publishedAt: null
      }));
  }
}

export async function fetchPostings(input: Board) {
  const { provider, boardKey } = boardInput.parse(input);
  const urls = {
    greenhouse: "https://boards-api.greenhouse.io/v1/boards/" + boardKey + "/jobs?content=true",
    ashby: "https://api.ashbyhq.com/posting-api/job-board/" + boardKey,
    lever: "https://api.lever.co/v0/postings/" + boardKey + "?mode=json"
  };
  const response = await fetch(urls[provider], {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000)
  });
  if (!response.ok) throw new Error("Board returned HTTP " + response.status);
  return normalizePostings(provider, await response.json());
}
