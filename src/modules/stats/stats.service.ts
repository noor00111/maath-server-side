import type { BookingStatus, Role } from "@prisma/client";
import {
  addMonths,
  daysOfMonth,
  dhakaHour,
  dhakaToday,
  fromDbDate,
  toDbDate,
} from "../../shared/utils/dhakaTime.ts";
import * as bookingService from "../bookings/booking.service.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as statsRepository from "./stats.repository.ts";

const MONTHS_IN_CHART = 6;

function rightNow() {
  const today = dhakaToday();
  return { today, month: today.slice(0, 7), moment: { today: toDbDate(today), hour: dhakaHour() } };
}

export async function forPlayer(player: PublicUser) {
  await bookingService.expireHolds();
  const { moment } = rightNow();

  const [nextGame, hoursPlayed, totalSpent, waitingForPayment] = await Promise.all([
    statsRepository.findNextGame(player.id, moment),
    statsRepository.countPlayed(player.id, moment),
    statsRepository.sumSpent(player.id),
    statsRepository.countWaiting(player.id),
  ]);

  return { nextGame, hoursPlayed, totalSpent, waitingForPayment };
}

export async function forOwner(owner: PublicUser) {
  const { today, month } = rightNow();
  const from = toDbDate(`${month}-01`);
  const to = toDbDate(`${addMonths(month, 1)}-01`);

  const [perDay, busiestHour, needsAnswer, gamesToday] = await Promise.all([
    statsRepository.revenuePerDay(owner.id, from, to),
    statsRepository.findBusiestHour(owner.id),
    statsRepository.countWaitingForOwner(owner.id),
    statsRepository.countGamesOn(owner.id, toDbDate(today)),
  ]);

  const byDate = new Map(perDay.map((row) => [fromDbDate(row.bookingDate), row]));
  const days = daysOfMonth(month).map((date) => ({
    date,
    bookings: byDate.get(date)?._count._all ?? 0,
    revenue: byDate.get(date)?._sum.amount ?? 0,
  }));

  return {
    month,
    revenue: days.reduce((sum, day) => sum + day.revenue, 0),
    bookings: days.reduce((sum, day) => sum + day.bookings, 0),
    needsAnswer,
    gamesToday,
    busiestHour,
    days,
  };
}

function countsBy<K extends string>(keys: readonly K[], rows: { key: K; count: number }[]) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const row of rows) counts[row.key] = row.count;
  return counts;
}

const ROLES: Role[] = ["PLAYER", "OWNER", "ADMIN"];
const STATUSES: BookingStatus[] = ["PENDING", "PAID", "APPROVED", "COMPLETED", "DECLINED", "CANCELLED", "EXPIRED"];

export async function forAdmin() {
  await bookingService.expireHolds();
  const { month } = rightNow();
  const firstMonth = addMonths(month, 1 - MONTHS_IN_CHART);

  const [roles, blocked, turfs, statuses, perMonth, collected, refundsDue] = await Promise.all([
    statsRepository.countUsersByRole(),
    statsRepository.countBlockedUsers(),
    statsRepository.countTurfs(),
    statsRepository.countBookingsByStatus(),
    statsRepository.revenuePerMonth(toDbDate(`${firstMonth}-01`)),
    statsRepository.sumCollected(),
    statsRepository.countRefundsDue(),
  ]);

  const byRole = countsBy(ROLES, roles.map((row) => ({ key: row.role, count: row._count._all })));
  const byStatus = countsBy(STATUSES, statuses.map((row) => ({ key: row.status, count: row._count._all })));

  const byMonth = new Map(perMonth.map((row) => [row.month, row]));
  const months = Array.from({ length: MONTHS_IN_CHART }, (_, index) => {
    const key = addMonths(firstMonth, index);
    return { month: key, revenue: byMonth.get(key)?.revenue ?? 0, bookings: byMonth.get(key)?.bookings ?? 0 };
  });

  return {
    users: { total: ROLES.reduce((sum, role) => sum + byRole[role], 0), byRole, blocked },
    turfs: { ...turfs, hidden: turfs.total - turfs.listed },
    bookings: { total: STATUSES.reduce((sum, status) => sum + byStatus[status], 0), byStatus },
    revenue: { thisMonth: months.at(-1)?.revenue ?? 0, months },
    payments: { collected: collected.amount, count: collected.payments, refundsDue },
  };
}
