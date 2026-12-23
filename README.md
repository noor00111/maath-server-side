# maath-server

API for Maath, a turf and court booking app for Dhaka.

Node.js 24, TypeScript, Express 5, PostgreSQL (Neon), Prisma 6.

## Getting started

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Fill in `.env` first:

- `DATABASE_URL` - the direct Neon connection string (no `-pooler` in the host)
- `JWT_SECRET` - a long random string, at least 32 characters. The client uses the same value
- `FIREBASE_PROJECT_ID` - the Firebase project used for Google login
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` - the admin account that `npm run db:seed` creates
- `OWNER_EMAIL`, `OWNER_PASSWORD` - optional. When set, the seed also creates a sample owner with 12 sample Dhaka turfs. The turfs are made up and say so in their description

Then open http://localhost:5000/api/health.

## Scripts

- `npm run dev` - start the server and restart on changes
- `npm start` - start the server
- `npm run typecheck` - run the TypeScript checker
- `npm run db:generate` - generate the Prisma client (also runs after `npm install`)
- `npm run db:migrate` - create and apply a migration in development
- `npm run db:deploy` - apply pending migrations in production
- `npm run db:seed` - create the admin account (and the sample owner and turfs). Safe to run again: it never overwrites edits
- `npm run db:studio` - open Prisma Studio

Node runs the TypeScript files directly, so there is no build step.

## Auth

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me`
- The server signs a JWT and stores it in an `httpOnly`, `SameSite=Lax` cookie named `token` (`Secure` in production). JavaScript in the browser can't read it.
- `verifyToken` loads the user from the database on every private request, so blocking a user or changing a role works right away.
- Admin only: `GET /api/users`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`

## Turfs

- `GET /api/turfs` - public list with search, filters, sort and pages: `?search=&sport=&area=&minPrice=&maxPrice=&lights=&sort=&page=&limit=`. Returns `{ data, meta: { page, limit, total, totalPages } }`. `sort` is `newest`, `price_asc`, `price_desc` or `rating`; `limit` is 9 by default and at most 50
- `GET /api/turfs/:slug` - one listed turf
- Owner only: `GET /api/turfs/mine`, `GET /api/turfs/mine/:id`, `POST /api/turfs`, `PATCH /api/turfs/:id`, `DELETE /api/turfs/:id`
- Editing or deleting checks on the server that the turf belongs to the logged-in owner, so another owner gets `403` even with a valid token
- Hidden turfs (`isActive: false`) stay in the owner's list but disappear from the public list and page

## Structure

```
prisma/
  schema.prisma   database models
  migrations/     SQL migrations
src/
  server.ts       starts the server
  app.ts          express app and middleware
  routes.ts       mounts all module routes under /api
  config/         environment variables
  db/             prisma client
  modules/        one folder per feature (routes, controller, service, repository)
  shared/         middleware, errors and helpers
```
