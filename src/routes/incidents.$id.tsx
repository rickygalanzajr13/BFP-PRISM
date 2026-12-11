// src/routes/incidents.$id.tsx  (full file)
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navigation } from "lucide-react";
import { useIncidents, useHousehold, getPrimaryContact, accessibilitySummary, markReceived, markResponding, markResolved, useHydrants, nearestHydrants, hydrantTone, usePowerEvents } from "@/lib/store";
import { getIncidentHazards } from "@/lib/hazards";
import { powerContextForIncident, batteryConditionLabel, fmtVoltage } from "@/lib/power";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { fmtDate, fmtTime, fmtDuration } from "@/lib/format";
import { RESPONSE_STEPS } from "@/lib/types";
import { IncidentMap } from "@/components/prism/IncidentMap";
import { HazardList } from "@/components/prism/HazardBadges";
import { Panel, Field, Status, toneOf, btnPrimaryCls, DemoNote } from "@/components/prism/ui";
import { cn } from "@/lib/utils";
import { TagChip } from "@/components/prism/HouseholdContacts";
import { RouteDirections, RouteSummary, useIncidentRoute } from "@/components/prism/IncidentNavigation";
import { TrackingDialog } from "@/components/prism/TrackingDialog";
import { STATION } from "@/lib/tracking/station";
import { endTracking } from "@/lib/tracking/tracking.functions";

export const Route = createFileRoute("/incidents/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Incident ${params.id} — BFP-PRISM` },
      { name: "description", content: `Pre-arrival information, location and sensor readings for incident ${params.id}.` },
      { property: "og:title", content: `Incident ${params.id} — BFP-PRISM` },
      { property: "og:description", content: `Pre-arrival information for incident ${params.id}.` },
    ],
  }),
  component: IncidentDetail,
});

type Confirm = "resolved" | "false" | null;

function Actions({ id, status, onConfirm }: { id: string; status: string; onConfirm: (c: Confirm) => void }) {
  if (status === "Detected") return <button className={btnPrimaryCls} onClick={() => markReceived(id)}>Mark as Received</button>;
  if (status === "Received") return <button className={btnPrimaryCls} onClick={() => markResponding(id)}>Mark as Responding</button>;
  if (status === "Responding") return (
    <div className="flex gap-2">
      <button className={btnPrimaryCls} onClick={() => onConfirm("false")}>Mark as False Alert</button>
      <button className={btnPrimaryCls} onClick={() => onConfirm("resolved")}>Mark as Resolved</button>
    </div>
  );
  return null;
}

