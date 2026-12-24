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
- `SERVER_URL` - where this server runs. SSLCommerz sends the player back to `SERVER_URL/api/payments/...` after paying
- `SSLC_STORE_ID`, `SSLC_STORE_PASS` - SSLCommerz store keys. Get sandbox keys at https://developer.sslcommerz.com/registration/. Without them, starting a payment returns `503`
- `SSLC_IS_LIVE` - `false` for the sandbox, `true` for real money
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
- Admin only: `GET /api/users?search=&role=&status=&page=&limit=`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`
- An admin can't change their own role or block themself
- An owner who still has turfs can't be turned into a player (`409`). Block the account instead
- Blocking an owner hides all of their turfs from the public list, the turf page and booking. Unblocking brings them back

## Turfs

- `GET /api/turfs` - public list with search, filters, sort and pages: `?search=&sport=&area=&minPrice=&maxPrice=&lights=&sort=&page=&limit=`. Returns `{ data, meta: { page, limit, total, totalPages } }`. `sort` is `newest`, `price_asc`, `price_desc` or `rating`; `limit` is 9 by default and at most 50
- `GET /api/turfs/:slug` - one listed turf
- Owner only: `GET /api/turfs/mine`, `GET /api/turfs/mine/:id`, `POST /api/turfs`, `PATCH /api/turfs/:id`, `DELETE /api/turfs/:id`
- Editing or deleting checks on the server that the turf belongs to the logged-in owner, so another owner gets `403` even with a valid token
- Hidden turfs (`isActive: false`) stay in the owner's list but disappear from the public list and page

## Bookings

- `GET /api/bookings/slots?turfId=&date=` - public. Every opening hour of that day as `free`, `taken` or `past`. Dates are Dhaka dates, up to 14 days ahead
- `GET /api/bookings/tonight` - public. Turfs that still have a free evening hour today
- Player only: `POST /api/bookings`, `GET /api/bookings/mine`, `GET /api/bookings/mine/:id`, `PATCH /api/bookings/:id` (team, players, note while unpaid), `DELETE /api/bookings/:id` (cancel while unpaid)
- Owner only: `GET /api/bookings/owner?status=&turfId=&date=`, `PATCH /api/bookings/:id/status` with `APPROVED`, `DECLINED` or `COMPLETED`
- Admin only: `GET /api/bookings?status=`
- A new booking is `PENDING` and holds the hour for 30 minutes. The price is copied from the turf, never taken from the request
- Status flow: `PENDING` -> `PAID` -> `APPROVED` -> `COMPLETED`. The owner can decline a paid booking, the player can cancel an unpaid one, and an unpaid hold becomes `EXPIRED`
- Double booking is stopped by a partial unique index on `(turfId, bookingDate, startHour)` for active bookings, so the second request gets `409 Slot already taken`. Cancelled, declined and expired bookings free the hour again

`npm run race-test` sends two bookings for the same hour at the same moment to a running server (set `API_URL` to point somewhere other than `http://localhost:5000/api`). One gets `201`, the other `409`. It registers two throwaway players and cancels the winning booking at the end.

## Payments

- `POST /api/payments/init/:bookingId` - player only. The booking must be the player's own and still held. Creates a payment row and an SSLCommerz session, and returns the gateway URL
- `POST /api/payments/success/:tranId`, `/fail/:tranId`, `/cancel/:tranId` - SSLCommerz posts the browser here, then the server redirects to `CLIENT_URL/payment/success|failed|cancelled?booking=...`
- `POST /api/payments/ipn` - SSLCommerz calls this from its own server as a backup. It needs a public `SERVER_URL`, so it doesn't reach `localhost`
- `GET /api/payments/receipt/:bookingId` - player only. A PDF receipt (made with `pdfkit`) for the player's own booking, once it has a valid payment. A declined booking still gets one, so the player has proof for the refund
- `GET /api/payments?status=&refundDue=true` - admin only. `refundDue=true` lists paid payments whose booking was declined, cancelled or expired
- The redirect is never trusted. The server sends `val_id` to the SSLCommerz validation API and checks the status, the transaction id and the amount before anything is marked paid
- Marking the payment `VALID` and the booking `PAID` happens in one transaction, and only from `PENDING`, so a second success post or a late IPN changes nothing
- If the hold ran out while the player was paying, the booking is taken back as `PAID` when the hour is still free. If someone else booked it, the payment stays recorded and the booking stays `EXPIRED`, so it can be refunded

Sandbox test card: `4111 1111 1111 1111`, any future expiry, CVV `111`, OTP `111111`.

## Stats

- `GET /api/stats/player` - next game, hours played, total spent and bookings waiting for payment
- `GET /api/stats/owner` - this month's revenue, bookings that need an answer, games today, the busiest hour and bookings per day
- `GET /api/stats/admin` - users by role, listed and hidden turfs, bookings by status, revenue for the last 6 months, money collected and refunds due
- Revenue counts bookings that are `PAID`, `APPROVED` or `COMPLETED`, on the day of the game
- Hours played counts approved and completed bookings whose hour is over
- The numbers come from `groupBy`, `aggregate` and one raw SQL query (revenue per month), so the database does the counting

## Reviews

- `GET /api/reviews/turf/:turfId?page=&limit=` - public. Reviews of a listed turf, newest first, 5 per page
- `GET /api/reviews/latest?limit=` - public. The newest reviews that have a comment, for the home page
- Player only: `GET /api/reviews/mine`, `POST /api/reviews` (`bookingId`, `rating`, `comment`), `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id`
- A player can only review their own booking, and only after the owner marks it `COMPLETED`. Anything else gets `403` or `409`
- One review per game: `bookingId` is unique, so a second review gets `409 You already reviewed this game`
- The rating must be a whole number from 1 to 5. Zod checks it, and a `CHECK` constraint in the database checks it again
- The turf id comes from the booking, never from the request
- Every create, edit and delete runs in a transaction that locks the turf row (`SELECT ... FOR UPDATE`) and recalculates its `ratingAvg` and `reviewCount`. The lock stops two reviews at the same moment from saving a wrong average, and the stored numbers keep sorting turfs by rating a simple `ORDER BY`

## Deploy (Render)

Create a Web Service on Render from this repo with these settings:

- Region: Singapore, next to the Neon database
- Build command: `npm ci && npm run db:deploy`
- Start command: `npm start`
- Health check path: `/api/health`
- Environment: `NODE_ENV=production` and `SSLC_IS_LIVE=false`, plus the keys below

- The build applies the committed migrations to Neon with `prisma migrate deploy`. It never creates new ones
- `prisma` is a normal dependency, because the build needs the CLI even when `NODE_ENV=production` skips dev dependencies
- Set `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `SERVER_URL`, `FIREBASE_PROJECT_ID`, `SSLC_STORE_ID` and `SSLC_STORE_PASS` in Render. In production the server refuses to start without `CLIENT_URL` and `SERVER_URL`
- `JWT_SECRET` must be the same value as in the client
- Private responses and responses that set the login cookie send `Cache-Control: no-store`, so no browser or proxy keeps a copy
- The free plan sleeps after 15 minutes without requests, so the first request after that can take up to a minute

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
