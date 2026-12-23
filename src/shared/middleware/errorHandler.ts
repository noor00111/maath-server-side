import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.ts";

type HttpError = Error & {
  statusCode?: number;
  status?: number;
  type?: string;
  details?: unknown;
};

export function errorHandler(err: HttpError, _req: Request, res: Response, _next: NextFunction) {
  const status = err.statusCode ?? err.status ?? 500;
  const expected = err instanceof AppError || status < 500;

  if (!expected) console.error(err);

  let message = expected ? err.message : "Internal server error";
  if (err.type === "entity.parse.failed") message = "Invalid JSON body";

  res.status(status).json({
    success: false,
    message,
    ...(err.details !== undefined && { errors: err.details }),
  });
}
