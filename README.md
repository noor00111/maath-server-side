# Maath (মাঠ) - server

The API for **Maath**, a turf and court booking app for Chittagong.

![Node.js](https://img.shields.io/badge/Node.js_24-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_6-2D3748?logo=prisma&logoColor=white)

**[Live website](https://maath-client-side.vercel.app)** · **[API health](https://maath-server-side.onrender.com/api/health)** · **[Client repo](https://github.com/noor00111/maath-client-side)** · **[Server repo](https://github.com/noor00111/maath-server-side)**

In Chittagong, booking a turf still happens over phone calls and Facebook messages. Players don't know which hours are free, owners lose track of who paid, and two teams sometimes show up for the same hour. Maath shows the real free hours, takes payment online, and makes double booking impossible.

## Try it

| Role | Email | Password |
|---|---|---|
| Admin | `maathadmin@gmail.com` | `123456` |
| Owner | `owner@maath.com` | `123456` |
| Player | Register, or log in with Google | |

Sandbox card: `4111 1111 1111 1111`, any future expiry, CVV `111`, OTP `111111`. No real money moves.

> The API sleeps after 15 minutes without requests (Render free plan), so the first request can take up to a minute.

## Roles

| Role | What they can do |
|---|---|
| **Player** | Book an hour, pay, download a receipt, review a played game |
| **Owner** | Manage their own turfs, and approve, decline or complete bookings on them |
| **Admin** | Change roles, block users, see every booking, payment and refund due |

Every new account starts as a player. The server ignores any role sent at sign-up, and only an admin can change it.

## Features

- Email and Google login, with one JWT for both
- Turf search, filters, sorting and pages, all done by the database
- Free hours for each day, with a 30-minute hold while the player pays
- SSLCommerz payments, checked with their validation API before a booking is marked paid
- PDF receipts, reviews, and dashboard stats for each role

## How a booking works

```mermaid
flowchart LR
  PENDING -->|player pays| PAID
  PAID -->|owner approves| APPROVED
  APPROVED -->|game played| COMPLETED
  PENDING -->|player cancels| CANCELLED
  PENDING -->|30 min pass| EXPIRED
  PAID -->|owner declines| DECLINED
```

## Code structure

Code is grouped by feature, and each layer has one job:

```
route        URL, login and role checks, validation
controller   reads the request, sends the response
service      the business rules
repository   the only layer that talks to the database
```

```
prisma/     schema, migrations and seed
scripts/    race-test.ts
src/
  config/   environment variables, checked with zod
  db/       Prisma client
  modules/  auth, users, turfs, bookings, payments, reviews, stats, health
  shared/   middleware, errors and helpers
```

## API

All routes start with `/api`.

| Route | Who | What |
|---|---|---|
| `/auth` | Everyone | Register, login, Google login, logout, current user |
| `/turfs` | Public, owner | Browse turfs, manage own turfs |
| `/bookings` | Public, player, owner, admin | Free hours, book, edit or cancel, approve or decline |
| `/payments` | Player, admin | Start a payment, SSLCommerz callbacks, receipt, payment list |
| `/reviews` | Public, player | Read reviews, manage own reviews |
| `/stats` | Player, owner, admin | Dashboard numbers for each role |
| `/users` | Admin | Search users, change role, block or unblock |

Responses are `{ success: true, data }` or `{ success: false, message }`.

## Run locally

You need Node.js 24 and a PostgreSQL database.

```bash
npm install
cp .env.example .env    # fill this in before the next step
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:5000/api/health. You should see `{"success":true,"db":"up"}`.

## Environment variables

| Key | What it is |
|---|---|
| `NODE_ENV`, `PORT` | `development` and `5000` locally |
| `CLIENT_URL`, `SERVER_URL` | addresses of the website and this server |
| `DATABASE_URL` | direct Neon connection string (no `-pooler` in the host) |
| `JWT_SECRET` | at least 32 random characters, the same value as the client |
| `FIREBASE_PROJECT_ID` | Firebase project for Google login |
| `SSLC_STORE_ID`, `SSLC_STORE_PASS` | [SSLCommerz sandbox](https://developer.sslcommerz.com/registration/) keys |
| `SSLC_IS_LIVE` | `false` for the sandbox |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | admin account created by the seed |
| `OWNER_EMAIL`, `OWNER_PASSWORD` | optional, a sample owner with 12 made-up turfs |

## Deploy (Render)

- **Build:** `npm ci && npm run db:deploy`
- **Start:** `npm start`
- **Health check:** `/api/health`
- **Environment:** the keys above, with `NODE_ENV=production` and the live URLs
