import type { Request, Response } from "express";
import type { PublicUser } from "./user.service.ts";
import * as userService from "./user.service.ts";
import type { ChangeRoleBody, ChangeStatusBody, ListUsersQuery, UserIdParams } from "./user.validation.ts";

export async function list(req: Request, res: Response) {
  const { users, meta } = await userService.listUsers(req.validated?.query as ListUsersQuery);
  res.json({ success: true, data: users, meta });
}

export async function changeRole(req: Request, res: Response) {
  const { id } = req.validated?.params as UserIdParams;
  const { role } = req.validated?.body as ChangeRoleBody;
  const user = await userService.changeRole(req.user as PublicUser, id, role);
  res.json({ success: true, data: user });
}

export async function changeStatus(req: Request, res: Response) {
  const { id } = req.validated?.params as UserIdParams;
  const { status } = req.validated?.body as ChangeStatusBody;
  const user = await userService.changeStatus(req.user as PublicUser, id, status);
  res.json({ success: true, data: user });
}