function IncidentDetail() {
  const { id } = Route.useParams();
  const i = useIncidents().find((x) => x.id === id);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const h = useHousehold(i?.householdId ?? "");
  const hydrants = useHydrants();
  const powerEvents = usePowerEvents();
  const { result: routeResult, retry: retryRoute } = useIncidentRoute(id);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const responding = i?.responseStatus === "Responding";
  const resolved = i?.responseStatus === "Resolved";
  // A resolved incident keeps no tracking session.
  useEffect(() => {
    if (resolved) void endTracking({ data: { incidentId: id } }).catch(() => undefined);
  }, [resolved, id]);
  if (!i || !h) return <div className="py-16 text-center text-sm">Incident {id} not found. <Link to="/incidents" className="font-medium text-primary hover:underline">Back to Active Incidents</Link></div>;
  const primary = getPrimaryContact(h);
  const access = accessibilitySummary(h);
  const tagLabel = (t: string, n: number) => t === "Senior" || t === "PWD" || t === "Child/Minor" ? `${n} ${t === "Child/Minor" ? (n > 1 ? "Minors" : "Minor") : t === "Senior" && n > 1 ? "Seniors" : t}` : t;
  const near = nearestHydrants(hydrants, h.latitude, h.longitude);
  const power = powerContextForIncident(powerEvents, i);
  const step = RESPONSE_STEPS.indexOf(i.responseStatus);
  const hazards = getIncidentHazards(i);
  const headerAccent =
    i.riskLevel === "Critical" ? "border-l-critical" : i.riskLevel === "Warning" ? "border-l-warning" : "border-l-normal";
  const stamps = [i.detectedAt, i.receivedAt, i.respondingAt, i.resolvedAt];
  const route = routeResult?.ok ? routeResult.route : null;

  return (
    <div className="space-y-5">
      <div className={cn("rounded-xl border border-border border-l-4 bg-card px-5 py-4 shadow-[0_1px_3px_0_rgb(15_23_42/0.04)]", headerAccent)}>
        <div className="text-xs text-muted-foreground"><Link to={i.responseStatus === "Resolved" ? "/history" : "/incidents"} className="font-medium text-primary hover:underline">{i.responseStatus === "Resolved" ? "Incident History" : "Active Incidents"}</Link> / {i.id}</div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">INCIDENT #{i.id}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Response status: <b className="font-semibold text-foreground">{i.responseStatus}</b></p>
          </div>
          {responding && (
            <button className={cn(btnPrimaryCls, "h-11 w-full sm:h-10 sm:w-auto")} onClick={() => setTrackingOpen(true)}>
              <Navigation className="size-4" aria-hidden="true" />Track Response Team
            </button>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Status value={i.riskLevel} strong />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Detected Hazards:</span>
            <HazardList hazards={hazards} compact />
          </div>
          <span className="text-muted-foreground">Detected: {fmtDate(i.detectedAt)} — {fmtTime(i.detectedAt)}</span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
        <Panel title="Route to Incident" className="flex flex-col" bodyClass="flex flex-1 flex-col">
          <RouteSummary result={routeResult} retry={retryRoute} destination={`${h.address}, ${h.barangay}`} />
          <IncidentMap className="h-[420px] w-full lg:h-auto lg:min-h-[460px] lg:flex-1" selected={null} onSelect={() => {}} route={route?.points}
            markers={[
              { id: i.id, lat: i.latitude, lng: i.longitude, tone: toneOf(i.riskLevel), kind: "incident", label: `Destination: ${h.address} — ${i.id} (${i.riskLevel})` },
              { id: "station", lat: STATION.latitude, lng: STATION.longitude, tone: "normal", kind: "station", label: `Origin: ${STATION.name}` },
              ...near.map(({ h: hy }) => ({ id: hy.id, lat: hy.latitude, lng: hy.longitude, tone: hydrantTone(hy.operationalStatus), kind: "hydrant" as const, label: hy.id })),
            ]}
            renderPopup={(mid) => {
              if (mid === "station") return <b>{STATION.name}</b>;
              if (mid === i.id) return <div><b>{h.address}</b><div className="text-xs text-muted-foreground">{h.landmark}</div><div className="mt-1 text-xs">{i.latitude.toFixed(4)}, {i.longitude.toFixed(4)}</div></div>;
              const entry = near.find((x) => x.h.id === mid);
              if (!entry) return null;
              const hy = entry.h;
              return <div><b>{hy.id}</b><div className="text-xs">{hy.location}</div><div className="mt-1 text-xs">{entry.d < 1000 ? `${Math.round(entry.d)} m` : `${(entry.d / 1000).toFixed(2)} km`} from the household · {hy.recordedStatus}</div></div>;
            }} />
          <RouteDirections result={routeResult} />
        </Panel>
        <Panel title="Immediate Incident Information">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 p-5">
            <Field label="Homeowner / Involved Person" value={h.homeownerName} emphasis />
            <Field label="Primary Contact" value={primary?.contactNumber ? <a href={`tel:${primary.contactNumber.replace(/\s/g, "")}`} className="font-medium text-primary hover:underline">{primary.contactNumber}</a> : "—"} emphasis />
            <div className="col-span-2"><Field label="Exact Address" value={`${h.address}, ${h.barangay}`} emphasis /></div>
            <div className="col-span-2"><Field label="Nearest Landmark" value={h.landmark} /></div>
            <div className="col-span-2"><Field label="Detected Hazards (Sensor Findings)" value={<HazardList hazards={hazards} showSensor />} /></div>
            <Field label="Risk Classification" value={<Status value={i.riskLevel} strong />} />
            <Field label="Device" value={i.deviceId} />
            <Field label="Alert Status" value={<Status value={i.alertStatus} />} />
            <Field label="Response Status" value={i.responseStatus} />
            <Field label="Incident Outcome" value={<Status value={i.outcome} />} />
          </dl>
        </Panel>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_3px_0_rgb(15_23_42/0.04)]">
        <header className="border-b border-border bg-muted/40 px-5 py-3.5"><h2 className="text-sm font-semibold text-foreground">Pre-Arrival Information</h2></header>
        <div className="grid gap-4 p-5 md:grid-cols-3">
          <div className="rounded-lg border border-border border-l-4 border-l-primary bg-muted/25 p-3.5"><div className="text-xs font-medium text-muted-foreground">Road Accessibility</div>
            <div className={cn("mt-1 text-base font-semibold", h.roadAccessibility !== "Normal" ? "text-critical" : "text-foreground")}>{h.roadAccessibility === "Normal" ? "Normal / Truck Accessible" : `${h.roadAccessibility} Access`}</div></div>
          <div className="rounded-lg border border-border border-l-4 border-l-primary bg-muted/25 p-3.5"><div className="text-xs font-medium text-muted-foreground">House Construction</div>
            <div className={cn("mt-1 text-base font-semibold", h.houseConstruction === "Light Materials" ? "text-critical" : "text-foreground")}>{h.houseConstruction}</div></div>
          <div className="rounded-lg border border-border border-l-4 border-l-primary bg-muted/25 p-3.5"><div className="text-xs font-medium text-muted-foreground">Additional Accessibility Notes</div>
            <div className="mt-1 text-sm font-medium text-foreground">{h.accessibilityNotes}</div></div>
        </div>
        {power && (
          <div className="border-t border-border bg-amber-50/70 px-5 py-3.5 text-sm dark:bg-amber-950/30">
            <div className="font-semibold text-warning-foreground">External Power Lost — Running on Backup Battery</div>
            <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs text-foreground/80">
              <span>Power lost: {fmtTime(power.lost.occurredAt)}</span>
              <span>Battery: {batteryConditionLabel(power.latest).label} · {fmtVoltage(power.latest.batteryVoltage)}</span>
              <span>{power.latest.receivedAt ? "Received by system" : "Awaiting synchronization"}</span>
              <span className="text-muted-foreground">Device power event — not part of the hazard detection or outcome.</span>
            </div>
          </div>
        )}
      </section>

      <Panel title="Nearby Fire Hydrants">
        {near.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No hydrants with verified coordinates are registered.</p> : (
          <ul className="divide-y divide-border">
            {near.map(({ h: hy, d }) => (
              <li key={hy.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 text-sm", hy.operationalStatus === "Non-Operational" && "border-l-4 border-l-critical bg-critical-soft")}>
                <span className="w-20 font-semibold text-foreground">{hy.id}</span>
                <span className="min-w-0 flex-1">{hy.location}{hy.remarks && <span className="block text-xs text-muted-foreground">{hy.remarks}</span>}</span>
                <span className="w-20 text-right font-medium tabular-nums text-foreground">{d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(2)} km`}</span>
                <Status value={hy.recordedStatus} tone={hydrantTone(hy.operationalStatus)} strong={hy.operationalStatus === "Non-Operational"} />
                <Link to="/map" search={{ focus: hy.id }} className="text-xs font-medium text-primary hover:underline">View on Map</Link>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-border bg-muted/25 px-5 py-2.5 text-xs text-muted-foreground">Straight-line distance from the household. Status is from the recorded inventory; water availability, pressure, access and condition are not verified.</p>
      </Panel>

      <Panel title="Household & Accessibility Information">
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_1fr_2fr]">
          <dl className="space-y-2.5">
            <Field label="Homeowner" value={h.homeownerName} emphasis />
            <Field label="Exact Address" value={h.address} />
            <Field label="Barangay" value={h.barangay} />
            <Field label="Nearest Landmark" value={h.landmark} />
          </dl>
          <div>
            <div className="text-xs font-medium text-muted-foreground">Accessibility Information</div>
            {access.length ? <div className="mt-2 flex flex-wrap gap-1.5">{access.map((a) => <TagChip key={a.tag} tag={tagLabel(a.tag, a.count)} />)}</div>
              : <div className="mt-1 text-sm text-muted-foreground">None registered</div>}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-muted-foreground">Registered Contacts</div>
            <ul className="mt-1.5 divide-y divide-border text-sm">
              {h.registeredContacts.map((c) => (
                <li key={c.contactId} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                  <span className="break-words font-medium text-foreground">{c.name}</span>
                  <span className="text-muted-foreground">{c.relationshipToHousehold || "—"}</span>
                  {c.contactNumber ? <a href={`tel:${c.contactNumber.replace(/\s/g, "")}`} className="font-medium text-primary hover:underline">{c.contactNumber}</a> : <span className="text-muted-foreground">No number</span>}
                  {c.isPrimaryContact && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">Primary</span>}
                  <span className="text-xs text-muted-foreground">SMS: {c.smsEnabled ? "Yes" : "No"}</span>
                </li>
              ))}
              {h.registeredContacts.length === 0 && <li className="py-2 text-muted-foreground">No registered contacts.</li>}
            </ul>
          </div>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`Sensor Information — ${i.deviceId}`}>
          <dl className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
            {[
              ["Temperature", "DHT22", `${i.temperature.toFixed(1)}°C`, i.temperature > 55 ? "critical" : i.temperature > 40 ? "warning" : "normal"],
              ["Smoke", "MQ-2", i.smokeLevel.toUpperCase(), i.smokeLevel === "High" ? "critical" : i.smokeLevel === "Elevated" ? "warning" : "normal"],
              ["Combustible Gas", "MQ-2", i.gasLevel.toUpperCase(), i.gasLevel === "High" ? "critical" : i.gasLevel === "Elevated" ? "warning" : "normal"],
              ["Visible Flame", "IR Flame", i.flameDetected ? "DETECTED" : "NONE", i.flameDetected ? "critical" : "normal"],
            ].map(([l, sensor, v, t]) => (
              <div key={l} className="px-4 py-4">
                <dt className="text-xs font-medium text-muted-foreground">{l}</dt>
                <div className="text-[11px] text-muted-foreground/80">{sensor}</div>
                <dd className={cn("mt-1.5 text-base font-bold", t === "critical" ? "text-critical" : t === "warning" ? "text-warning-foreground" : "text-normal")}>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-border bg-muted/25 px-4 py-2.5 text-xs text-muted-foreground">
            Detected hazards show which sensors triggered; risk classification reflects the system's threshold-based condition assessment.
          </p>
        </Panel>
        <Panel title="Response Status">
          <div className="p-5">
            <ol className="flex items-center text-xs">
              {RESPONSE_STEPS.map((s, idx) => (
                <li key={s} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1">
                    <span className={cn("flex size-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                      idx < step ? "border-primary bg-primary text-primary-foreground" : idx === step ? "border-primary bg-card text-primary ring-2 ring-primary/20" : "border-border text-muted-foreground")}>{idx + 1}</span>
                    <span className={cn(idx <= step ? "font-semibold text-foreground" : "text-muted-foreground")}>{s}</span>
                    <span className="text-[11px] text-muted-foreground">{stamps[idx] ? fmtTime(stamps[idx]!) : "—"}</span>
                  </div>
                  {idx < RESPONSE_STEPS.length - 1 && <span className={cn("mx-1.5 mb-4 h-0.5 flex-1 rounded-full", idx < step ? "bg-primary" : "bg-border")} />}
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
              <span>Response time: {fmtDuration(i.responseTime)} · Outcome: <b className="font-semibold text-foreground">{i.outcome}</b></span>
              <Actions id={i.id} status={i.responseStatus} onConfirm={setConfirm} />
            </div>
          </div>
        </Panel>
      </div>
      <DemoNote />
      {responding && (
        <TrackingDialog open={trackingOpen} onOpenChange={setTrackingOpen} incidentId={i.id} responseStatus={i.responseStatus} address={`${h.address}, ${h.barangay}`} route={route} tone={toneOf(i.riskLevel)} />
      )}
      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "false" ? "Mark as False Alert?" : "Resolve Incident?"}</AlertDialogTitle>
            <AlertDialogDescription>{confirm === "false" ? "Confirm that this incident was determined to be a false alert." : "Confirm that this incident has been resolved."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
            <AlertDialogAction className="rounded-lg" onClick={() => markResolved(i.id, confirm === "false" ? "False Alert" : "Resolved")}>
              {confirm === "false" ? "Mark as False Alert" : "Mark as Resolved"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
