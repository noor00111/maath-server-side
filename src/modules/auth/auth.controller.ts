import type { Request, Response } from "express";
import { clearAuthCookie, setAuthCookie } from "../../shared/utils/authCookie.ts";
import { signToken } from "../../shared/utils/jwt.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as authService from "./auth.service.ts";
import type { GoogleBody, LoginBody, RegisterBody } from "./auth.validation.ts";

function sendWithCookie(res: Response, user: PublicUser, status = 200) {
  setAuthCookie(res, signToken(user));
  res.status(status).json({ success: true, data: user });
}

export async function register(req: Request, res: Response) {
  const user = await authService.register(req.validated?.body as RegisterBody);
  sendWithCookie(res, user, 201);
}

export async function login(req: Request, res: Response) {
  const user = await authService.login(req.validated?.body as LoginBody);
  sendWithCookie(res, user);
}

export async function google(req: Request, res: Response) {
  const user = await authService.loginWithGoogle(req.validated?.body as GoogleBody);
  sendWithCookie(res, user);
}

export function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  res.json({ success: true, message: "Logged out" });
}

export function me(req: Request, res: Response) {
  sendWithCookie(res, req.user as PublicUser);
}
