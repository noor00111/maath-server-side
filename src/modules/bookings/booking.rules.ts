import type { BookingStatus, Turf } from "@prisma/client";
import { AppError } from "../../shared/errors/AppError.ts";
import { addDays, dhakaToday, slotStart } from "../../shared/utils/dhakaTime.ts";

export const HOLD_MINUTES = 30;
export const DAYS_AHEAD = 14;
export const EVENING_HOUR = 17;

export const ACTIVE_STATUSES: BookingStatus[] = ["PENDING", "PAID", "APPROVED", "COMPLETED"];
export const PAID_STATUSES: BookingStatus[] = ["PAID", "APPROVED", "COMPLETED"];
export const CLOSED_STATUSES: BookingStatus[] = ["DECLINED", "CANCELLED", "EXPIRED"];

type Moves = Partial<Record<BookingStatus, BookingStatus[]>>;

export const TRANSITIONS = {
  OWNER: { PAID: ["APPROVED", "DECLINED"], APPROVED: ["COMPLETED"] },
  PLAYER: { PENDING: ["CANCELLED"] },
} satisfies Record<"OWNER" | "PLAYER", Moves>;

type OpeningHours = Pick<Turf, "openHour" | "closeHour">;

export type SlotStatus = "free" | "taken" | "past";

export function canMove(role: keyof typeof TRANSITIONS, from: BookingStatus, to: BookingStatus) {
  const moves: Moves = TRANSITIONS[role];
  return moves[from]?.includes(to) ?? false;
}

export function lastBookableDate(now = new Date()) {
  return addDays(dhakaToday(now), DAYS_AHEAD - 1);
}

export function assertBookableDate(date: string, now = new Date()) {
  if (date < dhakaToday(now) || date > lastBookableDate(now)) {
    throw new AppError(400, `Pick a day in the next ${DAYS_AHEAD} days`);
  }
}

export function assertBookableSlot(turf: OpeningHours, date: string, hour: number, now = new Date()) {
  assertBookableDate(date, now);
  if (hour < turf.openHour || hour >= turf.closeHour) throw new AppError(400, "The turf is closed at that hour");
  if (slotStart(date, hour) <= now) throw new AppError(400, "That hour has already started");
}

export function gameHasEnded(date: string, hour: number, now = new Date()) {
  return slotStart(date, hour + 1) <= now;
}

export function buildSlots(turf: OpeningHours, date: string, takenHours: number[], now = new Date()) {
  const taken = new Set(takenHours);

  return Array.from({ length: turf.closeHour - turf.openHour }, (_, index) => {
    const hour = turf.openHour + index;
    let status: SlotStatus = "free";
    if (slotStart(date, hour) <= now) status = "past";
    else if (taken.has(hour)) status = "taken";
    return { hour, status };
  });
}
