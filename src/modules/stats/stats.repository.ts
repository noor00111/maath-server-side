import { Prisma } from "@prisma/client";
import { prisma } from "../../db/index.ts";
import { CLOSED_STATUSES, PAID_STATUSES } from "../bookings/booking.rules.ts";

export type Moment = {
  today: Date;
  hour: number;
};

const notOver = ({ today, hour }: Moment): Prisma.BookingWhereInput => ({
  OR: [{ bookingDate: { gt: today } }, { bookingDate: today, startHour: { gte: hour } }],
});

const over = ({ today, hour }: Moment): Prisma.BookingWhereInput => ({
  OR: [{ bookingDate: { lt: today } }, { bookingDate: today, startHour: { lt: hour } }],
});

const paidOnOwnerTurfs = (ownerId: string): Prisma.BookingWhereInput => ({
  turf: { ownerId },
  status: { in: PAID_STATUSES },
});

export function findNextGame(playerId: string, now: Moment) {
  return prisma.booking.findFirst({
    where: { playerId, status: { in: ["PAID", "APPROVED"] }, ...notOver(now) },
    include: { turf: { select: { name: true, slug: true, area: true, address: true } } },
    orderBy: [{ bookingDate: "asc" }, { startHour: "asc" }],
  });
}

export function countPlayed(playerId: string, now: Moment) {
  return prisma.booking.count({ where: { playerId, status: { in: ["APPROVED", "COMPLETED"] }, ...over(now) } });
}

export async function sumSpent(playerId: string) {
  const result = await prisma.booking.aggregate({
    where: { playerId, status: { in: PAID_STATUSES } },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
}

export function countWaiting(playerId: string) {
  return prisma.booking.count({ where: { playerId, status: "PENDING" } });
}

export function revenuePerDay(ownerId: string, from: Date, to: Date) {
  return prisma.booking.groupBy({
    by: ["bookingDate"],
    where: { ...paidOnOwnerTurfs(ownerId), bookingDate: { gte: from, lt: to } },
    _sum: { amount: true },
    _count: { _all: true },
    orderBy: { bookingDate: "asc" },
  });
}

export async function findBusiestHour(ownerId: string) {
  const [top] = await prisma.booking.groupBy({
    by: ["startHour"],
    where: paidOnOwnerTurfs(ownerId),
    _count: { _all: true },
    orderBy: [{ _count: { startHour: "desc" } }, { startHour: "asc" }],
    take: 1,
  });
  return top ? { hour: top.startHour, bookings: top._count._all } : null;
}

export function countWaitingForOwner(ownerId: string) {
  return prisma.booking.count({ where: { turf: { ownerId }, status: "PAID" } });
}

export function countGamesOn(ownerId: string, day: Date) {
  return prisma.booking.count({ where: { ...paidOnOwnerTurfs(ownerId), bookingDate: day } });
}

export function countUsersByRole() {
  return prisma.user.groupBy({ by: ["role"], _count: { _all: true } });
}

export function countBlockedUsers() {
  return prisma.user.count({ where: { status: "BLOCKED" } });
}

export async function countTurfs() {
  const [total, listed] = await Promise.all([
    prisma.turf.count(),
    prisma.turf.count({ where: { isActive: true, owner: { status: "ACTIVE" } } }),
  ]);
  return { total, listed };
}

export function countBookingsByStatus() {
  return prisma.booking.groupBy({ by: ["status"], _count: { _all: true } });
}

type MonthRow = {
  month: string;
  revenue: number;
  bookings: number;
};

export function revenuePerMonth(from: Date) {
  return prisma.$queryRaw<MonthRow[]>`
    SELECT to_char("bookingDate", 'YYYY-MM') AS month,
           SUM("amount")::int AS revenue,
           COUNT(*)::int AS bookings
    FROM "Booking"
    WHERE "status"::text IN (${Prisma.join(PAID_STATUSES)})
      AND "bookingDate" >= ${from}
    GROUP BY month
    ORDER BY month
  `;
}

export async function sumCollected() {
  const result = await prisma.payment.aggregate({
    where: { status: "VALID" },
    _sum: { amount: true },
    _count: { _all: true },
  });
  return { amount: result._sum.amount ?? 0, payments: result._count._all };
}

export function countRefundsDue() {
  return prisma.payment.count({ where: { status: "VALID", booking: { status: { in: CLOSED_STATUSES } } } });
}
