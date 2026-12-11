// Simulated GPS sessions (server only), one per incident, held in memory until a database exists.
// A position is computed from elapsed time whenever it is read, so no server timer is needed.
// Real device data goes through ingest.server.ts and never passes through this module.
import { demoResponseUnits } from "../mock-data";
import { pointAlong, routeLength } from "./geo";
import { findIncident, routeForIncident } from "./routing.server";
import type { DrivingRoute, TrackingSnapshot, TrackingStatus } from "./types";

interface Session {
  incidentId: string;
  vehicleId: string;
  route: DrivingRoute;
  length: number;
  travelled: number; // metres reached at `since`
  since: number | null; // null while paused
  playback: number;
}

const sessions = new Map<string, Session>();

function travelledAt(s: Session, now: number) {
  if (s.since === null) return s.travelled;
  const metersPerSecond = s.route.durationSeconds > 0 ? s.length / s.route.durationSeconds : 8;
  return Math.min(s.length, s.travelled + ((now - s.since) / 1000) * metersPerSecond * s.playback);
}

/** Freeze progress at `now` before changing state or speed. */
function settle(s: Session, now: number) {
  s.travelled = travelledAt(s, now);
  if (s.since !== null) s.since = now;
}

function snapshot(s: Session, now: number): TrackingSnapshot {
  const travelled = travelledAt(s, now);
  const state = travelled >= s.length ? "arrived" : s.since === null ? "paused" : "running";
  const { position, heading } = pointAlong(s.route.points, travelled);
  const remaining = Math.max(0, s.length - travelled);
  return {
    incidentId: s.incidentId,
    vehicleId: s.vehicleId,
    state,
    playback: s.playback,
    travelledMeters: travelled,
    totalMeters: s.length,
    remainingMeters: remaining,
    remainingSeconds: s.length > 0 ? (remaining / s.length) * s.route.durationSeconds : 0,
    location: {
      incidentId: s.incidentId,
      vehicleId: s.vehicleId,
      latitude: position[0],
      longitude: position[1],
      timestamp: new Date(now).toISOString(),
      speed: state === "running" && s.route.durationSeconds > 0 ? Math.round((s.length / s.route.durationSeconds) * 3.6) : 0,
      heading,
      source: "simulated",
    },
  };
}

export function getStatus(incidentId: string, now = Date.now()): TrackingStatus {
  const session = sessions.get(incidentId);
  return {
    session: session ? snapshot(session, now) : null,
    busyVehicleIds: [...sessions.values()].filter((s) => s.incidentId !== incidentId).map((s) => s.vehicleId),
  };
}

export async function startSession(incidentId: string, vehicleId: string, playback: number): Promise<{ ok: boolean; error?: string }> {
  const incident = findIncident(incidentId);
  if (!incident || incident.responseStatus === "Resolved") return { ok: false, error: "This incident cannot be tracked." };
  if (!demoResponseUnits.some((u) => u.id === vehicleId)) return { ok: false, error: "That unit is not registered." };
  const result = await routeForIncident(incidentId);
  if (!result.ok) return { ok: false, error: result.error };
  // Checked after the await so two quick requests cannot claim the same unit.
  if (getStatus(incidentId).busyVehicleIds.includes(vehicleId)) return { ok: false, error: `${vehicleId} is already tracking another incident.` };
  sessions.set(incidentId, {
    incidentId,
    vehicleId,
    route: result.route,
    length: routeLength(result.route.points),
    travelled: 0,
    since: Date.now(),
    playback,
  });
  return { ok: true };
}

export function controlSession(incidentId: string, change: { action: "pause" | "resume" } | { action: "playback"; playback: number }) {
  const s = sessions.get(incidentId);
  if (!s) return;
  const now = Date.now();
  settle(s, now);
  if (change.action === "pause") s.since = null;
  if (change.action === "resume") s.since = now;
  if (change.action === "playback") s.playback = change.playback;
}

/** Reset and end are the same on the server: the session and its positions are discarded. */
export const endSession = (incidentId: string) => void sessions.delete(incidentId);
