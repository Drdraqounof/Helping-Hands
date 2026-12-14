import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./content";
import { db, hasDatabase } from "./db";

// Page views: in Postgres (visits table) when DATABASE_URL is set, otherwise one
// JSON object per line in .data/visits.jsonl. No IPs, names, or cookies: just the
// page, the referring site, and a random per-tab session id from the browser.

const FILE = path.join(DATA_DIR, "visits.jsonl");
const TIME_ZONE = "America/New_York"; // days are counted in the business's local time

export type Visit = {
  t: number; // timestamp (ms)
  p: string; // path
  s: string; // session id
  r?: string; // referring site host (first page of a session only)
};

export async function recordVisit(visit: Visit) {
  if (hasDatabase()) {
    const sql = await db();
    await sql`
      INSERT INTO visits (t, path, session, referrer)
      VALUES (${new Date(visit.t).toISOString()}, ${visit.p}, ${visit.s}, ${visit.r ?? null})`;
    return;
  }
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(FILE, JSON.stringify(visit) + "\n", "utf8");
}

async function readVisits(since: number): Promise<Visit[]> {
  if (hasDatabase()) {
    const sql = await db();
    const rows = await sql`
      SELECT t, path, session, referrer FROM visits
      WHERE t >= ${new Date(since).toISOString()}`;
    return rows.map((row) => ({
      t: new Date(row.t as string).getTime(),
      p: row.path as string,
      s: row.session as string,
      ...(row.referrer ? { r: row.referrer as string } : {}),
    }));
  }
  let text: string;
  try {
    text = await readFile(FILE, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const visits: Visit[] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    try {
      const v = JSON.parse(line) as Visit;
      if (v.t >= since) visits.push(v);
    } catch {
      // skip a damaged line rather than break the dashboard
    }
  }
  return visits;
}

const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DAY_MS = 24 * 60 * 60 * 1000;

function topCounts(values: string[], limit: number) {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
}

export async function getVisitStats(now = Date.now()) {
  const visits = await readVisits(now - 31 * DAY_MS);
  const today = dayKey.format(now);
  const inLast = (days: number) => visits.filter((v) => v.t >= now - days * DAY_MS);
  const last7 = inLast(7);
  const last30 = inLast(30);
  const sessions = (vs: Visit[]) => new Set(vs.map((v) => v.s)).size;

  // Last 14 days, oldest first, including days with zero views.
  const perDay = new Map<string, { views: number; sessions: Set<string> }>();
  for (const v of inLast(15)) {
    const k = dayKey.format(v.t);
    const day = perDay.get(k) ?? { views: 0, sessions: new Set<string>() };
    day.views++;
    day.sessions.add(v.s);
    perDay.set(k, day);
  }
  const daily = Array.from({ length: 14 }, (_, i) => {
    const k = dayKey.format(now - (13 - i) * DAY_MS);
    const day = perDay.get(k);
    return { day: k, views: day?.views ?? 0, visitors: day?.sessions.size ?? 0 };
  });

  return {
    viewsToday: visits.filter((v) => dayKey.format(v.t) === today).length,
    views7: last7.length,
    views30: last30.length,
    visitors7: sessions(last7),
    visitors30: sessions(last30),
    daily,
    topPages: topCounts(last30.map((v) => v.p), 8),
    topReferrers: topCounts(last30.flatMap((v) => (v.r ? [v.r] : [])), 8),
  };
}

export type VisitStats = Awaited<ReturnType<typeof getVisitStats>>;
