# CandidateOS (HuntTrack)

An open-source job application tracker for candidates who want to manage applications, recruiter outreach, follow-ups, and interview pipeline status in one clean workflow.

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui-style reusable components
- Prisma
- SQLite (local)
- Zod
- React Hook Form
- Lucide icons
- Vitest (light tests)

## Features

- Add, edit, delete job applications
- Track status, priority, dates, and notes
- Save recruiter, hiring manager, and referral contacts
- Dashboard table with search, filters, and sorting
- Quick row actions for outreach flags and status updates
- Follow-up buckets (overdue, today, next 7 days)
- Activity log per application

## Local Setup

1. Install dependencies

```bash
npm install
```

2. Create env file

```bash
cp .env.example .env
```

3. Generate Prisma client

```bash
npm run prisma:generate
```

4. Run migration

```bash
npm run prisma:migrate
```

5. Start dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Application records live in the local SQLite database at `prisma/dev.db` by default. The seed command leaves the database untouched.

## LinkedIn and Indeed

Open **Find jobs** on the dashboard for native LinkedIn and Indeed searches. Search LinkedIn and Indeed from `/discovery` by role, location, work arrangement, and posting date. Results open on the selected board. Full-time senior roles around Boulder from the past week are the default. Paste a listing into the inbox to check its date, title, location eligibility, and published salary ceiling before reviewing qualifications. Verify Colorado eligibility in the listing for remote work. This workflow uses manual intake and links to the original listing for applying.

## Job discovery

Open **Manage supplemental employer boards** at the bottom of Job discovery. Add a company and the board identifier from its Greenhouse, Ashby, or Lever careers URL. Choose **Refresh** to import published postings. The board must support its provider's public listing API. Refreshing updates the existing posting by board and external ID. The page currently shows up to 100 recent open postings.

To refresh every registered board from the terminal, run `npm run discover`. Add `-- --starter-boards` to register Stripe, Ashby, and Palantir. The senior engineering shortlist is based on job titles and prioritizes nearby and remote location labels for review.

On macOS, `npm run discover:schedule -- install` registers a per-user job at 8:00 a.m. in the Mac's local timezone. Use `npm run discover:schedule -- run` to trigger it immediately, or `npm run discover:schedule -- stop` to unload it. The Mac must be available to run the job. Logs are under `~/Library/Logs/HuntTrack`.

## Candidate profile

Open **Candidate profile** on the dashboard to review imported evidence and approve or revoke individual facts. On macOS with Swift available, run `npm run resume:import -- /path/to/resume.pdf < /path/to/private-evidence.json`. The JSON maps each PDF filename to an array of objects with `category` and `wording` fields. Each quote must appear in the PDF. Imports start as drafts and repeated imports preserve existing reviews. Keep PDFs and manifests outside the repository.

## Tailored résumés

On macOS, **Prepare application draft** attempts to generate a résumé using the listing description and approved candidate facts. **Generate tailored résumé** on the saved application can retry or replace an unapproved draft. Paste the description in Find jobs for portals without a supported public lookup. A local `private/resume-profile.json` supplies `name`, `contact`, and a `roles` array of `headerId` and `bulletIds` referencing approved candidate facts. Keep the profile outside Git. With a configured source PDF template, HuntTrack preserves its design and reorders approved experience bullets. Matching profile strategies can also replace the headline, summary, and lead experience bullets with evidence-backed variations. The original-layout copy editor uses PyMuPDF in the private local environment (`python3 -m venv private/pdf-runtime` and `private/pdf-runtime/bin/pip install 'PyMuPDF>=1.25,<2'`). The single-column ATS renderer is a fallback for profiles without a template. The one-page PDF is stored with the application for exact preview and approval.

## Testing

Run light validation tests:

```bash
npm run test
```

## Project Structure

- `app/` routes and server actions
- `components/applications/` form, badges, quick actions, contacts
- `components/dashboard/` stats, filter bar, follow-up, table
- `components/ui/` reusable base UI components
- `lib/` database, validators, constants, query utilities
- `prisma/` schema and seed
- `tests/` validator tests

## Screenshots

Add screenshots after running locally:

- Dashboard (`/`)
- New Application (`/applications/new`)
- Application Details (`/applications/[id]`)

## Future Roadmap

- Duplicate job URL warning on create
- CSV export
- Kanban status board
- Paste-helper for quick field extraction

### Daily draft preparation and application outcomes

Run `npm run applications:prepare -- --dry-run` to preview the queue without writing to SQLite. Run `npm run applications:prepare` to prepare up to ten eligible drafts from the newest 100 inbox leads. LinkedIn job alerts are already filtered on the job board: the job does not re-screen them based on title, location, posting date, pay, or keyword overlap. Drafts still need a description to tailor against, a company and title, and a job link. Other inbox sources keep the optional local screening rules. LinkedIn alerts alone may not contain enough information; enrich the existing listing in Find jobs using the same URL. The job never submits an application.

HuntTrack writes each generated or manually attached application PDF to **Desktop → Job Search 2026** under its application filename. If that filename already contains a different PDF, HuntTrack keeps both versions and puts the new copy in a subfolder with the application ID and PDF hash. The copy has the same bytes as the PDF stored in HuntTrack.

Open the saved draft, review its exact PDF, and approve it before applying. After submission, record the channel, destination, confirmation, and any screening questions and answers. The immutable receipt links the exact PDF and stores the job description available at recording time. Keep confirmations and answers local and omit sensitive voluntary disclosures. Use **Application outcomes** to compare logged submissions with observed interview or offer progress by discovery source and submission channel. Unlogged submissions and historical records without a receipt are not counted.

### Assisted browser applications

For a saved application with an approved PDF and a posting URL, **Start assisted application** opens a prefilled message and the employer page in the Codex desktop app. Press Send in Codex to start the browser run. Review any prompts for missing answers or consent in that chat. Resume approval alone does not send anything, and the launch button is unavailable after a submission is recorded. This is an interactive Codex workflow, not an unattended submission worker.

### LinkedIn posting enrichment

The scheduled preparation run uses `npm run alerts:enrich -- --pending` to list recent imported leads needing review. It opens the actual listings in a supported browser, then sends verified posting data as JSON to `npm run alerts:enrich` before running draft preparation. Discovery shows published compensation and the posting source when available. Missing dates and pay remain unknown, and existing reviewed fields are not overwritten. Browser and database access are required; the run does not apply or bypass site restrictions.

## Privacy and local data

HuntTrack runs on localhost and does not require a HuntTrack account. Do not expose the local server to the public internet.
Keep real applications, phone numbers, employer screening answers, submission receipts, and job descriptions in your local SQLite database. Keep source and tailored PDFs, resume profiles, and credential files out of Git. The default database, PDFs, environment files, and private data folders are ignored.

LinkedIn and employer sign-ins are handled by the browser. The optional Gmail import uses your existing Codex Gmail connection; this repository does not include Gmail or browser credentials. The example environment file contains only a local SQLite path.
