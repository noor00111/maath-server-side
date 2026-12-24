import type { Prisma } from "@prisma/client";
import { prisma, type DbClient } from "../../db/index.ts";
import { listedTurf } from "./turf.rules.ts";
import type { ListTurfsQuery, TurfSort } from "./turf.validation.ts";

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  area: true,
  address: true,
  sports: true,
  surface: true,
  size: true,
  pricePerHour: true,
  hasLights: true,
  images: true,
  ratingAvg: true,
  reviewCount: true,
} satisfies Prisma.TurfSelect;

const ownerName = { owner: { select: { name: true } } } satisfies Prisma.TurfInclude;

const sortOrder = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  price_asc: [{ pricePerHour: "asc" }, { id: "asc" }],
  price_desc: [{ pricePerHour: "desc" }, { id: "asc" }],
  rating: [{ ratingAvg: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
} satisfies Record<TurfSort, Prisma.TurfOrderByWithRelationInput[]>;

type Filters = Omit<ListTurfsQuery, "page" | "limit"> & {
  skip: number;
  take: number;
};

export async function findPublicMany({ search, sport, area, minPrice, maxPrice, lights, sort, skip, take }: Filters) {
  const where: Prisma.TurfWhereInput = {
    ...listedTurf,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { area: { contains: search, mode: "insensitive" } },
        { address: { contains: search, mode: "insensitive" } },
      ],
    }),
    ...(sport && { sports: { has: sport } }),
    ...(area && { area }),
    ...((minPrice !== undefined || maxPrice !== undefined) && {
      pricePerHour: { gte: minPrice, lte: maxPrice },
    }),
    ...(lights !== undefined && { hasLights: lights }),
  };

  const [turfs, total] = await prisma.$transaction([
    prisma.turf.findMany({ where, select: cardSelect, orderBy: sortOrder[sort], skip, take }),
    prisma.turf.count({ where }),
  ]);

  return { turfs, total };
}

export function findPublicBySlug(slug: string, db: DbClient = prisma) {
  return db.turf.findFirst({ where: { slug, ...listedTurf }, include: ownerName });
}

export function findById(id: string, db: DbClient = prisma) {
  return db.turf.findUnique({ where: { id } });
}

export function findActiveById(id: string, db: DbClient = prisma) {
  return db.turf.findFirst({ where: { id, ...listedTurf } });
}

export function findActiveForSlots(take: number, db: DbClient = prisma) {
  return db.turf.findMany({
    where: listedTurf,
    select: { id: true, slug: true, name: true, area: true, pricePerHour: true, openHour: true, closeHour: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
  });
}

export function countByOwner(ownerId: string, db: DbClient = prisma) {
  return db.turf.count({ where: { ownerId } });
}

export function findByOwner(ownerId: string, db: DbClient = prisma) {
  return db.turf.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } });
}

export function create(data: Prisma.TurfUncheckedCreateInput, db: DbClient = prisma) {
  return db.turf.create({ data });
}

export function update(id: string, data: Prisma.TurfUpdateInput, db: DbClient = prisma) {
  return db.turf.update({ where: { id }, data });
}

export function remove(id: string, db: DbClient = prisma) {
  return db.turf.delete({ where: { id } });
}

export async function lockForUpdate(id: string, db: DbClient) {
  await db.$queryRaw`SELECT "id" FROM "Turf" WHERE "id" = ${id} FOR UPDATE`;
}
