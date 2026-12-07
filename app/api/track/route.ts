import { after } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth-token";
import { recordVisit } from "@/lib/visits";

// Receives one page view from app/components/VisitTracker.tsx.
// Always answers 204 so the browser never shows an error.

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios/i;
const SKIP_PATH = /^\/(admin|login|api)(\/|$)/;

export async function POST(request: NextRequest) {
  const done = new Response(null, { status: 204 });

  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua)) return done;

  // Don't count the owner browsing their own site.
  if (await verifyToken(request.cookies.get(SESSION_COOKIE)?.value).catch(() => null)) return done;

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 1000) return done;
    body = JSON.parse(text);
  } catch {
    return done;
  }

  const { path, sid, ref } = (body ?? {}) as Record<string, unknown>;
  if (typeof path !== "string" || !path.startsWith("/") || path.length > 200 || SKIP_PATH.test(path)) return done;
  if (typeof sid !== "string" || !/^[\w-]{8,64}$/.test(sid)) return done;
  const r = typeof ref === "string" && /^[a-z0-9.-]{1,100}$/i.test(ref) ? ref.toLowerCase() : undefined;

  after(() => recordVisit({ t: Date.now(), p: path, s: sid, ...(r && { r }) }));
  return done;
}
