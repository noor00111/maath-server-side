import { z } from "zod";

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const id = z.string().min(1).max(50);

const rating = z
  .number({ error: "Pick a rating" })
  .int("Pick a rating")
  .min(1, "Pick 1 to 5 stars")
  .max(5, "Pick 1 to 5 stars");

const comment = z
  .string()
  .trim()
  .max(500, "Keep it under 500 characters")
  .optional()
  .transform((value) => value || null);

const page = z.preprocess(blankToUndefined, z.coerce.number().int().min(1).default(1));
const limitUpTo = (max: number, fallback: number) =>
  z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(max).default(fallback));

export const createReviewBody = z.object({
  bookingId: id,
  rating,
  comment,
});

export const updateReviewBody = z.object({
  rating,
  comment,
});

export const reviewIdParams = z.object({ id });

export const turfIdParams = z.object({ turfId: id });

export const turfReviewsQuery = z.object({
  page,
  limit: limitUpTo(20, 5),
});

export const latestReviewsQuery = z.object({
  limit: limitUpTo(12, 6),
});

export const myReviewsQuery = z.object({
  page,
  limit: limitUpTo(50, 10),
});

export type CreateReviewBody = z.infer<typeof createReviewBody>;
export type UpdateReviewBody = z.infer<typeof updateReviewBody>;
export type ReviewIdParams = z.infer<typeof reviewIdParams>;
export type TurfIdParams = z.infer<typeof turfIdParams>;
export type TurfReviewsQuery = z.infer<typeof turfReviewsQuery>;
export type LatestReviewsQuery = z.infer<typeof latestReviewsQuery>;
export type MyReviewsQuery = z.infer<typeof myReviewsQuery>;
