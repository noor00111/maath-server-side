import { Router } from "express";
import { verifyAdmin, verifyOwner, verifyPlayer } from "../../shared/middleware/verifyRole.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as statsController from "./stats.controller.ts";

const router = Router();

router.get("/player", verifyToken, verifyPlayer, statsController.player);
router.get("/owner", verifyToken, verifyOwner, statsController.owner);
router.get("/admin", verifyToken, verifyAdmin, statsController.admin);

export default router;
