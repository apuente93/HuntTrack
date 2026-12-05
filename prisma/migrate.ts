import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`PRAGMA foreign_keys = ON;`);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "JobApplication" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "company" TEXT NOT NULL,
      "roleTitle" TEXT NOT NULL,
      "jobUrl" TEXT,
      "source" TEXT,
      "location" TEXT,
      "workType" TEXT NOT NULL DEFAULT 'UNKNOWN',
      "salaryNotes" TEXT,
      "status" TEXT NOT NULL DEFAULT 'SAVED',
      "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
      "dateApplied" DATETIME,
      "followUpDate" DATETIME,
      "notes" TEXT,
      "recruiterContacted" BOOLEAN NOT NULL DEFAULT false,
      "hiringManagerContacted" BOOLEAN NOT NULL DEFAULT false,
      "referralAttempted" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL,
      CHECK ("workType" IN ('REMOTE','HYBRID','ONSITE','UNKNOWN')),
      CHECK ("status" IN ('SAVED','APPLIED','RECRUITER_MESSAGED','HIRING_MANAGER_MESSAGED','REFERRAL_REQUESTED','INTERVIEWING','OFFER','REJECTED','ARCHIVED')),
      CHECK ("priority" IN ('HIGH','MEDIUM','LOW'))
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Contact" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "jobApplicationId" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "title" TEXT,
      "contactType" TEXT NOT NULL,
      "linkedinUrl" TEXT,
      "email" TEXT,
      "notes" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL,
      CHECK ("contactType" IN ('RECRUITER','HIRING_MANAGER','REFERRAL','OTHER')),
      FOREIGN KEY ("jobApplicationId") REFERENCES "JobApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "ActivityLog" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "jobApplicationId" TEXT NOT NULL,
      "type" TEXT NOT NULL,
      "description" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK ("type" IN ('CREATED','UPDATED','STATUS_CHANGED','RECRUITER_CONTACTED','HIRING_MANAGER_CONTACTED','REFERRAL_ATTEMPTED','FOLLOW_UP_SET','NOTE_UPDATED')),
      FOREIGN KEY ("jobApplicationId") REFERENCES "JobApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);

  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "JobApplication_company_idx" ON "JobApplication"("company");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "JobApplication_status_idx" ON "JobApplication"("status");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "JobApplication_priority_idx" ON "JobApplication"("priority");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "JobApplication_followUpDate_idx" ON "JobApplication"("followUpDate");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Contact_jobApplicationId_idx" ON "Contact"("jobApplicationId");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Contact_contactType_idx" ON "Contact"("contactType");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "ActivityLog_jobApplicationId_idx" ON "ActivityLog"("jobApplicationId");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "ActivityLog_type_idx" ON "ActivityLog"("type");`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");`);

  await prisma.$transaction([
    prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "CompanyBoard" ("id" TEXT PRIMARY KEY NOT NULL, "company" TEXT NOT NULL, "provider" TEXT NOT NULL, "boardKey" TEXT NOT NULL, "lastAttemptAt" DATETIME, "lastSuccessAt" DATETIME, "lastError" TEXT)`),
    prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "JobPosting" ("id" TEXT PRIMARY KEY NOT NULL, "boardId" TEXT NOT NULL REFERENCES "CompanyBoard"("id") ON DELETE CASCADE ON UPDATE CASCADE, "externalId" TEXT NOT NULL, "title" TEXT NOT NULL, "location" TEXT, "applicationUrl" TEXT NOT NULL, "description" TEXT NOT NULL, "publishedAt" DATETIME, "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "lastSeenAt" DATETIME NOT NULL, "available" BOOLEAN NOT NULL DEFAULT true)`),
    prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "CompanyBoard_provider_boardKey_key" ON "CompanyBoard"("provider", "boardKey")`),
    prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "JobPosting_boardId_externalId_key" ON "JobPosting"("boardId", "externalId")`),
    prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "JobPosting_available_firstSeenAt_idx" ON "JobPosting"("available", "firstSeenAt")`)
  ]);

  await prisma.$transaction([
    prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "ResumeSource" ("id" TEXT PRIMARY KEY NOT NULL, "filename" TEXT NOT NULL, "importedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`),
    prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "CandidateFact" ("id" TEXT PRIMARY KEY NOT NULL, "sourceId" TEXT NOT NULL REFERENCES "ResumeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE, "category" TEXT NOT NULL, "originalWording" TEXT NOT NULL, "approvedWording" TEXT, "approvedAt" DATETIME, "updatedAt" DATETIME NOT NULL)`),
    prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "CandidateFact_sourceId_category_originalWording_key" ON "CandidateFact"("sourceId", "category", "originalWording")`)
  ]);

  await prisma.$transaction([
    prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "BoardLead" ("id" TEXT PRIMARY KEY NOT NULL, "source" TEXT NOT NULL, "listingUrl" TEXT NOT NULL, "company" TEXT NOT NULL, "title" TEXT NOT NULL, "location" TEXT NOT NULL, "eligibility" TEXT NOT NULL, "postedAt" DATETIME, "baseSalaryMax" INTEGER, "description" TEXT NOT NULL, "importedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`),
    prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "BoardLead_listingUrl_key" ON "BoardLead"("listingUrl")`)
  ]);

  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "ApprovedAnswer" ("key" TEXT PRIMARY KEY NOT NULL, "answer" TEXT NOT NULL, "updatedAt" DATETIME NOT NULL)`);

  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "ApplicationResume" ("applicationId" TEXT PRIMARY KEY NOT NULL REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE, "filename" TEXT NOT NULL, "sha256" TEXT NOT NULL, "pdf" BLOB NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "approvedAt" DATETIME, "submittedAt" DATETIME)`);

  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "ApplicationSubmission" ("applicationId" TEXT PRIMARY KEY NOT NULL REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE, "channel" TEXT NOT NULL, "destination" TEXT, "reference" TEXT, "submittedAt" DATETIME NOT NULL, "source" TEXT, "resumeFilename" TEXT NOT NULL, "resumeSha256" TEXT NOT NULL, "questionState" TEXT NOT NULL, "answers" JSONB NOT NULL, "jobDescription" TEXT)`);

  const leadColumns = await prisma.$queryRaw<Array<{ name: string }>>`PRAGMA table_info("BoardLead")`;
  if (!leadColumns.some(column => column.name === "applyUrl")) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "BoardLead" ADD COLUMN "applyUrl" TEXT`);
  }
  if (!leadColumns.some(column => column.name === "compensation")) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "BoardLead" ADD COLUMN "compensation" TEXT`);
  }
  if (!leadColumns.some(column => column.name === "detailsUrl")) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "BoardLead" ADD COLUMN "detailsUrl" TEXT`);
  }
  if (!leadColumns.some(column => column.name === "detailsCheckedAt")) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "BoardLead" ADD COLUMN "detailsCheckedAt" DATETIME`);
  }
  if (!leadColumns.some(column => column.name === "postedAtEstimated")) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "BoardLead" ADD COLUMN "postedAtEstimated" BOOLEAN NOT NULL DEFAULT false`);
  }
  console.log("SQLite schema ensured successfully.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
