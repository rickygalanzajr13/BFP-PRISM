// Actual GPS ingestion (server only). Nothing here generates positions; simulation lives in
// sessions.server.ts and never calls this module.
// Latest positions are held in server memory until the planned database exists.
import { demoResponseUnits } from "../mock-data";
import { findIncident } from "./routing.server";
import { locationUpdateSchema } from "./schema";
import type { TrackedLocation } from "./types";

const MAX_BODY = 2048;
const MAX_AGE_MS = 5 * 60_000;
const MAX_CLOCK_SKEW_MS = 60_000;
const latest = new Map<string, TrackedLocation>();

export const getLatestDeviceLocation = (vehicleId: string) => latest.get(vehicleId) ?? null;

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

function sameSecret(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length);
  return diff === 0;
}

export async function handleLocationPost(request: Request, now = Date.now()): Promise<Response> {
  const token = process.env["TRACKING_INGEST_TOKEN"] ?? "";
  if (token.length < 24) return reply(503, { error: "Device location ingestion is not enabled." });
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${token}`)) return reply(401, { error: "Unauthorized." });

  const text = await request.text();
  if (text.length > MAX_BODY) return reply(413, { error: "Payload too large." });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return reply(400, { error: "Body must be JSON." });
  }
  const parsed = locationUpdateSchema.safeParse(json);
  if (!parsed.success) {
    return reply(422, { error: "Invalid location update.", fields: parsed.error.issues.map((i) => i.path.join(".") || i.message) });
  }
  const update = parsed.data;
  if (!demoResponseUnits.some((u) => u.id === update.vehicleId)) return reply(404, { error: "Vehicle is not registered." });
  const incident = findIncident(update.incidentId);
  if (!incident || incident.responseStatus === "Resolved") return reply(404, { error: "Incident is not active." });

  const measured = Date.parse(update.timestamp);
  if (measured > now + MAX_CLOCK_SKEW_MS || measured < now - MAX_AGE_MS) return reply(422, { error: "Timestamp is too old or in the future." });
  const previous = latest.get(update.vehicleId);
  if (previous && measured <= Date.parse(previous.timestamp)) return reply(409, { error: "A newer location is already stored." });

  latest.set(update.vehicleId, { ...update, source: "device" });
  return reply(202, { accepted: true });
}
