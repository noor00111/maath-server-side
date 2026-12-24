import type { Prisma } from "@prisma/client";

export const listedTurf = { isActive: true, owner: { status: "ACTIVE" } } satisfies Prisma.TurfWhereInput;
