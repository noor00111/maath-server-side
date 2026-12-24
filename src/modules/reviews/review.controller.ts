import type { Request, Response } from "express";
import type { PublicUser } from "../users/user.service.ts";
import * as reviewService from "./review.service.ts";
import type {
  CreateReviewBody,
  LatestReviewsQuery,
  MyReviewsQuery,
  ReviewIdParams,
  TurfIdParams,
  TurfReviewsQuery,
  UpdateReviewBody,
} from "./review.validation.ts";

export async function create(req: Request, res: Response) {
  const review = await reviewService.createReview(req.user as PublicUser, req.validated?.body as CreateReviewBody);
  res.status(201).json({ success: true, data: review });
}

export async function update(req: Request, res: Response) {
  const { id } = req.validated?.params as ReviewIdParams;
  const review = await reviewService.updateReview(req.user as PublicUser, id, req.validated?.body as UpdateReviewBody);
  res.json({ success: true, data: review });
}

export async function remove(req: Request, res: Response) {
  const { id } = req.validated?.params as ReviewIdParams;
  await reviewService.deleteReview(req.user as PublicUser, id);
  res.json({ success: true, data: null });
}

export async function forTurf(req: Request, res: Response) {
  const { turfId } = req.validated?.params as TurfIdParams;
  const { reviews, meta } = await reviewService.listForTurf(turfId, req.validated?.query as TurfReviewsQuery);
  res.json({ success: true, data: reviews, meta });
}

export async function latest(req: Request, res: Response) {
  const { limit } = req.validated?.query as LatestReviewsQuery;
  const reviews = await reviewService.listLatest(limit);
  res.json({ success: true, data: reviews });
}

export async function mine(req: Request, res: Response) {
  const { reviews, meta } = await reviewService.listMine(req.user as PublicUser, req.validated?.query as MyReviewsQuery);
  res.json({ success: true, data: reviews, meta });
}
