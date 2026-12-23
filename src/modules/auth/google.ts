import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { DecodedIdToken } from "firebase-admin/auth";
import { env } from "../../config/env.ts";
import { AppError } from "../../shared/errors/AppError.ts";

function firebaseAuth() {
  if (!env.FIREBASE_PROJECT_ID) throw new AppError(503, "Google login is not set up yet");
  const app = getApps()[0] ?? initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
  return getAuth(app);
}

export async function verifyGoogleIdToken(idToken: string) {
  const auth = firebaseAuth();

  let decoded: DecodedIdToken;
  try {
    decoded = await auth.verifyIdToken(idToken);
  } catch {
    throw new AppError(401, "Google sign-in failed, please try again");
  }

  if (!decoded.email || !decoded.email_verified) {
    throw new AppError(401, "Your Google account has no verified email");
  }

  const email = decoded.email.toLowerCase();
  const name = typeof decoded.name === "string" && decoded.name.trim() ? decoded.name.trim() : email.split("@")[0];

  return { email, name, photoUrl: decoded.picture ?? null };
}
