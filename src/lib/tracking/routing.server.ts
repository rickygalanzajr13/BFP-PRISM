// Driving routes from OSRM (server only). Only the two coordinates are sent to the routing service.
// Destinations are looked up from the registry by incident ID, never taken from the browser.
import { households, initialIncidents } from "../mock-data";
import { OPERATING_AREA } from "./schema";
import { STATION } from "./station";
import type { DrivingRoute, RouteResult, RouteStep } from "./types";

const cache = new Map<string, DrivingRoute>();

export const findIncident = (incidentId: string) => initialIncidents.find((i) => i.id === incidentId);

interface OsrmStep {
  distance: number;
  name?: string;
  maneuver: { type: string; modifier?: string; exit?: number };
}

function describe({ name, maneuver }: OsrmStep) {
  const road = name ? ` onto ${name}` : "";
  const turn = maneuver.modifier ?? "";
  switch (maneuver.type) {
    case "depart":
      return `Head out${name ? ` on ${name}` : ""}`;
    case "arrive":
      return "Arrive at the destination";
    case "roundabout":
    case "rotary":
      return `At the roundabout, take exit ${maneuver.exit ?? ""}${road}`.trim();
    case "merge":
      return `Merge ${turn}${road}`;
    case "fork":
      return `Keep ${turn.replace("slight ", "")}${road}`;
    default:
      if (turn === "uturn") return `Make a U-turn${road}`;
      if (!turn || turn === "straight") return `Continue straight${road}`;
      return `Turn ${turn}${road}`;
  }
}

function coordinatesFor(incidentId: string) {
  const incident = findIncident(incidentId);
  const home = households.find((h) => h.id === incident?.householdId);
  if (!home) return null;
  const { latitude, longitude } = home;
  const inArea =
    latitude >= OPERATING_AREA.minLat && latitude <= OPERATING_AREA.maxLat && longitude >= OPERATING_AREA.minLng && longitude <= OPERATING_AREA.maxLng;
  return inArea ? { latitude, longitude } : null;
}

export async function routeForIncident(incidentId: string): Promise<RouteResult> {
  const cached = cache.get(incidentId);
  if (cached) return { ok: true, route: cached };
  const to = coordinatesFor(incidentId);
  if (!to) return { ok: false, error: "Coordinates for this household are unavailable, so no route can be shown." };

  const base = (process.env["OSRM_URL"] || "https://router.project-osrm.org").replace(/\/+$/, "");
  const path = `${STATION.longitude},${STATION.latitude};${to.longitude},${to.latitude}`;
  try {
    const response = await fetch(`${base}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=true`, {
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await response.json()) as {
      code?: string;
      routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] }; legs: { steps: OsrmStep[] }[] }[];
    };
    const found = body.routes?.[0];
    if (!response.ok || body.code !== "Ok" || !found || found.geometry.coordinates.length < 2) {
      return { ok: false, error: "No driving route was found to this household." };
    }
    const steps: RouteStep[] = found.legs.flatMap((leg) => leg.steps.map((s) => ({ instruction: describe(s), distanceMeters: s.distance })));
    const route: DrivingRoute = {
      points: found.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceMeters: found.distance,
      durationSeconds: found.duration,
      steps,
    };
    cache.set(incidentId, route);
    return { ok: true, route };
  } catch {
    return { ok: false, error: "The routing service could not be reached." };
  }
}
