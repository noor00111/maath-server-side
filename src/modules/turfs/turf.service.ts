import { randomBytes } from "node:crypto";
import type { DbClient } from "../../db/index.ts";
import { AppError } from "../../shared/errors/AppError.ts";
import { isForeignKeyViolation, isUniqueViolation } from "../../shared/errors/dbErrors.ts";
import { paginationMeta, toSkip } from "../../shared/utils/pagination.ts";
import type { PublicUser } from "../users/user.service.ts";
import * as turfRepository from "./turf.repository.ts";
import type { CreateTurfBody, ListTurfsQuery, UpdateTurfBody } from "./turf.validation.ts";

const reservedSlugs = new Set(["mine"]);

export function slugify(name: string) {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");

  if (!slug) return "turf";
  return reservedSlugs.has(slug) ? `${slug}-turf` : slug;
}

export async function listTurfs({ page, limit, ...filters }: ListTurfsQuery) {
  const { turfs, total } = await turfRepository.findPublicMany({ ...filters, skip: toSkip(page, limit), take: limit });
  return { turfs, meta: paginationMeta(page, limit, total) };
}

export async function getBySlug(slug: string) {
  const turf = await turfRepository.findPublicBySlug(slug);
  if (!turf) throw new AppError(404, "Turf not found");
  return turf;
}

export async function getActiveTurfById(id: string) {
  const turf = await turfRepository.findActiveById(id);
  if (!turf) throw new AppError(404, "Turf not found");
  return turf;
}

export function listOpenTurfs(take: number) {
  return turfRepository.findActiveForSlots(take);
}

export function countOwnedBy(ownerId: string) {
  return turfRepository.countByOwner(ownerId);
}

export function listMine(owner: PublicUser) {
  return turfRepository.findByOwner(owner.id);
}

export async function getOwnTurf(owner: PublicUser, id: string) {
  const turf = await turfRepository.findById(id);
  if (!turf) throw new AppError(404, "Turf not found");
  if (turf.ownerId !== owner.id) throw new AppError(403, "Not your turf");
  return turf;
}

export async function createTurf(owner: PublicUser, body: CreateTurfBody) {
  const base = slugify(body.name);

  for (let attempt = 1; attempt <= 5; attempt++) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    try {
      return await turfRepository.create({ ...body, slug, ownerId: owner.id });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
    }
  }

  return turfRepository.create({ ...body, slug: `${base}-${randomBytes(3).toString("hex")}`, ownerId: owner.id });
}

export async function updateTurf(owner: PublicUser, id: string, body: UpdateTurfBody) {
  const turf = await getOwnTurf(owner, id);
  const openHour = body.openHour ?? turf.openHour;
  const closeHour = body.closeHour ?? turf.closeHour;

  if (openHour >= closeHour) {
    throw new AppError(400, "Validation failed", { closeHour: ["Closing time must be after opening time"] });
  }

  return turfRepository.update(id, body);
}

export async function deleteTurf(owner: PublicUser, id: string) {
  await getOwnTurf(owner, id);

  try {
    await turfRepository.remove(id);
  } catch (err) {
    if (isForeignKeyViolation(err)) {
      throw new AppError(409, "This turf has bookings, so it can't be deleted. Hide it instead.");
    }
    throw err;
  }
}

export async function setRating(id: string, rating: { ratingAvg: number; reviewCount: number }, db: DbClient) {
  await turfRepository.update(id, rating, db);
}

export function lockTurf(id: string, db: DbClient) {
  return turfRepository.lockForUpdate(id, db);
}
