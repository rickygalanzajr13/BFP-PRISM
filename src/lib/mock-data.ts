// DEMO DATA — all names, numbers and addresses are fictional.
// Replace with API calls (see src/lib/store.ts) when the backend is available.
import type { Device, Household, Incident, HazardType, RiskLevel, Outcome, RegisteredContact, AccessibilityTag, PowerEvent } from "./types";

const H = (
  n: number, name: string, contact: string, address: string, barangay: string, landmark: string,
  road: Household["roadAccessibility"], cons: Household["houseConstruction"], notes: string, lat: number, lng: number,
): Household => ({
  id: `HH-${String(n).padStart(3, "0")}`, homeownerName: name,
  registeredContacts: [{ contactId: `C-${n}-1`, name, relationshipToHousehold: "Homeowner", contactNumber: contact, smsEnabled: true, isPrimaryContact: true, accessibilityTags: [] }],
  address, barangay, landmark,
  roadAccessibility: road, houseConstruction: cons, accessibilityNotes: notes,
  deviceId: `NODE-${String(n).padStart(3, "0")}`, latitude: lat, longitude: lng,
});

const baseHouseholds: Household[] = [
  H(1, "Juan Dela Cruz", "0917 555 0101", "123 Mabini Street", "Brgy. Commonwealth", "Near Commonwealth Elementary School", "Normal", "Concrete", "Gate opens inward. Water hydrant 40 m north.", 14.6981, 121.0792),
  H(2, "Ana Reyes", "0918 555 0102", "45 Rizal Road", "Brgy. Commonwealth", "Across Reyes Sari-sari Store", "Narrow", "Mixed", "Street width approx. 3 m; parked tricycles common.", 14.6935, 121.0842),
  H(3, "Maria Santos", "0919 555 0103", "88 Bonifacio Road", "Brgy. Commonwealth", "Beside Commonwealth Chapel", "Normal", "Concrete", "Two-storey; elderly resident on ground floor.", 14.7021, 121.0812),
  H(4, "Roberto Garcia", "0920 555 0104", "12 Luna Alley", "Brgy. Commonwealth", "Behind Commonwealth Covered Court", "Limited", "Light Materials", "Alley accessible on foot only; nearest truck access at Luna St. corner (60 m).", 14.6968, 121.0929),
  H(5, "Liza Mendoza", "0921 555 0105", "7 Aguinaldo Street", "Brgy. Commonwealth", "Near Commonwealth Health Center", "Normal", "Concrete", "LPG tank stored at rear kitchen.", 14.7002, 121.0768),
  H(6, "Carlos Villanueva", "0922 555 0106", "230 Quezon Avenue", "Brgy. Commonwealth", "Opposite Commonwealth Ave. Gas Station", "Normal", "Concrete", "Commercial ground floor (bakery).", 14.6962, 121.0871),
  H(7, "Teresita Aquino", "0923 555 0107", "19 Del Pilar Lane", "Brgy. Commonwealth", "Near Commonwealth Barangay Hall", "Narrow", "Light Materials", "Overhead electrical lines low across lane.", 14.7061, 121.0851),
  H(8, "Ramon Bautista", "0924 555 0108", "56 Burgos Street", "Brgy. Commonwealth", "Beside Bautista Rice Dealer", "Normal", "Mixed", "None.", 14.6989, 121.0867),
  H(9, "Josefina Cruz", "0925 555 0109", "3 Jacinto Extension", "Brgy. Commonwealth", "End of Jacinto Ext., near creek", "Limited", "Light Materials", "Creek on east side; footbridge only.", 14.7092, 121.0874),
  H(10, "Eduardo Ramos", "0926 555 0110", "101 Magsaysay Blvd", "Brgy. Commonwealth", "Near Commonwealth Public Market", "Normal", "Concrete", "Market traffic heavy 5–9 AM.", 14.7039, 121.0858),
];

