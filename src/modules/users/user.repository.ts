import type { Prisma } from "@prisma/client";
import { prisma, type DbClient } from "../../db/index.ts";

const hidePassword = { password: true } as const;

export function findById(id: string, db: DbClient = prisma) {
  return db.user.findUnique({ where: { id }, omit: hidePassword });
}

export function findByEmail(email: string, db: DbClient = prisma) {
  return db.user.findUnique({ where: { email }, omit: hidePassword });
}

export function findByEmailWithPassword(email: string, db: DbClient = prisma) {
  return db.user.findUnique({ where: { email } });
}

export function create(data: Prisma.UserCreateInput, db: DbClient = prisma) {
  return db.user.create({ data, omit: hidePassword });
}

type FindManyArgs = {
  search?: string;
  skip: number;
  take: number;
};

export async function findMany({ search, skip, take }: FindManyArgs, db: DbClient = prisma) {
  const where: Prisma.UserWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    db.user.findMany({ where, omit: hidePassword, orderBy: { createdAt: "desc" }, skip, take }),
    db.user.count({ where }),
  ]);

  return { users, total };
}

export function update(id: string, data: Prisma.UserUpdateInput, db: DbClient = prisma) {
  return db.user.update({ where: { id }, data, omit: hidePassword });
}
