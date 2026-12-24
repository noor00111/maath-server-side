# Maath - server

The API for **Maath** (মাঠ, "playground" in Bangla), a turf and court booking app for Dhaka.

In Dhaka, booking a football turf or a badminton court still happens over phone calls and Facebook messages. Players don't know which hours are free, owners lose track of who paid, and two teams sometimes show up for the same hour. Maath shows the real free hours, takes payment online through SSLCommerz, and lets the owner approve each booking. The server makes double booking impossible.

## Live links

| | |
|---|---|
| Website | https://maath-client-side.vercel.app |
| API | https://maath-server-side.onrender.com/api/health |
| Client repo | https://github.com/noor00111/maath-client-side |
| Server repo | https://github.com/noor00111/maath-server-side |

The API runs on Render's free plan, which sleeps after 15 minutes without requests. The first request after that can take up to a minute.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `maathadmin@gmail.com` | `123456` |
| Owner | `owner@maath.com` | `123456` |
| Player | Register a new account, or log in with Google | |

Sandbox test card: `4111 1111 1111 1111`, any future expiry, CVV `111`, OTP `111111`. No real money moves.

## Roles

| | Player | Owner | Admin |
|---|---|---|---|
| Browse, search and view turfs | ✅ | ✅ | ✅ |
| Book an hour and pay | ✅ | | |
| See own bookings with payment status, download a receipt | ✅ | | |
| Cancel or edit an unpaid booking | ✅ | | |
| Review a game after it's played | ✅ | | |
| Add, edit, hide and delete own turfs | | ✅ | |
| Approve, decline and complete bookings on own turfs | | ✅ | |
| See all users, change a role, block or unblock | | | ✅ |
| See all bookings and all payments | | | ✅ |
| Dashboard with stats | ✅ | ✅ | ✅ |

**How someone gets a role.** Every new account, by email or Google, starts as a `PLAYER`. The register form has no role field, and the server never reads a role from the request, so nobody can sign themself up as an owner or admin. The role is a column on the `User` table (`role Role @default(PLAYER)`). An admin turns a player into an owner from **Admin > Users**. The first admin comes from `npm run db:seed`.

## Features

- Email and password login, and Google login (Firebase on the client, checked by `firebase-admin` here)
- One JWT for both kinds of login, stored in an `httpOnly` cookie
- A dashboard with real stats for each role
- Turfs: owners manage their own. The public list has search, filters, sort and pages, all done by the database
- Bookings: free hours per day, a 30-minute hold, a clear status flow, and no double booking
- Payments: SSLCommerz sandbox, checked with the SSLCommerz validation API, an IPN backup and a PDF receipt
- Reviews: one per played game, with the turf's average rating kept up to date
- Admin: users, every booking, every payment, and refunds that are due

## Tech stack

| | |
|---|---|
| Runtime | Node.js 24, TypeScript (Node runs the `.ts` files directly, no build step) |
| Framework | Express 5 |
| Database | PostgreSQL on Neon, Prisma 6 |
| Auth | jsonwebtoken, bcryptjs, cookie-parser, firebase-admin |
| Validation | zod |
| Payments | SSLCommerz (`sslcommerz-lts`) |
| Other | helmet, cors, morgan, pdfkit |

## Where the token is stored

- After login, the server signs a JWT (the user id and role, valid for 7 days) and sends it in a cookie named `token`
- The cookie is `httpOnly`, so JavaScript in the browser can't read it and an XSS bug can't steal it. It's also `SameSite=Lax`, and `Secure` in production
- The token is never put in `localStorage` and never sent in a response body
- The website calls the API through its own `/api` path, and Vercel forwards those requests to this server. The browser only talks to one site, so the cookie is first-party and works in every browser, Safari too
- `verifyToken` checks the token, then loads the user from the database on every private request. When an admin blocks someone or changes their role, it works on the very next request
- `verifyPlayer`, `verifyOwner` and `verifyAdmin` stop the wrong role with `403`, even when the token is valid

## Design decision: no double booking

Checking "is this hour free?" and then inserting doesn't work. Two requests at the same moment can both see "free" and both insert.

So the database does the check. A partial unique index allows only one active booking per turf, day and hour:

```sql
CREATE UNIQUE INDEX "Booking_one_active_per_slot" ON "Booking"("turfId", "bookingDate", "startHour")
  WHERE "status" IN ('PENDING', 'PAID', 'APPROVED', 'COMPLETED');
```