// Extra fictional contacts (numbers use the 555 demo range).
const C = (id: string, name: string, rel: string, num: string, sms: boolean, tags: AccessibilityTag[] = []): RegisteredContact =>
  ({ contactId: id, name, relationshipToHousehold: rel, contactNumber: num, smsEnabled: sms, isPrimaryContact: false, accessibilityTags: tags });
const extra: Record<string, RegisteredContact[]> = {
  "HH-003": [C("C-3-2", "Pedro Santos", "Son", "0919 555 0203", true, ["Senior"]), C("C-3-3", "Ana Santos", "Daughter", "0919 555 0303", true)],
  "HH-004": [C("C-4-2", "Lourdes Garcia", "Mother", "", false, ["Senior", "Mobility Assistance"]), C("C-4-3", "Miguel Garcia", "Son", "0920 555 0204", true, ["Child/Minor"]), C("C-4-4", "Celia Garcia", "Sister", "0920 555 0304", true, ["PWD", "Hearing Assistance"])],
  "HH-002": [C("C-2-2", "Benjie Reyes", "Spouse", "0918 555 0202", true)],
  "HH-007": [C("C-7-2", "Nestor Aquino", "Spouse", "0923 555 0207", true, ["Senior"]), C("C-7-3", "Lina Aquino", "Granddaughter", "", false, ["Child/Minor", "Visual Assistance"])],
  "HH-009": [C("C-9-2", "Rodel Cruz", "Nephew", "0925 555 0209", true)],
};
export const households: Household[] = baseHouseholds.map((h) => ({ ...h, registeredContacts: [...h.registeredContacts, ...(extra[h.id] ?? [])] }));

const T = (h: number, m: number, day = "2026-09-29") => `${day}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+08:00`;

const offline = new Set(["NODE-003", "NODE-009"]);
// DEMO power telemetry: only nodes listed here are treated as having the power-sensing
// hardware installed. All others show "Not installed / Unavailable".
type PowerDemo = Pick<Device, "powerSource" | "batteryVoltage" | "batteryCondition" | "backupReadiness" | "externalPowerLostAt" | "lastPowerUpdateAt">;
const powerDemo: Record<string, PowerDemo> = {
  "NODE-001": { powerSource: "external", batteryVoltage: 4.12, batteryCondition: "normal", backupReadiness: "not_verified", externalPowerLostAt: null, lastPowerUpdateAt: T(10, 44) },
  "NODE-002": { powerSource: "external", batteryVoltage: 3.58, batteryCondition: "low", backupReadiness: "not_verified", externalPowerLostAt: null, lastPowerUpdateAt: T(10, 44) },
  "NODE-004": { powerSource: "battery", batteryVoltage: 3.86, batteryCondition: "normal", backupReadiness: "not_verified", externalPowerLostAt: T(10, 39), lastPowerUpdateAt: T(10, 44) },
  "NODE-007": { powerSource: "battery", batteryVoltage: 3.61, batteryCondition: "low", backupReadiness: "not_verified", externalPowerLostAt: T(10, 12), lastPowerUpdateAt: T(10, 43) },
  "NODE-009": { powerSource: "unknown", batteryVoltage: 3.32, batteryCondition: "critical", backupReadiness: "unknown", externalPowerLostAt: T(9, 20), lastPowerUpdateAt: T(9, 49) },
};
const noPower: PowerDemo = { powerSource: "unknown", batteryVoltage: null, batteryCondition: "unknown", backupReadiness: "unknown", externalPowerLostAt: null, lastPowerUpdateAt: null };

