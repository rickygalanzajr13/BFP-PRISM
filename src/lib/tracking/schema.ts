// Input validation for the tracking server functions and the device ingestion endpoint.
import { z } from "zod";
import { PLAYBACK_SPEEDS } from "./types";

/** Rough Metro Manila box. Positions outside it are rejected as implausible for this substation. */
export const OPERATING_AREA = { minLat: 14.3, maxLat: 14.9, minLng: 120.85, maxLng: 121.25 };

const incidentId = z.string().trim().min(1).max(40);
const vehicleId = z.string().trim().min(1).max(40);
const playback = z.number().refine((v) => (PLAYBACK_SPEEDS as readonly number[]).includes(v), "Unsupported speed");

export const incidentRequestSchema = z.object({ incidentId });
export const startRequestSchema = z.object({ incidentId, vehicleId, playback });
export const controlRequestSchema = z.discriminatedUnion("action", [
  z.object({ incidentId, action: z.literal("pause") }),
  z.object({ incidentId, action: z.literal("resume") }),
  z.object({ incidentId, action: z.literal("playback"), playback }),
]);

export const locationUpdateSchema = z
  .object({
    incidentId,
    vehicleId,
    latitude: z.number().finite().min(OPERATING_AREA.minLat).max(OPERATING_AREA.maxLat),
    longitude: z.number().finite().min(OPERATING_AREA.minLng).max(OPERATING_AREA.maxLng),
    timestamp: z.string().datetime({ offset: true }),
    speed: z.number().finite().min(0).max(200).optional(),
    heading: z.number().finite().min(0).lt(360).optional(),
  })
  .strict();
