import { after } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth-token";
import { recordVisit } from "@/lib/visits";
import { clientId, consume, type Limit } from "@/lib/rate-limit";

// Receives one page view from app/components/VisitTracker.tsx.
// Always answers 204 so the browser never shows an error.

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios/i;
const SKIP_PATH = /^\/(admin|login|api)(\/|$)/;

// Page views counted per visitor and for the whole site; more are ignored, so
// nobody can flood the stats or the database with fake visits.
const PER_VISITOR: Limit[] = [
  { name: "track", max: 30, windowSec: 60 },
  { name: "track-day", max: 300, windowSec: 24 * 60 * 60 },
];
const EVERYONE: Limit[] = [{ name: "track-all", max: 20000, windowSec: 24 * 60 * 60 }];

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

  const t = Date.now();
  const id = await clientId(request.headers);
  after(async () => {
    const [visitorOk, siteOk] = await Promise.all([consume(id, PER_VISITOR), consume("all", EVERYONE)]);
    if (visitorOk && siteOk) await recordVisit({ t, p: path, s: sid, ...(r && { r }) });
  });
  return done;
}