export const devices: Device[] = households.map((hh, i) => ({
  id: hh.deviceId,
  householdId: hh.id,
  status: offline.has(hh.deviceId) ? "Offline" : "Online",
  lastSeen: offline.has(hh.deviceId) ? T(9, 58 - i) : T(10, 44),
  sensorStatus: offline.has(hh.deviceId)
    ? "Offline"
    : hh.deviceId === "NODE-004" ? "Critical"
    : hh.deviceId === "NODE-002" || hh.deviceId === "NODE-007" ? "Warning" : "Normal",
  powerTelemetry: powerDemo[hh.deviceId] ? "supported" : "not_installed",
  batteryPercentage: null, // no validated estimation method in firmware yet
  ...(powerDemo[hh.deviceId] ?? noPower),
}));

const PE = (id: string, deviceId: string, type: PowerEvent["type"], at: string, rx: string | null, v: number | null, c: PowerEvent["batteryCondition"]): PowerEvent =>
  ({ id, deviceId, type, occurredAt: at, receivedAt: rx, batteryVoltage: v, batteryCondition: c });
export const initialPowerEvents: PowerEvent[] = [
  PE("PE-0009", "NODE-004", "External Power Lost", T(10, 39), T(10, 39), 3.97, "normal"),
  PE("PE-0008", "NODE-007", "Low Battery", T(10, 31), T(10, 31), 3.62, "low"),
  PE("PE-0007", "NODE-007", "External Power Lost", T(10, 12), T(10, 13), 3.95, "normal"),
  PE("PE-0006", "NODE-009", "Critical Battery", T(9, 47), null, 3.33, "critical"),
  PE("PE-0005", "NODE-009", "Low Battery", T(9, 31), null, 3.58, "low"),
  PE("PE-0004", "NODE-009", "External Power Lost", T(9, 20), T(9, 21), 3.94, "normal"),
  PE("PE-0003", "NODE-002", "Low Battery", T(7, 5), T(7, 5), 3.6, "low"),
  PE("PE-0002", "NODE-001", "External Power Restored", T(6, 2, "2026-09-28"), T(6, 2, "2026-09-28"), 3.91, "normal"),
  PE("PE-0001", "NODE-001", "External Power Lost", T(4, 48, "2026-09-28"), T(4, 49, "2026-09-28"), 4.1, "normal"),
];

const hh = (id: string) => households.find((h) => h.id === id)!;

function incident(p: Partial<Incident> & Pick<Incident, "id" | "householdId" | "detectedHazards" | "riskLevel" | "detectedAt">): Incident {
  const h = hh(p.householdId);
  return {
    deviceId: h.deviceId, latitude: h.latitude, longitude: h.longitude,
    temperature: 31, smokeLevel: "Normal", gasLevel: "Normal", flameDetected: false,
    alertStatus: "Not Acknowledged", responseStatus: "Detected",
    receivedAt: null, respondingAt: null, resolvedAt: null, responseTime: null, outcome: "Pending",
    ...p,
  };
}

const active: Incident[] = [
  incident({
    id: "PRISM-0027",
    householdId: "HH-004",
    detectedHazards: ["Visible Flame", "Smoke", "High Temperature"],
    riskLevel: "Critical",
    detectedAt: T(10, 42),
    temperature: 68.4,
    smokeLevel: "High",
    flameDetected: true,
  }),
  incident({
    id: "PRISM-0026",
    householdId: "HH-002",
    detectedHazards: ["Combustible Gas"],
    riskLevel: "Warning",
    detectedAt: T(10, 35),
    temperature: 30.2,
    gasLevel: "High",
    alertStatus: "Acknowledged",
    responseStatus: "Received",
    receivedAt: T(10, 37),
    responseTime: 118,
  }),
  incident({
    id: "PRISM-0025",
    householdId: "HH-007",
    detectedHazards: ["Smoke"],
    riskLevel: "Warning",
    detectedAt: T(10, 21),
    temperature: 36.8,
    smokeLevel: "Elevated",
    alertStatus: "Acknowledged",
    responseStatus: "Responding",
    receivedAt: T(10, 22),
    respondingAt: T(10, 24),
    responseTime: 74,
  }),
];

