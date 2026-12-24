import { Router } from "express";
import { validate } from "../../shared/middleware/validate.ts";
import { verifyAdmin, verifyPlayer } from "../../shared/middleware/verifyRole.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as paymentController from "./payment.controller.ts";
import { bookingIdParams, gatewayBody, listPaymentsQuery, tranIdParams } from "./payment.validation.ts";

const router = Router();
const byTranId = validate(tranIdParams, "params");
const fromGateway = validate(gatewayBody);

router.post("/init/:bookingId", verifyToken, verifyPlayer, validate(bookingIdParams, "params"), paymentController.init);

router.post("/success/:tranId", byTranId, fromGateway, paymentController.success);
router.post("/fail/:tranId", byTranId, paymentController.fail);
router.post("/cancel/:tranId", byTranId, paymentController.cancel);
router.post("/ipn", fromGateway, paymentController.ipn);

router.get("/", verifyToken, verifyAdmin, validate(listPaymentsQuery, "query"), paymentController.list);

export default router;
