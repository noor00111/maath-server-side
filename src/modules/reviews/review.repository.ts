import type { Prisma } from "@prisma/client";
import { prisma, type DbClient } from "../../db/index.ts";
import { listedTurf } from "../turfs/turf.rules.ts";

const author = { player: { select: { name: true } } } satisfies Prisma.ReviewInclude;

const turfInfo = { turf: { select: { name: true, slug: true, area: true } } } satisfies Prisma.ReviewInclude;

const gameInfo = { booking: { select: { bookingDate: true, startHour: true } } } satisfies Prisma.ReviewInclude;

const newestFirst = [{ createdAt: "desc" }, { id: "desc" }] satisfies Prisma.ReviewOrderByWithRelationInput[];

type Page = {
  skip: number;
  take: number;
};

export function insert(data: Prisma.ReviewUncheckedCreateInput, db: DbClient = prisma) {
  return db.review.create({ data, include: { ...turfInfo, ...gameInfo } });
}

export function findById(id: string, db: DbClient = prisma) {
  return db.review.findUnique({ where: { id } });
}

export function update(id: string, data: Prisma.ReviewUpdateInput, db: DbClient = prisma) {
  return db.review.update({ where: { id }, data, include: { ...turfInfo, ...gameInfo } });
}

export function remove(id: string, db: DbClient = prisma) {
  return db.review.delete({ where: { id } });
}

export async function summaryFor(turfId: string, db: DbClient = prisma) {
  const result = await db.review.aggregate({
    where: { turfId },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return { ratingAvg: result._avg.rating ?? 0, reviewCount: result._count._all };
}

export async function findManyForTurf(turfId: string, { skip, take }: Page) {
  const where: Prisma.ReviewWhereInput = { turfId };

  const [reviews, total] = await prisma.$transaction([
    prisma.review.findMany({ where, include: author, orderBy: newestFirst, skip, take }),
    prisma.review.count({ where }),
  ]);

  return { reviews, total };
}

export function findLatest(take: number) {
  return prisma.review.findMany({
    where: { comment: { not: null }, turf: listedTurf },
    include: { ...author, ...turfInfo },
    orderBy: newestFirst,
    take,
  });
}

export async function findManyForPlayer(playerId: string, { skip, take }: Page) {
  const where: Prisma.ReviewWhereInput = { playerId };

  const [reviews, total] = await prisma.$transaction([
    prisma.review.findMany({ where, include: { ...turfInfo, ...gameInfo }, orderBy: newestFirst, skip, take }),
    prisma.review.count({ where }),
  ]);

  return { reviews, total };
}
