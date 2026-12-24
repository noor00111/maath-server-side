import type { BookingStatus, Prisma } from "@prisma/client";
import { prisma, type DbClient } from "../../db/index.ts";
import { ACTIVE_STATUSES } from "./booking.rules.ts";

const latestPayment = {
  select: { status: true, method: true, amount: true, paidAt: true },
  orderBy: { createdAt: "desc" },
  take: 1,
} satisfies Prisma.Booking$paymentsArgs;

const withTurf = {
  turf: { select: { id: true, slug: true, name: true, area: true, address: true, sports: true, images: true } },
  payments: latestPayment,
  review: { select: { id: true, rating: true, comment: true } },
} satisfies Prisma.BookingInclude;

const withTurfAndPlayer = {
  turf: { select: { id: true, slug: true, name: true, area: true } },
  player: { select: { name: true, email: true, phone: true } },
  payments: latestPayment,
} satisfies Prisma.BookingInclude;

const newestGameFirst = [
  { bookingDate: "desc" },
  { startHour: "desc" },
  { createdAt: "desc" },
] satisfies Prisma.BookingOrderByWithRelationInput[];

type Page = {
  skip: number;
  take: number;
};

export function insert(data: Prisma.BookingUncheckedCreateInput, db: DbClient = prisma) {
  return db.booking.create({ data, include: withTurf });
}

export function expireOldHolds(db: DbClient = prisma) {
  return db.booking.updateMany({
    where: { status: "PENDING", holdExpiresAt: { lt: new Date() } },
    data: { status: "EXPIRED" },
  });
}

export async function findTakenHours(turfId: string, bookingDate: Date, db: DbClient = prisma) {
  const rows = await db.booking.findMany({
    where: { turfId, bookingDate, status: { in: ACTIVE_STATUSES } },
    select: { startHour: true },
  });
  return rows.map((row) => row.startHour);
}

export function findTakenSlots(turfIds: string[], bookingDate: Date, db: DbClient = prisma) {
  return db.booking.findMany({
    where: { turfId: { in: turfIds }, bookingDate, status: { in: ACTIVE_STATUSES } },
    select: { turfId: true, startHour: true },
  });
}

export function findById(id: string, db: DbClient = prisma) {
  return db.booking.findUnique({ where: { id }, include: { turf: { select: { ownerId: true, name: true } } } });
}

export function findForPlayer(id: string, db: DbClient = prisma) {
  return db.booking.findUnique({ where: { id }, include: withTurf });
}

export function findForOwner(id: string, db: DbClient = prisma) {
  return db.booking.findUnique({ where: { id }, include: withTurfAndPlayer });
}

export async function moveStatus(id: string, from: BookingStatus, to: BookingStatus, db: DbClient = prisma) {
  const { count } = await db.booking.updateMany({ where: { id, status: from }, data: { status: to } });
  return count === 1;
}

export async function markPaid(id: string, db: DbClient = prisma) {
  const { count } = await db.booking.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "PAID", holdExpiresAt: null },
  });
  return count === 1;
}

export async function reclaimExpired(id: string, db: DbClient = prisma) {
  const { count } = await db.booking.updateMany({
    where: { id, status: "EXPIRED" },
    data: { status: "PAID", holdExpiresAt: null },
  });
  return count === 1;
}

export async function updatePending(id: string, data: Prisma.BookingUpdateManyMutationInput, db: DbClient = prisma) {
  const { count } = await db.booking.updateMany({ where: { id, status: "PENDING" }, data });
  return count === 1;
}

export async function findManyForPlayer(playerId: string, { skip, take }: Page) {
  const where: Prisma.BookingWhereInput = { playerId };

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({ where, include: withTurf, orderBy: newestGameFirst, skip, take }),
    prisma.booking.count({ where }),
  ]);

  return { bookings, total };
}

type OwnerFilters = Page & {
  ownerId: string;
  status?: BookingStatus;
  turfId?: string;
  bookingDate?: Date;
};

export async function findManyForOwner({ ownerId, status, turfId, bookingDate, skip, take }: OwnerFilters) {
  const where: Prisma.BookingWhereInput = {
    turf: { ownerId },
    ...(status && { status }),
    ...(turfId && { turfId }),
    ...(bookingDate && { bookingDate }),
  };

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({ where, include: withTurfAndPlayer, orderBy: newestGameFirst, skip, take }),
    prisma.booking.count({ where }),
  ]);

  return { bookings, total };
}

export async function findManyForAdmin({ status, skip, take }: Page & { status?: BookingStatus }) {
  const where: Prisma.BookingWhereInput = status ? { status } : {};

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({ where, include: withTurfAndPlayer, orderBy: newestGameFirst, skip, take }),
    prisma.booking.count({ where }),
  ]);

  return { bookings, total };
}
