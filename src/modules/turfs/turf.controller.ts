import type { Request, Response } from "express";
import type { PublicUser } from "../users/user.service.ts";
import * as turfService from "./turf.service.ts";
import type {
  CreateTurfBody,
  ListTurfsQuery,
  TurfIdParams,
  TurfSlugParams,
  UpdateTurfBody,
} from "./turf.validation.ts";

export async function list(req: Request, res: Response) {
  const { turfs, meta } = await turfService.listTurfs(req.validated?.query as ListTurfsQuery);
  res.json({ success: true, data: turfs, meta });
}

export async function details(req: Request, res: Response) {
  const { slug } = req.validated?.params as TurfSlugParams;
  const turf = await turfService.getBySlug(slug);
  res.json({ success: true, data: turf });
}

export async function mine(req: Request, res: Response) {
  const turfs = await turfService.listMine(req.user as PublicUser);
  res.json({ success: true, data: turfs });
}

export async function mineOne(req: Request, res: Response) {
  const { id } = req.validated?.params as TurfIdParams;
  const turf = await turfService.getOwnTurf(req.user as PublicUser, id);
  res.json({ success: true, data: turf });
}

export async function create(req: Request, res: Response) {
  const turf = await turfService.createTurf(req.user as PublicUser, req.validated?.body as CreateTurfBody);
  res.status(201).json({ success: true, data: turf });
}

export async function update(req: Request, res: Response) {
  const { id } = req.validated?.params as TurfIdParams;
  const turf = await turfService.updateTurf(req.user as PublicUser, id, req.validated?.body as UpdateTurfBody);
  res.json({ success: true, data: turf });
}

export async function remove(req: Request, res: Response) {
  const { id } = req.validated?.params as TurfIdParams;
  await turfService.deleteTurf(req.user as PublicUser, id);
  res.json({ success: true, message: "Turf deleted" });
}
