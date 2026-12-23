import type { PublicUser } from "../modules/users/user.service.ts";

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}
