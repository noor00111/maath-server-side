import type { Prisma, Role, User, UserStatus } from "@prisma/client";
import { AppError } from "../../shared/errors/AppError.ts";
import { paginationMeta, toSkip } from "../../shared/utils/pagination.ts";
import * as turfService from "../turfs/turf.service.ts";
import * as userRepository from "./user.repository.ts";
import type { ListUsersQuery } from "./user.validation.ts";

export type PublicUser = Omit<User, "password">;

export function getById(id: string) {
  return userRepository.findById(id);
}

export function findByEmail(email: string) {
  return userRepository.findByEmail(email);
}

export function findByEmailWithPassword(email: string) {
  return userRepository.findByEmailWithPassword(email);
}

export function create(data: Prisma.UserCreateInput) {
  return userRepository.create(data);
}

export async function listUsers({ page, limit, ...filters }: ListUsersQuery) {
  const { users, total } = await userRepository.findMany({ ...filters, skip: toSkip(page, limit), take: limit });
  return { users, meta: paginationMeta(page, limit, total) };
}

async function getOtherUser(admin: PublicUser, id: string) {
  if (admin.id === id) throw new AppError(400, "You can't change your own account here");
  const user = await userRepository.findById(id);
  if (!user) throw new AppError(404, "User not found");
  return user;
}

export async function changeRole(admin: PublicUser, id: string, role: Role) {
  const user = await getOtherUser(admin, id);
  if (user.role === "OWNER" && role !== "OWNER") {
    const turfs = await turfService.countOwnedBy(id);
    if (turfs > 0) throw new AppError(409, "This owner still has turfs. Block the account instead");
  }
  return userRepository.update(id, { role });
}

export async function changeStatus(admin: PublicUser, id: string, status: UserStatus) {
  await getOtherUser(admin, id);
  return userRepository.update(id, { status });
}
