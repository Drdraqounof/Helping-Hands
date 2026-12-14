"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SEC,
  createToken,
  normalizeEmail,
  safeEqual,
} from "@/lib/auth-token";
import { clientId, consume, isBlocked, type Limit } from "@/lib/rate-limit";

// Wrong passwords allowed before login is paused: per visitor, and for everyone
// together (so guessing from many computers at once doesn't get around it).
const PER_VISITOR: Limit[] = [{ name: "login-fail", max: 5, windowSec: 15 * 60 }];
const EVERYONE: Limit[] = [{ name: "login-fail-all", max: 100, windowSec: 60 * 60 }];
const TOO_MANY = "Too many wrong tries. Please wait 15 minutes and try again.";

export type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const expectedEmail = process.env.ADMIN_EMAIL;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword || !process.env.SESSION_SECRET) {
    return {
      error: "Admin login isn't set up yet (missing ADMIN_EMAIL, ADMIN_PASSWORD, or SESSION_SECRET).",
    };
  }

  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  const visitor = await clientId();
  if ((await isBlocked(visitor, PER_VISITOR)) || (await isBlocked("all", EVERYONE))) {
    return { error: TOO_MANY, email };
  }

  // Check both, always, so the response doesn't reveal which one was wrong.
  const emailOk = safeEqual(email, normalizeEmail(expectedEmail));
  const passwordOk = safeEqual(password, expectedPassword);
  if (!emailOk || !passwordOk) {
    await Promise.all([consume(visitor, PER_VISITOR), consume("all", EVERYONE)]);
    await new Promise((r) => setTimeout(r, 750)); // slow down guessing a little more
    return { error: "Incorrect email or password.", email };
  }

  (await cookies()).set(SESSION_COOKIE, await createToken(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });

  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}
