import { TZDate } from "@date-fns/tz";
import { addDays as addCalendarDays, format } from "date-fns";
import { TIME_ZONE } from "@/shared/constants/app.constants";

// Calendar dates are "YYYY-MM-DD" strings in TIME_ZONE (SPEC 4.1).
const DATE_FORMAT = "yyyy-MM-dd";

export function today(now: Date = new Date()): string {
  return format(new TZDate(now.getTime(), TIME_ZONE), DATE_FORMAT);
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return format(addCalendarDays(new TZDate(year, month - 1, day, TIME_ZONE), days), DATE_FORMAT);
}
