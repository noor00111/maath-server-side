import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.ts";

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, `Not found: ${req.method} ${req.originalUrl}`));
}
