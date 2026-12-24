import { Router } from "express";
import { validate } from "../../shared/middleware/validate.ts";
import { verifyAdmin, verifyOwner, verifyPlayer } from "../../shared/middleware/verifyRole.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as bookingController from "./booking.controller.ts";
import {
  allBookingsQuery,
  bookingIdParams,
  changeStatusBody,
  createBookingBody,
  myBookingsQuery,
  ownerBookingsQuery,
  slotsQuery,
  tonightQuery,
  updateBookingBody,
} from "./booking.validation.ts";

const router = Router();
const playerOnly = [verifyToken, verifyPlayer];
const ownerOnly = [verifyToken, verifyOwner];
const byId = validate(bookingIdParams, "params");

router.get("/slots", validate(slotsQuery, "query"), bookingController.slots);
router.get("/tonight", validate(tonightQuery, "query"), bookingController.tonight);

router.post("/", ...playerOnly, validate(createBookingBody), bookingController.create);
router.get("/mine", ...playerOnly, validate(myBookingsQuery, "query"), bookingController.mine);
router.get("/mine/:id", ...playerOnly, byId, bookingController.mineOne);
router.patch("/:id", ...playerOnly, byId, validate(updateBookingBody), bookingController.update);
router.delete("/:id", ...playerOnly, byId, bookingController.cancel);

router.get("/owner", ...ownerOnly, validate(ownerBookingsQuery, "query"), bookingController.forOwner);
router.patch("/:id/status", ...ownerOnly, byId, validate(changeStatusBody), bookingController.changeStatus);

router.get("/", verifyToken, verifyAdmin, validate(allBookingsQuery, "query"), bookingController.all);

export default router;
