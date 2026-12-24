import { prisma, type DbClient } from "../../db/index.ts";
import { AppError } from "../../shared/errors/AppError.ts";
import { isUniqueViolation } from "../../shared/errors/dbErrors.ts";
import { paginationMeta, toSkip } from "../../shared/utils/pagination.ts";
import * as bookingService from "../bookings/booking.service.ts";
import * as turfService from "../turfs/turf.service.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as reviewRepository from "./review.repository.ts";
import type { CreateReviewBody, MyReviewsQuery, TurfReviewsQuery, UpdateReviewBody } from "./review.validation.ts";

async function refreshTurfRating(turfId: string, tx: DbClient) {
  const summary = await reviewRepository.summaryFor(turfId, tx);
  await turfService.setRating(turfId, summary, tx);
}

async function getOwnReview(player: PublicUser, id: string) {
  const review = await reviewRepository.findById(id);
  if (!review) throw new AppError(404, "Review not found");
  if (review.playerId !== player.id) throw new AppError(403, "Not your review");
  return review;
}

export async function createReview(player: PublicUser, { bookingId, rating, comment }: CreateReviewBody) {
  const booking = await bookingService.getMyBooking(player, bookingId);
  if (booking?.status !== "COMPLETED") {
    throw new AppError(409, "You can review a game after the owner marks it played");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      await turfService.lockTurf(booking.turfId, tx);
      const review = await reviewRepository.insert(
        { bookingId, turfId: booking.turfId, playerId: player.id, rating, comment },
        tx,
      );
      await refreshTurfRating(booking.turfId, tx);
      return review;
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError(409, "You already reviewed this game");
    throw err;
  }
}

export async function updateReview(player: PublicUser, id: string, body: UpdateReviewBody) {
  const review = await getOwnReview(player, id);

  return prisma.$transaction(async (tx) => {
    await turfService.lockTurf(review.turfId, tx);
    const updated = await reviewRepository.update(id, body, tx);
    await refreshTurfRating(review.turfId, tx);
    return updated;
  });
}

export async function deleteReview(player: PublicUser, id: string) {
  const review = await getOwnReview(player, id);

  await prisma.$transaction(async (tx) => {
    await turfService.lockTurf(review.turfId, tx);
    await reviewRepository.remove(id, tx);
    await refreshTurfRating(review.turfId, tx);
  });
}

export async function listForTurf(turfId: string, { page, limit }: TurfReviewsQuery) {
  const turf = await turfService.getActiveTurfById(turfId);
  const { reviews, total } = await reviewRepository.findManyForTurf(turf.id, { skip: toSkip(page, limit), take: limit });
  return { reviews, meta: paginationMeta(page, limit, total) };
}

export function listLatest(limit: number) {
  return reviewRepository.findLatest(limit);
}

export async function listMine(player: PublicUser, { page, limit }: MyReviewsQuery) {
  const { reviews, total } = await reviewRepository.findManyForPlayer(player.id, { skip: toSkip(page, limit), take: limit });
  return { reviews, meta: paginationMeta(page, limit, total) };
}
