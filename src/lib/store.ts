import { isInScope } from "./geo-scope";
// Client-side mock store. Swap the mutation bodies for API calls
// (e.g. PATCH /api/incidents/:id) once the Node/SQLite backend exists.
import { useMemo, useSyncExternalStore } from "react";
import { initialIncidents, households as initialHouseholds, devices } from "./mock-data";
import { ACCESSIBILITY_TAGS, type AccessibilityTag, type Household, type Incident, type IncidentEvent, type IncidentEventType, type RegisteredContact } from "./types";

let incidents: Incident[] = initialIncidents;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const emit = () => listeners.forEach((l) => l());

export function useIncidents() {
  return useSyncExternalStore(subscribe, () => incidents, () => initialIncidents);
}

const patch = (id: string, f: (i: Incident) => Partial<Incident>) => {
  incidents = incidents.map((i) => (i.id === id ? { ...i, ...f(i) } : i));
  emit();
};

function event(id: string, incidentId: string, type: IncidentEventType, timestamp: string, description: string): IncidentEvent {
  return { id, incidentId, type, timestamp, description };
}

function eventsForIncident(i: Incident): IncidentEvent[] {
  const rows: IncidentEvent[] = [
    event(`${i.id}-detected`, i.id, "Hazard Detected", i.detectedAt, `${i.hazardType} detected by ${i.deviceId}.`),
    event(`${i.id}-created`, i.id, "Incident Created", i.detectedAt, "Incident record created from the sensor alert."),
    event(`${i.id}-sms`, i.id, "SMS Notification", i.detectedAt, `SMS notification status: ${i.smsNotificationStatus}.`),
  ];
  if (i.receivedAt) rows.push(event(`${i.id}-acknowledged`, i.id, "Alert Acknowledged", i.receivedAt, "Alert acknowledged by BFP personnel."));
  if (i.receivedAt) rows.push(event(`${i.id}-received`, i.id, "Response Status Changed", i.receivedAt, "Response status changed to Received."));
  if (i.respondingAt) rows.push(event(`${i.id}-responding`, i.id, "Response Status Changed", i.respondingAt, "Response status changed to Responding."));
  if (i.resolvedAt) {
    rows.push(event(`${i.id}-resolved`, i.id, "Response Status Changed", i.resolvedAt, "Response status changed to Resolved."));
    rows.push(event(`${i.id}-${i.outcome === "False Alert" ? "false-alert" : "resolved"}`, i.id, i.outcome === "False Alert" ? "False Alert Classified" : "Incident Resolved", i.resolvedAt, i.outcome === "False Alert" ? "Incident classified as a false alert." : "Incident marked as resolved."));
  }
  return rows;
}

const initialIncidentEvents: IncidentEvent[] = initialIncidents.flatMap(eventsForIncident);
let incidentEvents: IncidentEvent[] = initialIncidentEvents;
const incidentEventListeners = new Set<() => void>();
const incidentEventSubscribe = (l: () => void) => (incidentEventListeners.add(l), () => incidentEventListeners.delete(l));
export function useIncidentEvents(incidentId?: string) {
  const all = useSyncExternalStore(incidentEventSubscribe, () => incidentEvents, () => initialIncidentEvents);
  return useMemo(() => incidentId ? all.filter((e) => e.incidentId === incidentId) : all, [all, incidentId]);
}
function recordIncidentEvent(e: IncidentEvent) {
  incidentEvents = [...incidentEvents, e];
  incidentEventListeners.forEach((l) => l());
}

export function markReceived(id: string) {
  const now = new Date().toISOString();
  patch(id, (i) => ({ responseStatus: "Received", alertStatus: "Acknowledged", receivedAt: now,
    responseTime: Math.max(0, Math.round((Date.now() - new Date(i.detectedAt).getTime()) / 1000)) }));
  recordIncidentEvent(event(`${id}-ack-${now}`, id, "Alert Acknowledged", now, "Alert acknowledged by BFP personnel."));
  recordIncidentEvent(event(`${id}-received-${now}`, id, "Response Status Changed", now, "Response status changed to Received."));
}
export const markResponding = (id: string) => {
  const now = new Date().toISOString();
  patch(id, () => ({ responseStatus: "Responding", respondingAt: now }));
  recordIncidentEvent(event(`${id}-responding-${now}`, id, "Response Status Changed", now, "Response status changed to Responding."));
};
export const markResolved = (id: string, outcome: "Actual Incident" | "False Alert") => {
  const now = new Date().toISOString();
  patch(id, () => ({ responseStatus: "Resolved", resolvedAt: now, outcome }));
  recordIncidentEvent(event(`${id}-resolved-${now}`, id, "Response Status Changed", now, "Response status changed to Resolved."));
  recordIncidentEvent(event(`${id}-${outcome.toLowerCase().replace(" ", "-")}-${now}`, id, outcome === "False Alert" ? "False Alert Classified" : "Incident Resolved", now, outcome === "False Alert" ? "Incident classified as a false alert." : "Incident marked as resolved."));
};

