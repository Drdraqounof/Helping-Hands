import "server-only";
import { headers } from "next/headers";
import { db, hasDatabase } from "./db";

// Fixed-window rate limits, shared by login, the contact form and visit tracking.
// Counts live in Postgres so every Vercel server sees the same numbers; without
// DATABASE_URL (local dev) they're kept in memory.
//
// Visitors are identified by a salted SHA-256 hash of their IP address, so the
// table never holds a real IP.

const memory = new Map<string, { windowStart: number; count: number }>();

function windowStart(windowSec: number) {
  const ms = windowSec * 1000;
  return Math.floor(Date.now() / ms) * ms;
}

// Adds one to the counter and returns the new count for this window.
async function increment(key: string, windowSec: number): Promise<number> {
  const start = windowStart(windowSec);
  if (!hasDatabase()) {
    const entry = memory.get(key);
    if (!entry || entry.windowStart !== start) {
      memory.set(key, { windowStart: start, count: 1 });
      return 1;
    }
    return ++entry.count;
  }
  const sql = await db();
  const rows = await sql`
    INSERT INTO rate_limits (key, window_start, count)
    VALUES (${key}, ${new Date(start).toISOString()}, 1)
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1
    RETURNING count`;
  // Now and then, clear out windows older than a day.
  if (Math.random() < 0.02) {
    await sql`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`;
  }
  return Number(rows[0].count);
}

// Returns the current count without adding to it.
async function peek(key: string, windowSec: number): Promise<number> {
  const start = windowStart(windowSec);
  if (!hasDatabase()) {
    const entry = memory.get(key);
    return entry && entry.windowStart === start ? entry.count : 0;
  }
  const sql = await db();
  const rows = await sql`
    SELECT count FROM rate_limits
    WHERE key = ${key} AND window_start = ${new Date(start).toISOString()}`;
  return rows.length ? Number(rows[0].count) : 0;
}

export type Limit = { name: string; max: number; windowSec: number };

// Counts this request; returns false if any limit is now exceeded.
export async function consume(id: string, limits: Limit[]): Promise<boolean> {
  const counts = await Promise.all(limits.map((l) => increment(`${l.name}:${id}`, l.windowSec)));
  return counts.every((count, i) => count <= limits[i].max);
}

// True if any limit has already been reached (doesn't count this request).
export async function isBlocked(id: string, limits: Limit[]): Promise<boolean> {
  const counts = await Promise.all(limits.map((l) => peek(`${l.name}:${id}`, l.windowSec)));
  return counts.some((count, i) => count >= limits[i].max);
}

// Hashed identity for the visitor making this request.
export async function clientId(h?: Headers): Promise<string> {
  const all = h ?? (await headers());
  const ip =
    all.get("x-forwarded-for")?.split(",")[0].trim() ||
    all.get("x-real-ip")?.trim() ||
    "unknown";
  const data = new TextEncoder().encode(`${process.env.SESSION_SECRET ?? ""}:${ip}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(hash.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
