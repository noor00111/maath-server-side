import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.url().default("http://localhost:3000"),
  SERVER_URL: z.url().default("http://localhost:5000"),
  DATABASE_URL: z.string({ error: "DATABASE_URL is required" }).startsWith("postgres"),
  JWT_SECRET: z.string({ error: "JWT_SECRET is required" }).min(32, "JWT_SECRET must be at least 32 characters"),
  FIREBASE_PROJECT_ID: optionalText,
  SSLC_STORE_ID: optionalText,
  SSLC_STORE_PASS: optionalText,
  SSLC_IS_LIVE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env: Env = parsed.data;
export const isProduction = env.NODE_ENV === "production";

if (isProduction && (!process.env.CLIENT_URL || !process.env.SERVER_URL)) {
  console.error("Set CLIENT_URL and SERVER_URL in production, so payments redirect to the live site");
  process.exit(1);
}
