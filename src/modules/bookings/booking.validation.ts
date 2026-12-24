import { z } from "zod";
import { isRealDate } from "../../shared/utils/dhakaTime.ts";

export const BOOKING_STATUSES = ["PENDING", "PAID", "APPROVED", "COMPLETED", "DECLINED", "CANCELLED", "EXPIRED"] as const;

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const id = z.string().min(1).max(50);

const dateText = z
  .string({ error: "Pick a date" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-26")
  .refine(isRealDate, "That date doesn't exist");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));

const players = z
  .number({ error: "Enter a number of players" })
  .int("Use a whole number")
  .min(1, "At least 1 player")
  .max(30, "At most 30 players")
  .nullable()
  .optional();

const page = z.preprocess(blankToUndefined, z.coerce.number().int().min(1).default(1));
const limit = z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(50).default(10));
const status = z.preprocess(blankToUndefined, z.enum(BOOKING_STATUSES, { error: "Unknown status" }).optional());

export const slotsQuery = z.object({
  turfId: id,
  date: dateText,
});

export const tonightQuery = z.object({
  limit: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(8).default(4)),
});

export const createBookingBody = z.object({
  turfId: id,
  date: dateText,
  startHour: z.number({ error: "Pick an hour" }).int().min(0).max(23),
  teamName: optionalText(40),
  players,
  note: optionalText(300),
});

export const updateBookingBody = z
  .object({
    teamName: optionalText(40),
    players,
    note: optionalText(300),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "Send at least one field to change",
  });

export const changeStatusBody = z.object({
  status: z.enum(["APPROVED", "DECLINED", "COMPLETED"], { error: "Status must be APPROVED, DECLINED or COMPLETED" }),
});

export const bookingIdParams = z.object({ id });

export const myBookingsQuery = z.object({ page, limit });

export const ownerBookingsQuery = z.object({
  status,
  turfId: z.preprocess(blankToUndefined, id.optional()),
  date: z.preprocess(blankToUndefined, dateText.optional()),
  page,
  limit,
});

export const allBookingsQuery = z.object({ status, page, limit });

export type SlotsQuery = z.infer<typeof slotsQuery>;
export type TonightQuery = z.infer<typeof tonightQuery>;
export type CreateBookingBody = z.infer<typeof createBookingBody>;
export type UpdateBookingBody = z.infer<typeof updateBookingBody>;
export type ChangeStatusBody = z.infer<typeof changeStatusBody>;
export type BookingIdParams = z.infer<typeof bookingIdParams>;
export type MyBookingsQuery = z.infer<typeof myBookingsQuery>;
export type OwnerBookingsQuery = z.infer<typeof ownerBookingsQuery>;
export type AllBookingsQuery = z.infer<typeof allBookingsQuery>;
