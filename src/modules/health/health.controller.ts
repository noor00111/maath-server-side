import type { Request, Response } from "express";
import { checkDatabaseConnection } from "../../db/index.ts";

export async function getHealth(_req: Request, res: Response) {
  try {
    await checkDatabaseConnection();
    res.json({ success: true, db: "up" });
  } catch (err) {
    console.error("Database health check failed:", err);
    res.status(503).json({ success: false, db: "down" });
  }
}