// --- Households (swap for /api/households/:id/contacts later) ---
let hhState: Household[] = initialHouseholds;
const hhListeners = new Set<() => void>();
const hhSubscribe = (l: () => void) => (hhListeners.add(l), () => hhListeners.delete(l));
export function useHouseholds() {
  return useSyncExternalStore(hhSubscribe, () => hhState, () => initialHouseholds);
}
export const useHousehold = (id: string) => useHouseholds().find((h) => h.id === id);
export const getHousehold = (id: string) => hhState.find((h) => h.id === id);

function setContacts(householdId: string, f: (c: RegisteredContact[]) => RegisteredContact[]) {
  hhState = hhState.map((h) => (h.id === householdId ? { ...h, registeredContacts: f(h.registeredContacts) } : h));
  hhListeners.forEach((l) => l());
}
/** Add or update a contact. Marking one primary clears the previous primary. */
export function saveContact(householdId: string, contact: RegisteredContact) {
  setContacts(householdId, (list) => {
    const exists = list.some((c) => c.contactId === contact.contactId);
    const next = exists ? list.map((c) => (c.contactId === contact.contactId ? contact : c)) : [...list, contact];
    return contact.isPrimaryContact ? next.map((c) => ({ ...c, isPrimaryContact: c.contactId === contact.contactId })) : next;
  });
}
export const removeContact = (householdId: string, contactId: string) =>
  setContacts(householdId, (list) => list.filter((c) => c.contactId !== contactId));

/** Registered SMS recipients = contacts with smsEnabled. Real SMS sending is not implemented (demo). */
export const getSmsRecipients = (h: Household) => h.registeredContacts.filter((c) => c.smsEnabled && c.contactNumber.trim());
export const getPrimaryContact = (h: Household) => h.registeredContacts.find((c) => c.isPrimaryContact);

/** Aggregate accessibility tags, e.g. { Senior: 2, PWD: 1 }. */
export function accessibilitySummary(h: Household) {
  const counts = new Map<AccessibilityTag, number>();
  h.registeredContacts.forEach((c) => c.accessibilityTags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  return ACCESSIBILITY_TAGS.filter((t) => counts.has(t)).map((t) => ({ tag: t, count: counts.get(t)! }));
}

export const getDevice = (id: string) => devices.find((d) => d.id === id);
export { initialHouseholds as households, devices };

// --- Power events (swap for GET /api/devices/:id/power-events and a POST ingest endpoint later) ---
import { initialPowerEvents } from "./mock-data";
import type { PowerEvent } from "./types";
let powerEvents: PowerEvent[] = initialPowerEvents;
const peListeners = new Set<() => void>();
const peSubscribe = (l: () => void) => (peListeners.add(l), () => peListeners.delete(l));
export const usePowerEvents = () => useSyncExternalStore(peSubscribe, () => powerEvents, () => initialPowerEvents);
/** Ingest a power event reported by a node. Identical consecutive events per device are deduplicated. */
export function recordPowerEvent(e: PowerEvent) {
  const last = powerEvents.find((x) => x.deviceId === e.deviceId);
  if (powerEvents.some((x) => x.id === e.id) || (last && last.type === e.type)) return;
  powerEvents = [e, ...powerEvents];
  peListeners.forEach((l) => l());
}

// --- Fire hydrants (swap for /api/hydrants later) ---
import { seedHydrants } from "./hydrant-data";
import type { Hydrant } from "./types";

/** Insert seed records by stable ID; existing records (user edits) are kept. */
export function mergeSeed(existing: Hydrant[], seed: Hydrant[]): Hydrant[] {
  const ids = new Set(existing.map((h) => h.id));
  return [...existing, ...seed.filter((s) => !ids.has(s.id))];
}
let hydrants: Hydrant[] = mergeSeed([], seedHydrants);
const hyListeners = new Set<() => void>();
const hySubscribe = (l: () => void) => (hyListeners.add(l), () => hyListeners.delete(l));
const hyEmit = () => hyListeners.forEach((l) => l());
export const useHydrants = () => useSyncExternalStore(hySubscribe, () => hydrants, () => seedHydrants);

/** Update editable fields. Source coordinates are never overwritten. */
export function updateHydrant(id: string, p: Partial<Omit<Hydrant, "id" | "sourceLatitude" | "sourceLongitude" | "source">>) {
  hydrants = hydrants.map((h) => (h.id === id ? { ...h, ...p } : h));
  hyEmit();
}
export function deleteHydrant(id: string) { hydrants = hydrants.filter((h) => h.id !== id); hyEmit(); }

export function distanceMeters(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180, R = 6371000;
  const x = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
/** Nearest hydrants with verified coordinates, sorted by straight-line distance. */
export function nearestHydrants(list: Hydrant[], lat: number, lng: number, n = 3) {
  list = list.filter((h) => isInScope(h.latitude, h.longitude));
  return list.filter((h) => h.coordinateStatus === "Verified")
    .map((h) => ({ h, d: distanceMeters(lat, lng, h.latitude, h.longitude) }))
    .sort((a, b) => a.d - b.d).slice(0, n);
}
export const hydrantTone = (s: Hydrant["operationalStatus"]) => (s === "Operational" ? "normal" : s === "Non-Operational" ? "critical" : "offline") as "normal" | "critical" | "offline";
