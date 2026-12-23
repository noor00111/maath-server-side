import app from "./app.ts";
import { env } from "./config/env.ts";
import { prisma } from "./db/index.ts";

const server = app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});

function shutdown(signal: NodeJS.Signals) {
  console.log(`${signal} received, closing server`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
