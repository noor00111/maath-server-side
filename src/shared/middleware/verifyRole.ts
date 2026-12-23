import type { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import { AppError } from "../errors/AppError.ts";

export function verifyRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, "Please log in");
    if (!roles.includes(req.user.role)) throw new AppError(403, "You don't have access to this");
    next();
  };
}

export const verifyAdmin = verifyRole("ADMIN");
export const verifyOwner = verifyRole("OWNER");
export const verifyPlayer = verifyRole("PLAYER");
