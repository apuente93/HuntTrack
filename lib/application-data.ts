import { ApplicationStatus, Prisma } from "@prisma/client";
import { addDays, endOfDay, startOfDay } from "date-fns";
import { db } from "@/lib/db";

export type DashboardFilters = {
  search?: string;
  status?: string;
  priority?: string;
  source?: string;
  workType?: string;
  sort?: string;
};

const appInclude = {
  contacts: true,
  activityLogs: {
    take: 10,
    orderBy: { createdAt: "desc" as const }
  }
} satisfies Prisma.JobApplicationInclude;

export async function listApplications(filters: DashboardFilters) {
  const where: Prisma.JobApplicationWhereInput = {
    AND: [
      filters.status ? { status: filters.status as ApplicationStatus } : {},
      filters.priority ? { priority: filters.priority as any } : {},
      filters.workType ? { workType: filters.workType as any } : {},
      filters.source ? { source: filters.source } : {},
      filters.search
        ? {
            OR: [
              { company: { contains: filters.search } },
              { roleTitle: { contains: filters.search } },
              { notes: { contains: filters.search } },
              {
                contacts: {
                  some: { name: { contains: filters.search } }
                }
              }
            ]
          }
        : {}
    ]
  };

  const orderBy =
    filters.sort === "applied_desc"
      ? [{ dateApplied: "desc" as const }]
      : filters.sort === "followup_asc"
        ? [{ followUpDate: "asc" as const }]
        : filters.sort === "company_asc"
          ? [{ company: "asc" as const }]
          : filters.sort === "priority"
            ? [{ priority: "asc" as const }, { updatedAt: "desc" as const }]
            : [{ updatedAt: "desc" as const }];

  return db.jobApplication.findMany({
    where,
    orderBy,
    include: appInclude
  });
}

export async function getDashboardStats() {
  const [total, applied, interviewing, offers] = await Promise.all([
    db.jobApplication.count(),
    db.jobApplication.count({ where: { status: ApplicationStatus.APPLIED } }),
    db.jobApplication.count({ where: { status: ApplicationStatus.INTERVIEWING } }),
    db.jobApplication.count({ where: { status: ApplicationStatus.OFFER } })
  ]);

  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());

  const overdueCount = await db.jobApplication.count({
    where: {
      followUpDate: { lt: todayStart },
      status: { notIn: [ApplicationStatus.REJECTED, ApplicationStatus.ARCHIVED] }
    }
  });

  return { total, applied, interviewing, offers, overdueCount };
}

export async function getFollowUpBuckets() {
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  const nextWeek = endOfDay(addDays(new Date(), 7));

  const baseWhere = {
    status: { notIn: [ApplicationStatus.REJECTED, ApplicationStatus.ARCHIVED] }
  };

  const [overdue, dueToday, upcoming] = await Promise.all([
    db.jobApplication.findMany({
      where: {
        ...baseWhere,
        followUpDate: { lt: todayStart }
      },
      orderBy: { followUpDate: "asc" },
      take: 5
    }),
    db.jobApplication.findMany({
      where: {
        ...baseWhere,
        followUpDate: { gte: todayStart, lte: todayEnd }
      },
      orderBy: { followUpDate: "asc" },
      take: 5
    }),
    db.jobApplication.findMany({
      where: {
        ...baseWhere,
        followUpDate: { gt: todayEnd, lte: nextWeek }
      },
      orderBy: { followUpDate: "asc" },
      take: 5
    })
  ]);

  return { overdue, dueToday, upcoming };
}

export async function listDistinctSources() {
  const rows = await db.jobApplication.findMany({
    distinct: ["source"],
    select: { source: true },
    where: { source: { not: null } }
  });

  return rows.map((row) => row.source).filter((source): source is string => Boolean(source));
}

export async function getApplicationById(id: string) {
  return db.jobApplication.findUnique({
    where: { id },
    include: {
      contacts: {
        orderBy: { createdAt: "asc" }
      },
      activityLogs: {
        orderBy: { createdAt: "desc" }
      }
    }
  });
}
