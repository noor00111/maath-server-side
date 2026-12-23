import { z } from "zod";

const email = z
  .string({ error: "Enter your email" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"));

const newPassword = z
  .string({ error: "Enter a password" })
  .min(8, "Use at least 8 characters")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use at most 72 characters")
  .refine((value) => /[A-Za-z]/.test(value), "Add at least one letter")
  .refine((value) => /\d/.test(value), "Add at least one number");

export const registerBody = z.object({
  name: z
    .string({ error: "Enter your name" })
    .trim()
    .min(2, "Use at least 2 characters")
    .max(60, "Use at most 60 characters"),
  email,
  password: newPassword,
});

export const loginBody = z.object({
  email,
  password: z.string({ error: "Enter your password" }).min(1, "Enter your password").max(200),
});

export const googleBody = z.object({
  idToken: z.string().min(1).max(5000),
});

export type RegisterBody = z.infer<typeof registerBody>;
export type LoginBody = z.infer<typeof loginBody>;
export type GoogleBody = z.infer<typeof googleBody>;
