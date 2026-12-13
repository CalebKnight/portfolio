/**
 * cnight-calendar: a tiny booking API for friends.
 *
 * Public (anyone):
 *   GET  /api/slots            upcoming slots, only times and whether each is taken
 *   POST /api/bookings         claim a free slot (needs the friend code)
 *
 * Admin (Authorization: Bearer <ADMIN_TOKEN>):
 *   GET    /api/admin/slots          slots with booking details
 *   POST   /api/admin/slots          add slots: { slots: [{ startsAt, endsAt }] }
 *   DELETE /api/admin/slots/:id      remove a slot and any booking on it
 *   DELETE /api/admin/bookings/:id   cancel a booking, freeing the slot
 */

export interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  FRIEND_CODE?: string;
  ADMIN_TOKEN?: string;
}

export const CATEGORIES = ["beers", "adventure", "food", "chill", "other"] as const;
type Category = (typeof CATEGORIES)[number];

const MAX_NAME = 60;
const MAX_DESCRIPTION = 500;
const MAX_SLOTS_PER_REQUEST = 100;

// Per-IP limits, counted over the last hour.
const BOOKING_ATTEMPTS_PER_HOUR = 10;
const ADMIN_FAILURES_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      const response = await route(request, env);
      for (const [key, value] of Object.entries(cors)) {
        response.headers.set(key, value);
      }
      return response;
    } catch (error) {
      if (error instanceof HttpError) {
        return json({ error: error.message }, error.status, cors);
      }
      console.error(error);
      return json({ error: "Something went wrong" }, 500, cors);
    }
  },
} satisfies ExportedHandler<Env>;

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method;

  if (path === "/api/slots" && method === "GET") return listPublicSlots(env);
  if (path === "/api/bookings" && method === "POST") return createBooking(request, env);

  if (path.startsWith("/api/admin/")) {
    await requireAdmin(request, env);

    if (path === "/api/admin/slots" && method === "GET") return listAdminSlots(env);
    if (path === "/api/admin/slots" && method === "POST") return createSlots(request, env);

    const slotMatch = path.match(/^\/api\/admin\/slots\/(\d+)$/);
    if (slotMatch && method === "DELETE") return deleteSlot(Number(slotMatch[1]), env);

    const bookingMatch = path.match(/^\/api\/admin\/bookings\/(\d+)$/);
    if (bookingMatch && method === "DELETE") return deleteBooking(Number(bookingMatch[1]), env);
  }

  throw new HttpError(404, "Not found");
}

// ---------- public ----------

async function listPublicSlots(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT s.id, s.starts_at, s.ends_at, b.id IS NOT NULL AS taken
       FROM slots s
       LEFT JOIN bookings b ON b.slot_id = s.id
      WHERE s.ends_at > ?
      ORDER BY s.starts_at
      LIMIT 500`,
  )
    .bind(new Date().toISOString())
    .all<{ id: number; starts_at: string; ends_at: string; taken: number }>();

  // Only times and taken/free. Never who booked or what for.
  const slots = results.map((row) => ({
    id: row.id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    taken: Boolean(row.taken),
  }));
  return json({ slots, categories: CATEGORIES });
}

async function createBooking(request: Request, env: Env): Promise<Response> {
  if (!env.FRIEND_CODE) throw new HttpError(503, "Bookings aren't open yet");

  const limitKey = await attemptKey("booking", request);
  if ((await countAttempts(env, limitKey, HOUR_MS)) >= BOOKING_ATTEMPTS_PER_HOUR) {
    throw new HttpError(429, "Too many tries. Give it an hour and try again.");
  }
  await recordAttempt(env, limitKey);

  const body = await readJson(request);
  const code = String(body.code ?? "").trim();
  if (!(await safeEqual(code, env.FRIEND_CODE))) {
    throw new HttpError(401, "That friend code didn't work");
  }

  const slotId = Number(body.slotId);
  if (!Number.isInteger(slotId) || slotId <= 0) throw new HttpError(400, "Pick a slot");

  const name = cleanText(body.name, MAX_NAME);
  if (!name) throw new HttpError(400, "Add your name");

  const category = String(body.category ?? "") as Category;
  if (!CATEGORIES.includes(category)) throw new HttpError(400, "Pick what kind of plan it is");

  const description = cleanText(body.description, MAX_DESCRIPTION);
  if (!description) throw new HttpError(400, "Say a little about the plan");

  try {
    const result = await env.DB.prepare(
      `INSERT INTO bookings (slot_id, name, category, description)
       SELECT id, ?, ?, ? FROM slots WHERE id = ? AND starts_at > ?`,
    )
      .bind(name, category, description, slotId, new Date().toISOString())
      .run();
    if (!result.meta.changes) throw new HttpError(404, "That slot isn't available any more");
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (String(error).includes("UNIQUE")) {
      throw new HttpError(409, "Someone just grabbed that slot");
    }
    throw error;
  }

  return json({ ok: true }, 201);
}

// ---------- admin ----------

async function requireAdmin(request: Request, env: Env): Promise<void> {
  if (!env.ADMIN_TOKEN) throw new HttpError(503, "Admin isn't set up yet");
  const limitKey = await attemptKey("admin-fail", request);
  if ((await countAttempts(env, limitKey, HOUR_MS)) >= ADMIN_FAILURES_PER_HOUR) {
    throw new HttpError(429, "Too many wrong passwords. Try again in an hour.");
  }
  const header = request.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!(await safeEqual(token, env.ADMIN_TOKEN))) {
    await recordAttempt(env, limitKey);
    throw new HttpError(401, "Wrong admin password");
  }
}

async function listAdminSlots(env: Env): Promise<Response> {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT s.id, s.starts_at, s.ends_at,
            b.id AS booking_id, b.name, b.category, b.description, b.created_at AS booked_at
       FROM slots s
       LEFT JOIN bookings b ON b.slot_id = s.id
      WHERE s.ends_at > ?
      ORDER BY s.starts_at
      LIMIT 1000`,
  )
    .bind(since)
    .all<{
      id: number;
      starts_at: string;
      ends_at: string;
      booking_id: number | null;
      name: string | null;
      category: string | null;
      description: string | null;
      booked_at: string | null;
    }>();

  const slots = results.map((row) => ({
    id: row.id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    booking:
      row.booking_id === null
        ? null
        : {
            id: row.booking_id,
            name: row.name,
            category: row.category,
            description: row.description,
            bookedAt: row.booked_at,
          },
  }));
  return json({ slots });
}

