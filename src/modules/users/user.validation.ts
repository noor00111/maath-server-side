import { z } from "zod";

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

export const listUsersQuery = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.preprocess(blankToUndefined, z.enum(["PLAYER", "OWNER", "ADMIN"], { error: "Unknown role" }).optional()),
  status: z.preprocess(blankToUndefined, z.enum(["ACTIVE", "BLOCKED"], { error: "Unknown status" }).optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const userIdParams = z.object({
  id: z.string().min(1).max(50),
});

export const changeRoleBody = z.object({
  role: z.enum(["PLAYER", "OWNER", "ADMIN"], { error: "Role must be PLAYER, OWNER or ADMIN" }),
});

export const changeStatusBody = z.object({
  status: z.enum(["ACTIVE", "BLOCKED"], { error: "Status must be ACTIVE or BLOCKED" }),
});

export type ListUsersQuery = z.infer<typeof listUsersQuery>;
export type UserIdParams = z.infer<typeof userIdParams>;
export type ChangeRoleBody = z.infer<typeof changeRoleBody>;
export type ChangeStatusBody = z.infer<typeof changeStatusBody>;
