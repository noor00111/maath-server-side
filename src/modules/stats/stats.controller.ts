import type { Request, Response } from "express";
import type { PublicUser } from "../users/user.service.ts";
import * as statsService from "./stats.service.ts";

export async function player(req: Request, res: Response) {
  res.json({ success: true, data: await statsService.forPlayer(req.user as PublicUser) });
}

export async function owner(req: Request, res: Response) {
  res.json({ success: true, data: await statsService.forOwner(req.user as PublicUser) });
}

export async function admin(_req: Request, res: Response) {
  res.json({ success: true, data: await statsService.forAdmin() });
}
