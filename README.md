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

Then open http://localhost:5000/api/health.

## Scripts

- `npm run dev` - start the server and restart on changes
- `npm start` - start the server
- `npm run typecheck` - run the TypeScript checker
- `npm run db:generate` - generate the Prisma client (also runs after `npm install`)
- `npm run db:migrate` - create and apply a migration in development
- `npm run db:deploy` - apply pending migrations in production
- `npm run db:seed` - create or update the admin account
- `npm run db:studio` - open Prisma Studio

Node runs the TypeScript files directly, so there is no build step.

## Auth

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me`
- The server signs a JWT and stores it in an `httpOnly`, `SameSite=Lax` cookie named `token` (`Secure` in production). JavaScript in the browser can't read it.
- `verifyToken` loads the user from the database on every private request, so blocking a user or changing a role works right away.
- Admin only: `GET /api/users`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`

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
