import type { Writable } from "node:stream";
import type { BookingStatus } from "@prisma/client";
import PDFDocument from "pdfkit";
import type { Receipt } from "./payment.service.ts";

const colors = {
  ink: "#2F3B27",
  soft: "#4E5E42",
  line: "#E2E5DE",
  lime: "#F2F098",
};

const statusText: Record<BookingStatus, string> = {
  PENDING: "Waiting for payment",
  PAID: "Paid, waiting for the owner to approve",
  APPROVED: "Approved by the owner",
  COMPLETED: "Played",
  DECLINED: "Declined by the owner. This payment will be refunded",
  CANCELLED: "Cancelled. This payment will be refunded",
  EXPIRED: "The hold ran out before payment. This payment will be refunded",
};

const gameDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const paidDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
const paidTime = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });

function hourLabel(hour: number) {
  const suffix = hour < 12 || hour === 24 ? "AM" : "PM";
  return `${hour % 12 || 12} ${suffix}`;
}

function taka(amount: number) {
  return `BDT ${amount.toLocaleString("en-US")}`;
}

export function receiptFileName({ payment }: Receipt) {
  return `maath-receipt-${payment.tranId}.pdf`;
}

export function writeReceipt({ booking, payment, player }: Receipt, out: Writable) {
  const doc = new PDFDocument({ size: "A4", margin: 56, info: { Title: "Maath receipt", Author: "Maath" } });
  doc.pipe(out);

  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;

  doc.fillColor(colors.ink).font("Helvetica-Bold").fontSize(26).text("Maath", left, 56);
  doc.font("Helvetica").fontSize(11).fillColor(colors.soft).text("Turf and court booking in Chittagong", left, 88);
  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .fillColor(colors.ink)
    .text("Payment receipt", left, 60, { width, align: "right" });
  doc.font("Helvetica").fontSize(10).fillColor(colors.soft).text(payment.tranId, left, 80, { width, align: "right" });

  doc.rect(left, 120, width, 6).fill(colors.lime);

  doc.font("Helvetica").fontSize(12).fillColor(colors.soft).text("Amount paid", left, 150);
  doc.font("Helvetica-Bold").fontSize(32).fillColor(colors.ink).text(taka(payment.amount), left, 168);

  const rows: [string, string][] = [
    ["Turf", booking.turf.name],
    ["Address", `${booking.turf.area}, ${booking.turf.address}`],
    ["Game", `${gameDay.format(booking.bookingDate)}, ${hourLabel(booking.startHour)} to ${hourLabel(booking.startHour + 1)}`],
    ["Team", booking.teamName ?? "Not added"],
    ["Booked by", `${player.name} (${player.email})`],
    ["Paid with", payment.method ?? "SSLCommerz"],
    ["Paid on", payment.paidAt ? `${paidDay.format(payment.paidAt)}, ${paidTime.format(payment.paidAt)}` : "Not recorded"],
    ["Transaction ID", payment.tranId],
    ["Booking ID", booking.id],
    ["Booking status", statusText[booking.status]],
  ];

  const labelWidth = 130;
  let y = 230;

  for (const [label, value] of rows) {
    doc.moveTo(left, y).lineTo(left + width, y).lineWidth(1).strokeColor(colors.line).stroke();
    y += 12;
    doc.font("Helvetica").fontSize(11).fillColor(colors.soft).text(label, left, y, { width: labelWidth });
    doc.font("Helvetica-Bold").fontSize(11).fillColor(colors.ink).text(value, left + labelWidth, y, { width: width - labelWidth });
    y = Math.max(doc.y, y + 14) + 12;
  }
  doc.moveTo(left, y).lineTo(left + width, y).strokeColor(colors.line).stroke();

  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor(colors.soft)
    .text(
      "Paid online through SSLCommerz and checked by Maath with the SSLCommerz validation API. Show this receipt at the turf if you are asked.",
      left,
      y + 24,
      { width },
    );

  doc.end();
}
