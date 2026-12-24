import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError.ts";
import { AUTH_COOKIE } from "../utils/authCookie.ts";
import { verifyJwt } from "../utils/jwt.ts";
import * as userService from "../../modules/users/user.service.ts";

export const verifyToken: RequestHandler = async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  const token: unknown = req.cookies?.[AUTH_COOKIE];
  const payload = typeof token === "string" ? verifyJwt(token) : null;
  if (!payload) throw new AppError(401, "Please log in");

  const user = await userService.getById(payload.sub);
  if (!user) throw new AppError(401, "Please log in");
  if (user.status === "BLOCKED") throw new AppError(403, "This account is blocked");

  req.user = user;
  next();
};
