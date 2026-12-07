import { HAZARD_TYPES, type HazardType, type Incident } from "./types";

export interface HazardMeta {
  label: HazardType;
  shortLabel: string;
  sensor: string;
}

export const HAZARD_META: Record<HazardType, HazardMeta> = {
  "Visible Flame": {
    label: "Visible Flame",
    shortLabel: "Visible Flame",
    sensor: "IR Flame Sensor",
  },
  Smoke: {
    label: "Smoke",
    shortLabel: "Smoke",
    sensor: "MQ-2 Sensor",
  },
  "Combustible Gas": {
    label: "Combustible Gas",
    shortLabel: "Combustible Gas",
    sensor: "MQ-2 Sensor",
  },
  "High Temperature": {
    label: "High Temperature",
    shortLabel: "High Temp",
    sensor: "DHT22 Sensor",
  },
};

type HazardSource = Pick<Incident, "flameDetected" | "smokeLevel" | "gasLevel" | "temperature"> & {
  detectedHazards?: readonly (HazardType | string)[] | undefined;
  hazardType?: string | undefined;
};

function expandHazardValue(value: string, source: HazardSource): HazardType[] {
  const normalized = value.trim().toLowerCase();
  if (normalized === "visible flame" || normalized === "flame" || normalized === "fire") {
    return ["Visible Flame"];
  }
  if (normalized === "smoke") {
    return ["Smoke"];
  }
  if (normalized === "combustible gas" || normalized === "gas leak" || normalized === "gas") {
    return ["Combustible Gas"];
  }
  if (normalized === "high temperature" || normalized === "temperature") {
    return ["High Temperature"];
  }
  if (normalized === "fire / smoke") {
    const expanded: HazardType[] = [];
    if (source.flameDetected) expanded.push("Visible Flame");
    if (source.smokeLevel !== "Normal") expanded.push("Smoke");
    if (expanded.length === 0) expanded.push("Visible Flame", "Smoke");
    return expanded;
  }
  return [];
}

/**
 * Returns the distinct detected hazard types for an incident in canonical order.
 * Supports both the multi-hazard `detectedHazards` array and legacy single-hazard `hazardType` records.
 */
export function getIncidentHazards(incident: HazardSource): HazardType[] {
  const found = new Set<HazardType>();

  if (Array.isArray(incident.detectedHazards) && incident.detectedHazards.length > 0) {
    for (const item of incident.detectedHazards) {
      for (const h of expandHazardValue(String(item), incident)) {
        found.add(h);
      }
    }
  } else if (incident.hazardType) {
    for (const h of expandHazardValue(incident.hazardType, incident)) {
      found.add(h);
    }
  } else {
    if (incident.flameDetected) found.add("Visible Flame");
    if (incident.smokeLevel !== "Normal") found.add("Smoke");
    if (incident.gasLevel !== "Normal") found.add("Combustible Gas");
    if (incident.temperature >= 45) found.add("High Temperature");
  }

  return HAZARD_TYPES.filter((h) => found.has(h));
}

export function hasDetectedHazard(incident: HazardSource, hazard: string): boolean {
  if (!hazard) return true;
  return getIncidentHazards(incident).includes(hazard as HazardType);
}

export function formatHazardsText(hazards: readonly HazardType[]): string {
  return hazards.length > 0 ? hazards.join(", ") : "None detected";
}
