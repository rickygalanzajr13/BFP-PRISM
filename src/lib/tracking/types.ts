// Shared tracking types (client and server).

/** Where a position came from. Simulated positions must never be shown as real ones. */
export type LocationSource = "simulated" | "device";

/** One location report. A future GPS device or Android app sends everything except `source`. */
export interface LocationUpdate {
  incidentId: string;
  vehicleId: string;
  latitude: number;
  longitude: number;
  timestamp: string; // ISO 8601, when the position was measured
  speed?: number | undefined; // km/h
  heading?: number | undefined; // degrees clockwise from north
}

export interface TrackedLocation extends LocationUpdate {
  source: LocationSource;
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
}

export interface DrivingRoute {
  points: [number, number][]; // [lat, lng] along the road network
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
}

export type RouteResult = { ok: true; route: DrivingRoute } | { ok: false; error: string };

export const PLAYBACK_SPEEDS = [1, 5, 10, 20] as const;

export interface TrackingSnapshot {
  incidentId: string;
  vehicleId: string;
  state: "running" | "paused" | "arrived";
  playback: number;
  travelledMeters: number; // along the route
  totalMeters: number;
  remainingMeters: number;
  remainingSeconds: number; // at normal road speed
  location: TrackedLocation;
}

export interface TrackingStatus {
  session: TrackingSnapshot | null;
  /** Units already tracking another incident. */
  busyVehicleIds: string[];
}