The second request gets `409 Slot already taken`. Cancelled, declined and expired bookings are outside the `WHERE`, so their hour is free again. `npm run race-test` sends two bookings at the same moment to prove it.

The price is never taken from the request either. The server copies it from the turf when the booking is made, and checks the amount again with SSLCommerz before marking it paid.

## How the code is organised

Code is grouped by feature (`src/modules/bookings`, `src/modules/payments`, ...). Inside each feature, a request passes through four layers, and each layer has one job:

```
request
  -> route        URL and middleware: verifyToken, verifyRole, validate
  -> controller   reads req, calls the service, sends the JSON response
  -> service      the rules: price, ownership, status flow, transactions
  -> repository   the only layer that talks to the database (Prisma)
  -> PostgreSQL
```

- Features use each other only through services. Bookings asks `turfService` for a turf, never `turfRepository`
- Transactions start in the service. Every repository function takes an optional `db`, so the same transaction is passed down
- Errors are thrown as `AppError(status, message)`, and one error handler turns them into `{ success: false, message }`

```
prisma/
  schema.prisma   tables, enums and indexes
  migrations/     SQL migrations
  seed.ts         the admin, the sample owner and sample turfs
scripts/
  race-test.ts    two bookings for one hour at the same moment
src/
  server.ts       starts the server
  app.ts          express app and middleware
  routes.ts       mounts all module routes under /api
  config/         environment variables, checked with zod
  db/             prisma client
  modules/        auth, users, turfs, bookings, payments, reviews, stats, health
  shared/         middleware, errors and helpers
```

## Run locally

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Fill in `.env` first, then open http://localhost:5000/api/health. You should see `{"success":true,"db":"up"}`.

## Environment variables

| Key | What it is |
|---|---|
| `NODE_ENV` | `development` locally, `production` on Render |
| `PORT` | `5000` locally. Render sets its own |
| `CLIENT_URL` | the website address. After paying, players are sent back here |
| `SERVER_URL` | this server's address. SSLCommerz posts to `SERVER_URL/api/payments/...` |
| `DATABASE_URL` | the direct Neon connection string (no `-pooler` in the host) |
| `JWT_SECRET` | a long random string, at least 32 characters. The client uses the same value |
| `FIREBASE_PROJECT_ID` | the Firebase project used for Google login |
| `SSLC_STORE_ID`, `SSLC_STORE_PASS` | SSLCommerz store keys. Sandbox keys: https://developer.sslcommerz.com/registration/. Without them, starting a payment returns `503` |
| `SSLC_IS_LIVE` | `false` for the sandbox, `true` for real money |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the admin account that `npm run db:seed` creates |
| `OWNER_EMAIL`, `OWNER_PASSWORD` | optional. The seed also creates a sample owner with 12 sample Dhaka turfs. The turfs are made up and say so in their description |

`.env` is ignored by git. `.env.example` lists the keys without values.

## Scripts

- `npm run dev` - start the server and restart on changes
- `npm start` - start the server
- `npm run typecheck` - run the TypeScript checker
- `npm run db:generate` - generate the Prisma client (also runs after `npm install`)
- `npm run db:migrate` - create and apply a migration in development
- `npm run db:deploy` - apply pending migrations in production
- `npm run db:seed` - create the admin, the sample owner and turfs. Safe to run again: it never overwrites edits
- `npm run db:studio` - open Prisma Studio
- `npm run race-test` - try to double book one hour against a running server

## API

Every response is `{ success: true, data }` or `{ success: false, message }`. A validation error also has `errors`, with a message for each field.

### Auth and users

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me`
- Admin only: `GET /api/users?search=&role=&status=&page=&limit=`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`
- An admin can't change their own role or block themself
- An owner who still has turfs can't be turned into a player (`409`). Block the account instead
- Blocking an owner hides all of their turfs from the public list, the turf page and booking. Unblocking brings them back

### Turfs

- `GET /api/turfs` - public list with search, filters, sort and pages: `?search=&sport=&area=&minPrice=&maxPrice=&lights=&sort=&page=&limit=`. Returns `{ data, meta: { page, limit, total, totalPages } }`. `sort` is `newest`, `price_asc`, `price_desc` or `rating`. `limit` is 9 by default and at most 50
- `GET /api/turfs/:slug` - one listed turf
- Owner only: `GET /api/turfs/mine`, `GET /api/turfs/mine/:id`, `POST /api/turfs`, `PATCH /api/turfs/:id`, `DELETE /api/turfs/:id`
- Editing or deleting checks that the turf belongs to the logged-in owner, so another owner gets `403` even with a valid token
- Hidden turfs (`isActive: false`) stay in the owner's list but disappear from the public list and page

