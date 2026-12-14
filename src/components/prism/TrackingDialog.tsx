// Ride-hailing style view of the SIMULATED response vehicle for one incident.
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { demoResponseUnits } from "@/lib/mock-data";
import { pointAlong } from "@/lib/tracking/geo";
import { STATION } from "@/lib/tracking/station";
import { controlTracking, endTracking, getTrackingStatus, startTracking } from "@/lib/tracking/tracking.functions";
import { PLAYBACK_SPEEDS, type DrivingRoute, type TrackingStatus } from "@/lib/tracking/types";
import { FireTruckIcon } from "./fire-truck-icon";
import { IncidentMap } from "./IncidentMap";
import { fmtDistance, fmtMinutes } from "./IncidentNavigation";
import { Field, Status, btnCls, btnPrimaryCls, inputCls, type Tone } from "./ui";

const POLL_MS = 1000;

/** Poll the server once a second while the dialog is open. */
function useTrackingStatus(incidentId: string, open: boolean) {
  const [status, setStatus] = useState<TrackingStatus | null>(null);
  const [offline, setOffline] = useState(false);
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const next = await getTrackingStatus({ data: { incidentId } });
      if (request !== latest.current) return; // a newer request has already been sent
      setStatus(next);
      setOffline(false);
    } catch {
      if (request === latest.current) setOffline(true);
    }
  }, [incidentId]);
  useEffect(() => {
    setStatus(null);
    if (!open) return;
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [open, refresh]);
  return { status, offline, refresh };
}

