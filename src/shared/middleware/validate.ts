import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../errors/AppError.ts";

type Source = "body" | "query" | "params";

export function validate(schema: z.ZodType, source: Source = "body"): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      throw new AppError(400, "Validation failed", z.flattenError(result.error).fieldErrors);
    }

    req.validated = { ...req.validated, [source]: result.data };
    next();
  };
}
