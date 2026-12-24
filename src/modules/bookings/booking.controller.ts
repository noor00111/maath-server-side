import type { Request, Response } from "express";
import type { PublicUser } from "../users/user.service.ts";
import * as bookingService from "./booking.service.ts";
import type {
  AllBookingsQuery,
  BookingIdParams,
  ChangeStatusBody,
  CreateBookingBody,
  MyBookingsQuery,
  OwnerBookingsQuery,
  SlotsQuery,
  TonightQuery,
  UpdateBookingBody,
} from "./booking.validation.ts";

export async function slots(req: Request, res: Response) {
  const { turfId, date } = req.validated?.query as SlotsQuery;
  const data = await bookingService.getSlots(turfId, date);
  res.json({ success: true, data });
}

export async function tonight(req: Request, res: Response) {
  const { limit } = req.validated?.query as TonightQuery;
  const data = await bookingService.listOpenTonight(limit);
  res.json({ success: true, data });
}

export async function create(req: Request, res: Response) {
  const booking = await bookingService.createBooking(req.user as PublicUser, req.validated?.body as CreateBookingBody);
  res.status(201).json({ success: true, data: booking });
}

export async function mine(req: Request, res: Response) {
  const { bookings, meta } = await bookingService.listMine(req.user as PublicUser, req.validated?.query as MyBookingsQuery);
  res.json({ success: true, data: bookings, meta });
}

export async function mineOne(req: Request, res: Response) {
  const { id } = req.validated?.params as BookingIdParams;
  const booking = await bookingService.getMyBooking(req.user as PublicUser, id);
  res.json({ success: true, data: booking });
}

export async function update(req: Request, res: Response) {
  const { id } = req.validated?.params as BookingIdParams;
  const booking = await bookingService.updateMyBooking(req.user as PublicUser, id, req.validated?.body as UpdateBookingBody);
  res.json({ success: true, data: booking });
}

export async function cancel(req: Request, res: Response) {
  const { id } = req.validated?.params as BookingIdParams;
  const booking = await bookingService.cancelMyBooking(req.user as PublicUser, id);
  res.json({ success: true, data: booking });
}

export async function forOwner(req: Request, res: Response) {
  const { bookings, meta } = await bookingService.listForOwner(
    req.user as PublicUser,
    req.validated?.query as OwnerBookingsQuery,
  );
  res.json({ success: true, data: bookings, meta });
}

export async function changeStatus(req: Request, res: Response) {
  const { id } = req.validated?.params as BookingIdParams;
  const { status } = req.validated?.body as ChangeStatusBody;
  const booking = await bookingService.changeStatus(req.user as PublicUser, id, status);
  res.json({ success: true, data: booking });
}

export async function all(req: Request, res: Response) {
  const { bookings, meta } = await bookingService.listAll(req.validated?.query as AllBookingsQuery);
  res.json({ success: true, data: bookings, meta });
}
