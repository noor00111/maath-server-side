import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../../config/env.ts";

export const TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type TokenPayload = {
  sub: string;
  role: Role;
};

export function signToken(user: { id: string; role: Role }) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: TOKEN_MAX_AGE_SECONDS,
    algorithm: "HS256",
  });
}

export function verifyJwt(token: string): TokenPayload | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || !payload.sub) return null;
    return { sub: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}
