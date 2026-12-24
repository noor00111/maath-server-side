import type { CookieOptions, Response } from "express";
import { isProduction } from "../../config/env.ts";
import { TOKEN_MAX_AGE_SECONDS } from "./jwt.ts";

export const AUTH_COOKIE = "token";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
};

export function setAuthCookie(res: Response, token: string) {
  res.set("Cache-Control", "no-store");
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions, maxAge: TOKEN_MAX_AGE_SECONDS * 1000 });
}

export function clearAuthCookie(res: Response) {
  res.set("Cache-Control", "no-store");
  res.clearCookie(AUTH_COOKIE, cookieOptions);
}
