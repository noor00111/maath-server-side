import { Router } from "express";
import { validate } from "../../shared/middleware/validate.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as authController from "./auth.controller.ts";
import { googleBody, loginBody, registerBody } from "./auth.validation.ts";

const router = Router();

router.post("/register", validate(registerBody), authController.register);
router.post("/login", validate(loginBody), authController.login);
router.post("/google", validate(googleBody), authController.google);
router.post("/logout", authController.logout);
router.get("/me", verifyToken, authController.me);

export default router;
