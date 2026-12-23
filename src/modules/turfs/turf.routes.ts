import { Router } from "express";
import { validate } from "../../shared/middleware/validate.ts";
import { verifyOwner } from "../../shared/middleware/verifyRole.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as turfController from "./turf.controller.ts";
import { createTurfBody, listTurfsQuery, turfIdParams, turfSlugParams, updateTurfBody } from "./turf.validation.ts";

const router = Router();
const ownerOnly = [verifyToken, verifyOwner];

router.get("/", validate(listTurfsQuery, "query"), turfController.list);
router.get("/mine", ...ownerOnly, turfController.mine);
router.get("/mine/:id", ...ownerOnly, validate(turfIdParams, "params"), turfController.mineOne);
router.post("/", ...ownerOnly, validate(createTurfBody), turfController.create);
router.patch("/:id", ...ownerOnly, validate(turfIdParams, "params"), validate(updateTurfBody), turfController.update);
router.delete("/:id", ...ownerOnly, validate(turfIdParams, "params"), turfController.remove);
router.get("/:slug", validate(turfSlugParams, "params"), turfController.details);

export default router;
