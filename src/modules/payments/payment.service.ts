import { randomBytes } from "node:crypto";
import type { Payment } from "@prisma/client";
import { prisma } from "../../db/index.ts";
import { AppError } from "../../shared/errors/AppError.ts";
import { fromDbDate } from "../../shared/utils/dhakaTime.ts";
import { paginationMeta, toSkip } from "../../shared/utils/pagination.ts";
import * as bookingService from "../bookings/booking.service.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as paymentRepository from "./payment.repository.ts";
import type { ListPaymentsQuery } from "./payment.validation.ts";
import * as sslcommerz from "./sslcommerz.client.ts";
import type { Validation } from "./sslcommerz.client.ts";

export type PaymentResult = "success" | "failed" | "cancelled";

function newTranId() {
  return `MAATH${Date.now()}${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function startPayment(player: PublicUser, bookingId: string) {
  const booking = await bookingService.getPayableBooking(player, bookingId);
  const tranId = newTranId();

  await paymentRepository.create({ bookingId: booking.id, playerId: player.id, tranId, amount: booking.amount });

  try {
    const url = await sslcommerz.createSession({
      tranId,
      amount: booking.amount,
      productName: `${booking.turf.name}, ${fromDbDate(booking.bookingDate)} at ${booking.startHour}:00`,
      customer: { name: player.name, email: player.email, phone: player.phone },
    });
    return { url };
  } catch (err) {
    await paymentRepository.markClosed(tranId, "FAILED");
    throw err;
  }
}

function isGenuine(check: Validation | null, payment: Payment): check is Validation {
  return (
    check !== null &&
    (check.status === "VALID" || check.status === "VALIDATED") &&
    check.tranId === payment.tranId &&
    check.amount === payment.amount &&
    check.currency === "BDT"
  );
}

async function confirmPayment(payment: Payment, check: Validation) {
  const bookingMoved = await prisma.$transaction(async (tx) => {
    const firstTime = await paymentRepository.markValid(
      { tranId: payment.tranId, valId: check.valId, method: check.method },
      tx,
    );
    if (!firstTime) return true;
    return bookingService.markPaid(payment.bookingId, tx);
  });

  if (!bookingMoved) await bookingService.reclaimExpired(payment.bookingId);
}

export async function finishPayment(tranId: string, valId: string | undefined): Promise<PaymentResult> {
  const payment = await paymentRepository.findByTranId(tranId);
  if (!payment || !valId) return "failed";

  const check = await sslcommerz.validate(valId);
  if (!isGenuine(check, payment)) return "failed";

  await confirmPayment(payment, check);
  return "success";
}

export async function closePayment(tranId: string, status: "FAILED" | "CANCELLED") {
  await paymentRepository.markClosed(tranId, status);
}

export async function bookingIdFor(tranId: string) {
  const payment = await paymentRepository.findByTranId(tranId);
  return payment?.bookingId ?? null;
}

export async function listPayments({ page, limit, ...filters }: ListPaymentsQuery) {
  const { payments, total } = await paymentRepository.findMany({ ...filters, skip: toSkip(page, limit), take: limit });
  return { payments, meta: paginationMeta(page, limit, total) };
}

export async function getReceipt(player: PublicUser, bookingId: string) {
  const booking = await bookingService.getMyBooking(player, bookingId);
  const payment = await paymentRepository.findPaidForBooking(bookingId);
  if (!booking || !payment) throw new AppError(404, "There's no payment for this booking yet");
  return { booking, payment, player };
}

export type Receipt = Awaited<ReturnType<typeof getReceipt>>;