/** Glide between polled positions along the road, never cutting across corners. */
function useGlide(target: number) {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    // Jump on reset or when first opening an in-progress session.
    if (target < from || from === 0) {
      current.current = target;
      setValue(target);
      return;
    }
    const started = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const f = Math.min(1, (now - started) / POLL_MS);
      current.current = from + (target - from) * f;
      setValue(current.current);
      if (f < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

const STATE: Record<string, { label: string; tone: Tone }> = {
  idle: { label: "Not started", tone: "offline" },
  running: { label: "Moving", tone: "normal" },
  paused: { label: "Paused", tone: "warning" },
  arrived: { label: "Arrived", tone: "normal" },
};

export function TrackingDialog({ open, onOpenChange, incidentId, responseStatus, address, route, tone }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  incidentId: string;
  responseStatus: string;
  address: string;
  route: DrivingRoute | null;
  tone: Tone; // incident risk, for the destination marker
}) {
  const { status, offline, refresh } = useTrackingStatus(incidentId, open);
  const session = status?.session ?? null;
  const [chosenUnit, setChosenUnit] = useState("");
  const [speed, setSpeed] = useState<number>(10);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const travelled = useGlide(session?.travelledMeters ?? 0);

  const busyIds = status?.busyVehicleIds ?? [];
  const vehicleId = session?.vehicleId ?? (demoResponseUnits.some((u) => u.id === chosenUnit && !busyIds.includes(u.id)) ? chosenUnit : demoResponseUnits.find((u) => !busyIds.includes(u.id))?.id ?? "");
  const team = demoResponseUnits.find((u) => u.id === vehicleId)?.team ?? "—";
  const state = STATE[session?.state ?? "idle"]!;
  const along = route ? pointAlong(route.points, session ? travelled : 0) : null;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      const result = (await action()) as { error?: string } | undefined;
      if (result?.error) setError(result.error);
      await refresh();
    } catch {
      setError("The tracking service could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[100dvh] max-w-none flex-col gap-0 overflow-hidden p-0 sm:h-[90vh] sm:w-[95vw] sm:max-w-6xl sm:rounded-xl">
        <div className="border-b border-border bg-card py-3 pl-5 pr-12">
          <DialogTitle className="text-base font-semibold">Response team tracking — {incidentId}</DialogTitle>
          <DialogDescription className="text-xs">
            <b className="font-semibold text-foreground">SIMULATED GPS.</b> This is a demonstration, not the actual location of any vehicle.
          </DialogDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {route && along ? (
            <IncidentMap
              className="h-[55%] min-h-[300px] w-full shrink-0 lg:h-full lg:flex-1 lg:shrink"
              route={along.ahead.length > 1 ? along.ahead : route.points}
              // Frame once when the status arrives, then again only on start or reset.
              frameKey={status ? (session ? "tracking" : "planned") : null}
              showLegend={false}
              selected={null}
              onSelect={() => {}}
              markers={[
                { id: "station", lat: STATION.latitude, lng: STATION.longitude, tone: "normal", kind: "station", label: STATION.name },
                { id: "destination", lat: route.points[route.points.length - 1]![0], lng: route.points[route.points.length - 1]![1], tone, kind: "incident", label: `Destination: ${address}` },
                ...(session ? [{ id: "vehicle", lat: along.position[0], lng: along.position[1], tone: "normal" as const, kind: "vehicle" as const, label: `${vehicleId} (simulated GPS)` }] : []),
              ]}
              renderPopup={(id) => <b>{id === "station" ? STATION.name : id === "vehicle" ? `${vehicleId} — SIMULATED GPS` : address}</b>}
            />
          ) : (
            <div className="flex min-h-[200px] flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
              A route is not available, so tracking cannot start.
            </div>
          )}

          <aside className="w-full shrink-0 space-y-4 border-t border-border bg-card p-5 lg:w-[340px] lg:overflow-y-auto lg:border-l lg:border-t-0">
            <div className="flex items-start justify-between gap-3" aria-live="polite">
              <div>
                <div className="text-xs font-medium text-muted-foreground">Estimated arrival</div>
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {session ? (session.state === "arrived" ? "Arrived" : fmtMinutes(session.remainingSeconds)) : route ? fmtMinutes(route.durationSeconds) : "—"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {session ? `${fmtDistance(session.remainingMeters)} remaining` : route ? `${fmtDistance(route.distanceMeters)} to travel` : ""}
                  {session && session.playback > 1 ? ` · demo at ${session.playback}×` : ""}
                </div>
              </div>
              <Status value={state.label} tone={state.tone} />
            </div>
            {session && (
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Simulated route progress"
                aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((session.travelledMeters / session.totalMeters) * 100)}>
                <div className="h-full bg-primary transition-[width] duration-1000 ease-linear" style={{ width: `${(session.travelledMeters / session.totalMeters) * 100}%` }} />
              </div>
            )}

            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0f2a52] text-white"><FireTruckIcon className="w-7" /></span>
              <div className="min-w-0 flex-1">
                {session ? (
                  <div className="text-sm font-semibold text-foreground">{vehicleId}</div>
                ) : (
                  <select aria-label="Vehicle ID" className={`${inputCls} h-8 w-full`} value={vehicleId} onChange={(e) => setChosenUnit(e.target.value)}>
                    {vehicleId === "" && <option value="">No unit free</option>}
                    {demoResponseUnits.map((u) => (
                      <option key={u.id} value={u.id} disabled={busyIds.includes(u.id)}>{u.id}{busyIds.includes(u.id) ? " (tracking another incident)" : ""}</option>
                    ))}
                  </select>
                )}
                <div className="mt-1 text-xs text-muted-foreground">{team}</div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <Field label="Response status" value={responseStatus} emphasis />
              <Field label="Last location update" value={session ? new Date(session.location.timestamp).toLocaleTimeString("en-PH", { timeZone: "Asia/Manila" }) : "—"} />
              <div className="col-span-2"><Field label="Destination household" value={address} /></div>
              <div className="col-span-2">
                <Field label="Simulated coordinates" value={session ? <span className="tabular-nums">{session.location.latitude.toFixed(6)}, {session.location.longitude.toFixed(6)}</span> : "No position yet"} />
              </div>
            </dl>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="text-xs font-medium text-muted-foreground">Demonstration controls (they do not control a vehicle)</div>
              <div className="flex flex-wrap gap-2">
                {!session && (
                  <button className={btnPrimaryCls} disabled={busy || !route || !vehicleId || !status} onClick={() => run(() => startTracking({ data: { incidentId, vehicleId, playback: speed } }))}>
                    <Play className="size-4" aria-hidden="true" />Start simulation
                  </button>
                )}
                {session?.state === "running" && (
                  <button className={btnPrimaryCls} disabled={busy} onClick={() => run(() => controlTracking({ data: { incidentId, action: "pause" } }))}>
                    <Pause className="size-4" aria-hidden="true" />Pause simulation
                  </button>
                )}
                {session?.state === "paused" && (
                  <button className={btnPrimaryCls} disabled={busy} onClick={() => run(() => controlTracking({ data: { incidentId, action: "resume" } }))}>
                    <Play className="size-4" aria-hidden="true" />Resume simulation
                  </button>
                )}
                {session && (
                  <button className={btnCls} disabled={busy} onClick={() => run(() => endTracking({ data: { incidentId } }))}>
                    <RotateCcw className="size-4" aria-hidden="true" />Reset simulation
                  </button>
                )}
                <select aria-label="Playback speed" className={inputCls} value={session?.playback ?? speed}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    setSpeed(value);
                    if (session) void run(() => controlTracking({ data: { incidentId, action: "playback", playback: value } }));
                  }}>
                  {PLAYBACK_SPEEDS.map((s) => <option key={s} value={s}>{s}× speed</option>)}
                </select>
              </div>
              {session?.state === "arrived" && <p className="text-xs text-muted-foreground">The simulated vehicle reached the household. The incident status is unchanged.</p>}
              {error && <p className="text-xs text-critical" role="alert">{error}</p>}
              {offline && <p className="text-xs text-critical" role="alert">Connection lost. Showing the last known position.</p>}
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