### Bookings

- `GET /api/bookings/slots?turfId=&date=` - public. Every opening hour of that day as `free`, `taken` or `past`. Dates are Dhaka dates, up to 14 days ahead
- `GET /api/bookings/tonight` - public. Turfs that still have a free evening hour today
- Player only: `POST /api/bookings`, `GET /api/bookings/mine`, `GET /api/bookings/mine/:id`, `PATCH /api/bookings/:id` (team, players, note while unpaid), `DELETE /api/bookings/:id` (cancel while unpaid)
- Owner only: `GET /api/bookings/owner?status=&turfId=&date=`, `PATCH /api/bookings/:id/status` with `APPROVED`, `DECLINED` or `COMPLETED`
- Admin only: `GET /api/bookings?status=`
- A new booking is `PENDING` and holds the hour for 30 minutes
- Status flow: `PENDING` -> `PAID` -> `APPROVED` -> `COMPLETED`. The owner can decline a paid booking, the player can cancel an unpaid one, and an unpaid hold becomes `EXPIRED`

### Payments

- `POST /api/payments/init/:bookingId` - player only. The booking must be the player's own and still held. Creates a payment row and an SSLCommerz session, and returns the gateway URL
- `POST /api/payments/success/:tranId`, `/fail/:tranId`, `/cancel/:tranId` - SSLCommerz posts the browser here, then the server redirects to `CLIENT_URL/payment/success|failed|cancelled?booking=...`
- `POST /api/payments/ipn` - SSLCommerz calls this from its own server as a backup, so a player who closes the tab still gets a paid booking. It needs a public `SERVER_URL`, so it doesn't reach `localhost`
- `GET /api/payments/receipt/:bookingId` - player only. A PDF receipt for the player's own booking, once it has a valid payment
- `GET /api/payments?status=&refundDue=true` - admin only. `refundDue=true` lists paid payments whose booking was declined, cancelled or expired
- The redirect is never trusted. The server sends `val_id` to the SSLCommerz validation API and checks the status, the transaction id and the amount before anything is marked paid
- Marking the payment `VALID` and the booking `PAID` happens in one transaction, and only from `PENDING`, so a second success post or a late IPN changes nothing
- If the hold ran out while the player was paying, the booking comes back as `PAID` when the hour is still free. If someone else booked it, the payment stays recorded so it can be refunded

### Stats

- `GET /api/stats/player` - next game, hours played, total spent and bookings waiting for payment
- `GET /api/stats/owner` - this month's revenue, bookings that need an answer, games today, the busiest hour and bookings per day
- `GET /api/stats/admin` - users by role, listed and hidden turfs, bookings by status, revenue for the last 6 months, money collected and refunds due
- The numbers come from `groupBy`, `aggregate` and one raw SQL query (revenue per month), so the database does the counting

### Reviews

- `GET /api/reviews/turf/:turfId?page=&limit=` - public. Reviews of a listed turf, newest first
- `GET /api/reviews/latest?limit=` - public. The newest reviews that have a comment, for the home page
- Player only: `GET /api/reviews/mine`, `POST /api/reviews` (`bookingId`, `rating`, `comment`), `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id`
- A player can only review their own booking, after the owner marks it `COMPLETED`. One review per game, and the rating must be 1 to 5 (checked by zod and by a `CHECK` constraint)
- Every change runs in a transaction that locks the turf row (`SELECT ... FOR UPDATE`) and recalculates its `ratingAvg` and `reviewCount`, so two reviews at the same moment can't save a wrong average

## Deploy (Render)

Create a Web Service on Render from this repo:

- Region: Singapore, next to the Neon database
- Build command: `npm ci && npm run db:deploy`
- Start command: `npm start`
- Health check path: `/api/health`
- Environment: every key from the table above, with `NODE_ENV=production` and `SSLC_IS_LIVE=false`

The build applies the committed migrations with `prisma migrate deploy` and never creates new ones. In production the server refuses to start without `CLIENT_URL` and `SERVER_URL`, and private responses send `Cache-Control: no-store`.
