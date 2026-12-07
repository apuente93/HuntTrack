# HuntTrack

HuntTrack is a local-first job application tracker. Keep job leads, recruiter outreach, follow-ups, résumé versions, and interview outcomes in one place.

The tracker runs locally with SQLite and needs no account or API key. Optional Codex workflows can import job-alert links, review postings, and assist with applications. HuntTrack does not submit applications unattended.

## Quick Start

Use Node.js 22 or newer and npm.

```bash
git clone https://github.com/apuente93/HuntTrack.git
cd HuntTrack
npm ci
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The database starts empty, with no demo applications. Add your first application or open **Discover** to bring in a lead.

## What You Can Do

- Track applications, contacts, outreach, priorities, notes, and follow-up dates.
- See live pipeline counts, follow-ups, and recent submission activity in **Overview**.
- Search, filter, and sort **Applications**, or make quick updates from a row.
- Review job details and matched evidence in **Discover**, and preview or download the exact application PDF in **Resume Studio**.
- Press `Cmd/Ctrl+K` to search the workspace. Switch between dark, light, and system themes in **Settings**.
- Open filtered searches on LinkedIn and Indeed, paste a posting, or import job links from LinkedIn email alerts.
- Save posting details and published pay, then prepare drafts with an evidence-backed résumé.
- Record where you applied, which PDF you used, the screening answers you sent, and any confirmation ID.
- Compare interview and offer progress by discovery source and submission channel in **Application outcomes**.

## Discovery and Applications

1. **Find a role.** Use **Discover** for board searches or paste a description and listing URL. LinkedIn alerts can be imported through the UI or CLI. Supplemental employer boards support public listings from Greenhouse, Ashby, and Lever.
2. **Prepare a draft.** Add the job description and verify the posting details. Draft preparation treats jobs from your LinkedIn alerts as your shortlist; it does not re-filter them by title, pay, or location. It still skips duplicates.
3. **Review the exact PDF.** Open the saved application, preview the résumé, and approve the version you want to use. Approval does not submit anything.
4. **Apply and record the result.** Apply on the employer site or select **Start assisted application** to open a prepared request in Codex desktop. Press **Send** there to start. The assisted run can pause to ask about missing answers. Record a submission only after the employer confirms it.

## Optional Workflows

These commands are useful for a local or scheduled workflow. Run them from the HuntTrack repository.

| Command | What it does |
| --- | --- |
| `npm run alerts:import` | Accepts pasted direct LinkedIn job URLs or a JSON array of records via standard input. A record has `url` and optional `title`, `company`, and `location`. |
| `npm run alerts:enrich -- --pending` | Lists recent imported leads that still need posting details. A separate browser-assisted step reads the listings and passes verified data back to `npm run alerts:enrich`. |
| `npm run applications:prepare -- --dry-run` | Previews draft preparation without writing to the database. Remove `-- --dry-run` to prepare up to ten drafts per run. |
| `npm run discover` | Refreshes configured employer boards. |
| `npm run resumes:refresh-drafts` | Regenerates existing saved, unsubmitted draft PDFs. A changed PDF needs fresh approval; prior submissions remain unchanged. |

Gmail access, browser access, and the daily schedule are configured separately in Codex; cloning this repository does not install or enable any of them. Alerts provide links, not full job descriptions. Enrichment reads the postings before draft preparation and leaves unverified details unknown.

### Résumé Setup

PDF generation requires macOS and Swift. To reuse your original PDF layout, install PyMuPDF into a private local virtual environment:

```bash
python3 -m venv private/pdf-runtime
private/pdf-runtime/bin/pip install 'PyMuPDF>=1.25,<2'
```

Import evidence from your PDF with `npm run resume:import -- /path/to/resume.pdf < /path/to/evidence.json`, then review the facts in **Candidate profile**. The evidence JSON maps each PDF filename to a list of `{ "category": "...", "wording": "..." }` records; the wording must appear in the PDF.

A private `private/resume-profile.json` supplies `name`, `contact`, and `roles` with approved `headerId` and `bulletIds` values. With a configured source template, HuntTrack preserves the original layout and prioritizes relevant experience without dropping the original bullets. It keeps the original summary if a supported rewrite cannot fill the measured space. The resulting PDF is stored with the application so you can review and approve the exact file.

## Privacy

- Keep HuntTrack bound to localhost. The app has no authentication and is not intended to be exposed to the public internet.
- Your local SQLite database can contain contact details, screening answers, job descriptions, and submission records. The database, source and generated PDFs, private profiles, and local environment files are excluded from Git by default.
- Gmail and employer sign-ins are handled outside HuntTrack. The repo contains no account credentials. `.env.example` contains only the local SQLite path.

## Development

Built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui-style components, Prisma, SQLite, Zod, React Hook Form, Lucide, and Vitest.

```bash
npm run test
npx tsc --noEmit
```

Routes and actions live in `app/`, UI in `components/`, workflow logic in `lib/`, the local schema in `prisma/`, and CLI entry points in `scripts/`.
