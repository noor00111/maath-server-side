import type { Request, Response } from "express";
import { env } from "../../config/env.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as paymentService from "./payment.service.ts";
import type { PaymentResult } from "./payment.service.ts";
import { receiptFileName, writeReceipt } from "./receipt.pdf.ts";
import type { BookingIdParams, GatewayBody, ListPaymentsQuery, TranIdParams } from "./payment.validation.ts";

async function backToClient(res: Response, tranId: string, result: PaymentResult) {
  const bookingId = await paymentService.bookingIdFor(tranId);
  const query = bookingId ? `?booking=${encodeURIComponent(bookingId)}` : "";
  res.redirect(303, `${env.CLIENT_URL}/payment/${result}${query}`);
}

export async function init(req: Request, res: Response) {
  const { bookingId } = req.validated?.params as BookingIdParams;
  const { url } = await paymentService.startPayment(req.user as PublicUser, bookingId);
  res.json({ success: true, data: { url } });
}

export async function success(req: Request, res: Response) {
  const { tranId } = req.validated?.params as TranIdParams;
  const { val_id } = req.validated?.body as GatewayBody;
  const result = await paymentService.finishPayment(tranId, val_id);
  await backToClient(res, tranId, result);
}

export async function fail(req: Request, res: Response) {
  const { tranId } = req.validated?.params as TranIdParams;
  await paymentService.closePayment(tranId, "FAILED");
  await backToClient(res, tranId, "failed");
}

export async function cancel(req: Request, res: Response) {
  const { tranId } = req.validated?.params as TranIdParams;
  await paymentService.closePayment(tranId, "CANCELLED");
  await backToClient(res, tranId, "cancelled");
}

export async function ipn(req: Request, res: Response) {
  const { tran_id, val_id } = req.validated?.body as GatewayBody;
  if (tran_id && val_id) await paymentService.finishPayment(tran_id, val_id);
  res.json({ success: true });
}

export async function list(req: Request, res: Response) {
  const { payments, meta } = await paymentService.listPayments(req.validated?.query as ListPaymentsQuery);
  res.json({ success: true, data: payments, meta });
}

export async function receipt(req: Request, res: Response) {
  const { bookingId } = req.validated?.params as BookingIdParams;
  const data = await paymentService.getReceipt(req.user as PublicUser, bookingId);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${receiptFileName(data)}"`);
  writeReceipt(data, res);
}
