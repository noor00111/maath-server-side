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
- `npm run race-test` - try to double book one hour (see Bookings)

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

## Bookings

- `GET /api/bookings/slots?turfId=&date=` - public. Every opening hour of that day as `free`, `taken` or `past`. Dates are Dhaka dates, up to 14 days ahead
- `GET /api/bookings/tonight` - public. Turfs that still have a free evening hour today
- Player only: `POST /api/bookings`, `GET /api/bookings/mine`, `PATCH /api/bookings/:id` (team, players, note while unpaid), `DELETE /api/bookings/:id` (cancel while unpaid)
- Owner only: `GET /api/bookings/owner?status=&turfId=&date=`, `PATCH /api/bookings/:id/status` with `APPROVED`, `DECLINED` or `COMPLETED`
- Admin only: `GET /api/bookings?status=`
- A new booking is `PENDING` and holds the hour for 30 minutes. The price is copied from the turf, never taken from the request
- Status flow: `PENDING` -> `PAID` -> `APPROVED` -> `COMPLETED`. The owner can decline a paid booking, the player can cancel an unpaid one, and an unpaid hold becomes `EXPIRED`
- Double booking is stopped by a partial unique index on `(turfId, bookingDate, startHour)` for active bookings, so the second request gets `409 Slot already taken`. Cancelled, declined and expired bookings free the hour again

`npm run race-test` sends two bookings for the same hour at the same moment to a running server (set `API_URL` to point somewhere other than `http://localhost:5000/api`). One gets `201`, the other `409`. It registers two throwaway players and cancels the winning booking at the end.

## Structure

```
prisma/
  schema.prisma   database models
  migrations/     SQL migrations
scripts/
  race-test.ts    two bookings for one hour at the same moment
src/
  server.ts       starts the server
  app.ts          express app and middleware
  routes.ts       mounts all module routes under /api
  config/         environment variables
  db/             prisma client
  modules/        one folder per feature (routes, controller, service, repository)
  shared/         middleware, errors and helpers
```
