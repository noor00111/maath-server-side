import type { Request, Response, NextFunction } from "express";

type HttpError = Error & {
  statusCode?: number;
  status?: number;
  type?: string;
  details?: unknown;
};

export function errorHandler(err: HttpError, _req: Request, res: Response, _next: NextFunction) {
  const status = err.statusCode ?? err.status ?? 500;

  if (status >= 500) console.error(err);

  let message = status >= 500 ? "Internal server error" : err.message;
  if (err.type === "entity.parse.failed") message = "Invalid JSON body";

  res.status(status).json({
    success: false,
    message,
    ...(err.details !== undefined && { errors: err.details }),
  });
}