async function createSlots(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  const input = Array.isArray(body.slots) ? body.slots : [];
  if (input.length === 0) throw new HttpError(400, "No slots to add");
  if (input.length > MAX_SLOTS_PER_REQUEST) {
    throw new HttpError(400, `Add at most ${MAX_SLOTS_PER_REQUEST} slots at once`);
  }

  const rows = input.map((slot: Record<string, unknown>) => {
    const start = new Date(String(slot?.startsAt ?? ""));
    const end = new Date(String(slot?.endsAt ?? ""));
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new HttpError(400, "Each slot needs a valid start and end");
    }
    if (end <= start) throw new HttpError(400, "A slot has to end after it starts");
    return { startsAt: start.toISOString(), endsAt: end.toISOString() };
  });

  const insert = env.DB.prepare(`INSERT INTO slots (starts_at, ends_at) VALUES (?, ?)`);
  await env.DB.batch(rows.map((row: { startsAt: string; endsAt: string }) => insert.bind(row.startsAt, row.endsAt)));
  return json({ ok: true, added: rows.length }, 201);
}

async function deleteSlot(id: number, env: Env): Promise<Response> {
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM bookings WHERE slot_id = ?`).bind(id),
    env.DB.prepare(`DELETE FROM slots WHERE id = ?`).bind(id),
  ]);
  return json({ ok: true });
}

async function deleteBooking(id: number, env: Env): Promise<Response> {
  await env.DB.prepare(`DELETE FROM bookings WHERE id = ?`).bind(id).run();
  return json({ ok: true });
}

// ---------- helpers ----------

function corsHeaders(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(",").map((value) => value.trim());
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw new HttpError(400, "Expected a JSON body");
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

/** Rate-limit key for this kind of request from this IP. The IP is stored only as a hash. */
async function attemptKey(kind: string, request: Request): Promise<string> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${kind}:${hex}`;
}

async function countAttempts(env: Env, key: string, windowMs: number): Promise<number> {
  const since = new Date(Date.now() - windowMs).toISOString();
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM attempts WHERE key = ? AND created_at > ?`)
    .bind(key, since)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

async function recordAttempt(env: Env, key: string): Promise<void> {
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * HOUR_MS).toISOString();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO attempts (key, created_at) VALUES (?, ?)`).bind(key, now.toISOString()),
    env.DB.prepare(`DELETE FROM attempts WHERE created_at < ?`).bind(dayAgo),
  ]);
}

/** Compares two secrets without leaking how much of them matched. */
async function safeEqual(a: string, b: string): Promise<boolean> {
  if (!a || !b) return false;
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}
