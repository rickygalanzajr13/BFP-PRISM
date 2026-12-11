// Tracking endpoints (TanStack Start server functions; CSRF-protected by src/start.ts).
// Server-only code is imported inside the handlers so it stays out of the browser bundle.
import { createServerFn } from "@tanstack/react-start";
import { controlRequestSchema, incidentRequestSchema, startRequestSchema } from "./schema";

export const getIncidentRoute = createServerFn({ method: "POST" })
  .validator(incidentRequestSchema)
  .handler(async ({ data }) => {
    const { routeForIncident } = await import("./routing.server");
    return routeForIncident(data.incidentId);
  });

export const getTrackingStatus = createServerFn({ method: "POST" })
  .validator(incidentRequestSchema)
  .handler(async ({ data }) => {
    const { getStatus } = await import("./sessions.server");
    return getStatus(data.incidentId);
  });

export const startTracking = createServerFn({ method: "POST" })
  .validator(startRequestSchema)
  .handler(async ({ data }) => {
    const { startSession } = await import("./sessions.server");
    return startSession(data.incidentId, data.vehicleId, data.playback);
  });

export const controlTracking = createServerFn({ method: "POST" })
  .validator(controlRequestSchema)
  .handler(async ({ data }) => {
    const { controlSession } = await import("./sessions.server");
    controlSession(data.incidentId, data);
  });

export const endTracking = createServerFn({ method: "POST" })
  .validator(incidentRequestSchema)
  .handler(async ({ data }) => {
    const { endSession } = await import("./sessions.server");
    endSession(data.incidentId);
  });
