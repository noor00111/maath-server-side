import { Router } from "express";
import { validate } from "../../shared/middleware/validate.ts";
import { verifyAdmin } from "../../shared/middleware/verifyRole.ts";
import { verifyToken } from "../../shared/middleware/verifyToken.ts";
import * as userController from "./user.controller.ts";
import { changeRoleBody, changeStatusBody, listUsersQuery, userIdParams } from "./user.validation.ts";

const router = Router();

router.use(verifyToken, verifyAdmin);

router.get("/", validate(listUsersQuery, "query"), userController.list);
router.patch("/:id/role", validate(userIdParams, "params"), validate(changeRoleBody), userController.changeRole);
router.patch("/:id/status", validate(userIdParams, "params"), validate(changeStatusBody), userController.changeStatus);

export default router;
