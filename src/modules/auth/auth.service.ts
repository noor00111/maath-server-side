import bcrypt from "bcryptjs";
import { AppError } from "../../shared/errors/AppError.ts";
import { isUniqueViolation } from "../../shared/errors/dbErrors.ts";
import * as userService from "../users/user.service.ts";
import type { PublicUser } from "../users/user.service.ts";
import { verifyGoogleIdToken } from "./google.ts";
import type { GoogleBody, LoginBody, RegisterBody } from "./auth.validation.ts";

const SALT_ROUNDS = 10;
const dummyHash = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

function assertActive(user: PublicUser) {
  if (user.status === "BLOCKED") throw new AppError(403, "This account is blocked");
}

export async function register({ name, email, password }: RegisterBody) {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    return await userService.create({ name, email, password: hashedPassword });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError(409, "An account with this email already exists");
    throw err;
  }
}

export async function login({ email, password }: LoginBody) {
  const user = await userService.findByEmailWithPassword(email);
  const passwordMatches = await bcrypt.compare(password, user?.password ?? dummyHash);

  if (!user || !user.password || !passwordMatches) {
    throw new AppError(401, "Wrong email or password");
  }

  const { password: _password, ...publicUser } = user;
  assertActive(publicUser);
  return publicUser;
}

export async function loginWithGoogle({ idToken }: GoogleBody) {
  const profile = await verifyGoogleIdToken(idToken);

  let user = await userService.findByEmail(profile.email);
  if (!user) {
    try {
      user = await userService.create({ ...profile, provider: "GOOGLE" });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      user = await userService.findByEmail(profile.email);
    }
  }

  if (!user) throw new AppError(500, "Could not sign in with Google");
  assertActive(user);
  return user;
}
