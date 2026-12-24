import type { DbClient } from "../../db/index.ts";
import { AppError } from "../../shared/errors/AppError.ts";
import { isUniqueViolation } from "../../shared/errors/dbErrors.ts";
import { dhakaToday, fromDbDate, minutesFromNow, toDbDate } from "../../shared/utils/dhakaTime.ts";
import { paginationMeta, toSkip } from "../../shared/utils/pagination.ts";
import * as turfService from "../turfs/turf.service.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as bookingRepository from "./booking.repository.ts";
import {
  EVENING_HOUR,
  HOLD_MINUTES,
  assertBookableDate,
  assertBookableSlot,
  buildSlots,
  canMove,
  gameHasEnded,
} from "./booking.rules.ts";
import type {
  AllBookingsQuery,
  ChangeStatusBody,
  CreateBookingBody,
  MyBookingsQuery,
  OwnerBookingsQuery,
  UpdateBookingBody,
} from "./booking.validation.ts";

const TURFS_TO_CHECK_TONIGHT = 20;

const verbs: Record<ChangeStatusBody["status"], string> = {
  APPROVED: "approved",
  DECLINED: "declined",
  COMPLETED: "marked completed",
};

export async function getSlots(turfId: string, date: string) {
  const turf = await turfService.getActiveTurfById(turfId);
  assertBookableDate(date);
  await bookingRepository.expireOldHolds();
  const takenHours = await bookingRepository.findTakenHours(turf.id, toDbDate(date));
  return { date, slots: buildSlots(turf, date, takenHours) };
}

export async function listOpenTonight(limit: number) {
  const today = dhakaToday();
  const turfs = await turfService.listOpenTurfs(TURFS_TO_CHECK_TONIGHT);
  await bookingRepository.expireOldHolds();
  const taken = await bookingRepository.findTakenSlots(
    turfs.map((turf) => turf.id),
    toDbDate(today),
  );

  const open = turfs
    .map((turf) => {
      const takenHours = taken.filter((slot) => slot.turfId === turf.id).map((slot) => slot.startHour);
      const hours = buildSlots(turf, today, takenHours)
        .filter((slot) => slot.status === "free" && slot.hour >= EVENING_HOUR)
        .map((slot) => slot.hour);
      return { turf, hours };
    })
    .filter((row) => row.hours.length > 0)
    .slice(0, limit);

  return { date: today, turfs: open };
}

export async function createBooking(player: PublicUser, { turfId, date, startHour, ...details }: CreateBookingBody) {
  const turf = await turfService.getActiveTurfById(turfId);
  assertBookableSlot(turf, date, startHour);
  await bookingRepository.expireOldHolds();

  try {
    return await bookingRepository.insert({
      turfId: turf.id,
      playerId: player.id,
      bookingDate: toDbDate(date),
      startHour,
      amount: turf.pricePerHour,
      ...details,
      holdExpiresAt: minutesFromNow(HOLD_MINUTES),
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError(409, "Slot already taken");
    throw err;
  }
}

export function expireHolds() {
  return bookingRepository.expireOldHolds();
}

async function getOwnBooking(player: PublicUser, id: string) {
  await bookingRepository.expireOldHolds();
  const booking = await bookingRepository.findById(id);
  if (!booking) throw new AppError(404, "Booking not found");
  if (booking.playerId !== player.id) throw new AppError(403, "Not your booking");
  return booking;
}

export async function getMyBooking(player: PublicUser, id: string) {
  await getOwnBooking(player, id);
  return bookingRepository.findForPlayer(id);
}

export async function getPayableBooking(player: PublicUser, id: string) {
  const booking = await getOwnBooking(player, id);
  if (booking.status === "EXPIRED") throw new AppError(409, "Your hold ran out. Pick the slot again");
  if (booking.status !== "PENDING") throw new AppError(409, "This booking is already paid or closed");
  return booking;
}

export function markPaid(id: string, tx: DbClient) {
  return bookingRepository.markPaid(id, tx);
}

export async function reclaimExpired(id: string) {
  try {
    return await bookingRepository.reclaimExpired(id);
  } catch (err) {
    if (isUniqueViolation(err)) return false;
    throw err;
  }
}

export async function updateMyBooking(player: PublicUser, id: string, body: UpdateBookingBody) {
  const booking = await getOwnBooking(player, id);
  const updated = booking.status === "PENDING" && (await bookingRepository.updatePending(id, body));
  if (!updated) throw new AppError(409, "You can only change a booking before it's paid");
  return bookingRepository.findForPlayer(id);
}

export async function cancelMyBooking(player: PublicUser, id: string) {
  const booking = await getOwnBooking(player, id);
  const cancelled =
    canMove("PLAYER", booking.status, "CANCELLED") &&
    (await bookingRepository.moveStatus(id, booking.status, "CANCELLED"));
  if (!cancelled) throw new AppError(409, "Only unpaid bookings can be cancelled");
  return bookingRepository.findForPlayer(id);
}

export async function changeStatus(owner: PublicUser, id: string, to: ChangeStatusBody["status"]) {
  const booking = await bookingRepository.findById(id);
  if (!booking) throw new AppError(404, "Booking not found");
  if (booking.turf.ownerId !== owner.id) throw new AppError(403, "This booking isn't for your turf");

  if (!canMove("OWNER", booking.status, to)) {
    throw new AppError(409, `This booking is ${booking.status.toLowerCase()}, so it can't be ${verbs[to]}`);
  }
  if (to === "COMPLETED" && !gameHasEnded(fromDbDate(booking.bookingDate), booking.startHour)) {
    throw new AppError(409, "You can mark it completed after the game ends");
  }

  const moved = await bookingRepository.moveStatus(id, booking.status, to);
  if (!moved) throw new AppError(409, "This booking was just changed. Reload and try again");
  return bookingRepository.findForOwner(id);
}

export async function listMine(player: PublicUser, { page, limit }: MyBookingsQuery) {
  await bookingRepository.expireOldHolds();
  const { bookings, total } = await bookingRepository.findManyForPlayer(player.id, {
    skip: toSkip(page, limit),
    take: limit,
  });
  return { bookings, meta: paginationMeta(page, limit, total) };
}

export async function listForOwner(owner: PublicUser, { status, turfId, date, page, limit }: OwnerBookingsQuery) {
  await bookingRepository.expireOldHolds();
  const { bookings, total } = await bookingRepository.findManyForOwner({
    ownerId: owner.id,
    status,
    turfId,
    bookingDate: date ? toDbDate(date) : undefined,
    skip: toSkip(page, limit),
    take: limit,
  });
  return { bookings, meta: paginationMeta(page, limit, total) };
}

export async function listAll({ status, page, limit }: AllBookingsQuery) {
  await bookingRepository.expireOldHolds();
  const { bookings, total } = await bookingRepository.findManyForAdmin({
    status,
    skip: toSkip(page, limit),
    take: limit,
  });
  return { bookings, meta: paginationMeta(page, limit, total) };
}
