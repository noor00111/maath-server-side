import { Router } from "express";
import { validate } from "../../shared/middleware/validate.ts";
import { verifyPlayer } from "../../shared/middleware/verifyRole.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as reviewController from "./review.controller.ts";
import {
  createReviewBody,
  latestReviewsQuery,
  myReviewsQuery,
  reviewIdParams,
  turfIdParams,
  turfReviewsQuery,
  updateReviewBody,
} from "./review.validation.ts";

const router = Router();
const playerOnly = [verifyToken, verifyPlayer];
const byId = validate(reviewIdParams, "params");

router.get("/latest", validate(latestReviewsQuery, "query"), reviewController.latest);
router.get("/turf/:turfId", validate(turfIdParams, "params"), validate(turfReviewsQuery, "query"), reviewController.forTurf);

router.get("/mine", ...playerOnly, validate(myReviewsQuery, "query"), reviewController.mine);
router.post("/", ...playerOnly, validate(createReviewBody), reviewController.create);
router.patch("/:id", ...playerOnly, byId, validate(updateReviewBody), reviewController.update);
router.delete("/:id", ...playerOnly, byId, reviewController.remove);

export default router;
