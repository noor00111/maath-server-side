# maath-server

API for Maath, a turf and court booking app for Dhaka.

Node.js 24, TypeScript, Express 5, PostgreSQL (Neon), Prisma 6.

## Getting started

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

Add your Neon connection strings to `.env` first, then open http://localhost:5000/api/health.

## Scripts

- `npm run dev` - start the server and restart on changes
- `npm start` - start the server
- `npm run typecheck` - run the TypeScript checker
- `npm run db:generate` - generate the Prisma client (also runs after `npm install`)
- `npm run db:migrate` - create and apply a migration in development
- `npm run db:deploy` - apply pending migrations in production
- `npm run db:studio` - open Prisma Studio

Node runs the TypeScript files directly, so there is no build step.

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
