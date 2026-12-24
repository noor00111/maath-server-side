const HOUR_MS = 60 * 60 * 1000;
const DHAKA_OFFSET_MS = 6 * HOUR_MS;

export function toDbDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function fromDbDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function isRealDate(date: string) {
  const parsed = toDbDate(date);
  return !Number.isNaN(parsed.getTime()) && fromDbDate(parsed) === date;
}

export function dhakaToday(now = new Date()) {
  return fromDbDate(new Date(now.getTime() + DHAKA_OFFSET_MS));
}

export function addDays(date: string, days: number) {
  const day = toDbDate(date);
  day.setUTCDate(day.getUTCDate() + days);
  return fromDbDate(day);
}

export function slotStart(date: string, hour: number) {
  return new Date(toDbDate(date).getTime() + hour * HOUR_MS - DHAKA_OFFSET_MS);
}

export function minutesFromNow(minutes: number, now = new Date()) {
  return new Date(now.getTime() + minutes * 60 * 1000);
}

export function dhakaHour(now = new Date()) {
  return new Date(now.getTime() + DHAKA_OFFSET_MS).getUTCHours();
}

export function addMonths(month: string, months: number) {
  const day = toDbDate(`${month}-01`);
  day.setUTCMonth(day.getUTCMonth() + months);
  return fromDbDate(day).slice(0, 7);
}

export function daysOfMonth(month: string) {
  const days: string[] = [];
  for (let day = `${month}-01`; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  return days;
}
