import type { PaymentStatus, Prisma } from "@prisma/client";
import { prisma, type DbClient } from "../../db/index.ts";
import { CLOSED_STATUSES } from "../bookings/booking.rules.ts";

const forAdmin = {
  booking: {
    select: {
      id: true,
      bookingDate: true,
      startHour: true,
      status: true,
      turf: { select: { name: true, slug: true } },
    },
  },
  player: { select: { name: true, email: true } },
} satisfies Prisma.PaymentInclude;

export function create(data: Prisma.PaymentUncheckedCreateInput, db: DbClient = prisma) {
  return db.payment.create({ data });
}

export function findByTranId(tranId: string, db: DbClient = prisma) {
  return db.payment.findUnique({ where: { tranId } });
}

export function findPaidForBooking(bookingId: string, db: DbClient = prisma) {
  return db.payment.findFirst({ where: { bookingId, status: "VALID" }, orderBy: { paidAt: "desc" } });
}

type ValidPayment = {
  tranId: string;
  valId: string;
  method: string | null;
};

export async function markValid({ tranId, valId, method }: ValidPayment, db: DbClient = prisma) {
  const { count } = await db.payment.updateMany({
    where: { tranId, status: { not: "VALID" } },
    data: { status: "VALID", valId, method, paidAt: new Date() },
  });
  return count === 1;
}

export async function markClosed(tranId: string, status: "FAILED" | "CANCELLED", db: DbClient = prisma) {
  const { count } = await db.payment.updateMany({ where: { tranId, status: "INITIATED" }, data: { status } });
  return count === 1;
}

type ListArgs = {
  status?: PaymentStatus;
  refundDue: boolean;
  skip: number;
  take: number;
};

export async function findMany({ status, refundDue, skip, take }: ListArgs) {
  const where: Prisma.PaymentWhereInput = refundDue
    ? { status: "VALID", booking: { status: { in: CLOSED_STATUSES } } }
    : { status };

  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({ where, include: forAdmin, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take }),
    prisma.payment.count({ where }),
  ]);

  return { payments, total };
}
