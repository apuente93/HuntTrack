import { clsx, type ClassValue } from "clsx";
import { format, isToday, isTomorrow, isValid, startOfDay } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date?: Date | null) {
  if (!date || !isValid(date)) return "-";
  return format(date, "MMM d, yyyy");
}

export function getFollowUpBucket(date?: Date | null) {
  if (!date || !isValid(date)) return "none" as const;

  const today = startOfDay(new Date());
  const target = startOfDay(date);

  if (target < today) return "overdue" as const;
  if (isToday(target)) return "today" as const;
  if (isTomorrow(target)) return "upcoming" as const;
  return "upcoming" as const;
}