// Historical (closed) incidents with distinct single- and multi-hazard sensor combinations.
// Risk classification follows sensor threshold conditions, independent of any single hazard label.
interface HistoryProfile {
  detectedHazards: HazardType[];
  riskLevel: RiskLevel;
  temperature: number;
  smokeLevel: Incident["smokeLevel"];
  gasLevel: Incident["gasLevel"];
  flameDetected: boolean;
}

const historyProfiles: HistoryProfile[] = [
  { detectedHazards: ["Visible Flame", "Smoke", "High Temperature"], riskLevel: "Critical", temperature: 64.2, smokeLevel: "High", gasLevel: "Normal", flameDetected: true },
  { detectedHazards: ["Combustible Gas"], riskLevel: "Warning", temperature: 31.4, smokeLevel: "Normal", gasLevel: "Elevated", flameDetected: false },
  { detectedHazards: ["Smoke", "High Temperature"], riskLevel: "Critical", temperature: 56.5, smokeLevel: "High", gasLevel: "Normal", flameDetected: false },
  { detectedHazards: ["High Temperature"], riskLevel: "Warning", temperature: 47.8, smokeLevel: "Normal", gasLevel: "Normal", flameDetected: false },
  { detectedHazards: ["Visible Flame", "Smoke"], riskLevel: "Critical", temperature: 43.1, smokeLevel: "High", gasLevel: "Normal", flameDetected: true },
  { detectedHazards: ["Combustible Gas", "Smoke"], riskLevel: "Critical", temperature: 35.6, smokeLevel: "High", gasLevel: "High", flameDetected: false },
  { detectedHazards: ["Smoke"], riskLevel: "Warning", temperature: 34.0, smokeLevel: "Elevated", gasLevel: "Normal", flameDetected: false },
  { detectedHazards: ["Visible Flame"], riskLevel: "Warning", temperature: 33.5, smokeLevel: "Normal", gasLevel: "Normal", flameDetected: true },
];

const outcomes: Outcome[] = ["Resolved", "Resolved", "False Alert", "Resolved", "False Alert", "Resolved"];
const history: Incident[] = Array.from({ length: 24 }, (_, i) => {
  const n = 24 - i;
  const day = `2026-09-${String(28 - Math.floor(i * 1.1)).padStart(2, "0")}`;
  const hour = 6 + ((i * 5) % 15), min = (i * 13) % 60;
  const profile = historyProfiles[i % historyProfiles.length]!;
  const rt = 55 + ((i * 37) % 160);
  const ack = new Date(new Date(T(hour, min, day)).getTime() + rt * 1000).toISOString();
  const res = new Date(new Date(T(hour, min, day)).getTime() + (rt + 600 + i * 45) * 1000).toISOString();
  return incident({
    id: `PRISM-${String(n).padStart(4, "0")}`,
    householdId: households[(i * 3) % 10]!.id,
    detectedHazards: profile.detectedHazards,
    riskLevel: profile.riskLevel,
    detectedAt: T(hour, min, day),
    temperature: profile.temperature + (i % 3) * 0.4,
    smokeLevel: profile.smokeLevel,
    gasLevel: profile.gasLevel,
    flameDetected: profile.flameDetected,
    alertStatus: "Acknowledged",
    responseStatus: "Resolved",
    receivedAt: ack,
    respondingAt: new Date(new Date(ack).getTime() + 90000).toISOString(),
    resolvedAt: res,
    responseTime: rt,
    outcome: outcomes[i % outcomes.length]!,
  });
});

export const initialIncidents: Incident[] = [...active, ...history];

// Demonstration response units for simulated tracking. Not real BFP vehicles, plates or teams.
export const demoResponseUnits = [
  { id: "DEMO-FT-01", team: "Demo Team Alpha" },
  { id: "DEMO-FT-02", team: "Demo Team Bravo" },
  { id: "DEMO-FT-03", team: "Demo Team Charlie" },
];
