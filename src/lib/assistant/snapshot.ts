// Builds the read-only, PII-free summary of dashboard records sent with each question.
// Records currently live in the browser store; once the Node/SQLite backend exists,
// build this on the server from the database instead and drop it from the request.
import { fmtShortDate, fmtTime } from "@/lib/format";
import { getIncidentHazards } from "@/lib/hazards";
import { HAZARD_TYPES, type Device, type Hydrant, type Incident } from "@/lib/types";
import type { AssistantSnapshot } from "./schema";

const tally = <T>(rows: T[], key: (row: T) => string) =>
  rows.reduce<Record<string, number>>((m, r) => ((m[key(r)] = (m[key(r)] ?? 0) + 1), m), {});

const record = (i: Incident): AssistantSnapshot["incidents"]["active"][number] => ({
  id: i.id,
  deviceId: i.deviceId,
  riskLevel: i.riskLevel,
  detectedHazards: getIncidentHazards(i),
  alertStatus: i.alertStatus,
  responseStatus: i.responseStatus,
  outcome: i.outcome,
  detectedAt: `${fmtShortDate(i.detectedAt)} ${fmtTime(i.detectedAt)}`,
  temperatureC: i.temperature,
  smokeLevel: i.smokeLevel,
  gasLevel: i.gasLevel,
  flameDetected: i.flameDetected,
});

export function buildSnapshot(data: {
  incidents: Incident[];
  devices: Device[];
  hydrants: Hydrant[];
  householdCount: number;
  now?: Date;
}): AssistantSnapshot {
  const { incidents, devices, hydrants } = data;
  const today = fmtShortDate((data.now ?? new Date()).toISOString());
  const newestFirst = [...incidents].sort(
    (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime(),
  );
  const deviceIds = (f: (d: Device) => boolean) => devices.filter(f).map((d) => d.id);

  return {
    dataSource: "Fictional demonstration data. No live sensor feed is connected.",
    currentDate: `${today} (Asia/Manila)`,
    incidents: {
      total: incidents.length,
      byRisk: tally(incidents, (i) => i.riskLevel),
      byResponseStatus: tally(incidents, (i) => i.responseStatus),
      byOutcome: tally(incidents, (i) => i.outcome),
      byHazard: Object.fromEntries(
        HAZARD_TYPES.map((h) => [
          h,
          incidents.filter((i) => getIncidentHazards(i).includes(h)).length,
        ]),
      ),
      latestRecordedDate: newestFirst[0] ? fmtShortDate(newestFirst[0].detectedAt) : null,
      active: newestFirst
        .filter((i) => i.responseStatus !== "Resolved")
        .slice(0, 50)
        .map(record),
      detectedToday: newestFirst
        .filter((i) => fmtShortDate(i.detectedAt) === today)
        .slice(0, 50)
        .map(record),
      mostRecent: newestFirst.slice(0, 10).map(record),
    },
    devices: {
      total: devices.length,
      online: devices.filter((d) => d.status === "Online").length,
      offline: deviceIds((d) => d.status === "Offline"),
      warningSensorStatus: deviceIds((d) => d.sensorStatus === "Warning"),
      criticalSensorStatus: deviceIds((d) => d.sensorStatus === "Critical"),
      onBackupBattery: deviceIds(
        (d) => d.powerTelemetry === "supported" && d.powerSource === "battery",
      ),
      lowOrCriticalBattery: deviceIds(
        (d) => d.batteryCondition === "low" || d.batteryCondition === "critical",
      ),
      withoutPowerTelemetry: devices.filter((d) => d.powerTelemetry !== "supported").length,
    },
    households: { total: data.householdCount },
    hydrants: {
      total: hydrants.length,
      operational: hydrants.filter((h) => h.operationalStatus === "Operational").length,
      nonOperational: hydrants.filter((h) => h.operationalStatus === "Non-Operational").length,
      coordinatesNeedVerification: hydrants.filter((h) => h.coordinateStatus !== "Verified").length,
    },
  };
}
