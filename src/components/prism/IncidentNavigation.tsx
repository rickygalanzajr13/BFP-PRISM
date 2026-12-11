// Driving route from the substation to the incident household, shown on the incident page.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { getIncidentRoute } from "@/lib/tracking/tracking.functions";
import type { RouteResult } from "@/lib/tracking/types";
import { Field, btnCls } from "./ui";

export function useIncidentRoute(incidentId: string) {
  const [state, setState] = useState<{ id: string; result: RouteResult } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    getIncidentRoute({ data: { incidentId } })
      .then((result) => current && setState({ id: incidentId, result }))
      .catch(() => current && setState({ id: incidentId, result: { ok: false, error: "The route could not be calculated." } }));
    return () => {
      current = false;
    };
  }, [incidentId, attempt]);
  const result = state?.id === incidentId ? state.result : null;
  const retry = useCallback(() => {
    setState(null);
    setAttempt((n) => n + 1);
  }, []);
  return { result, retry };
}

export const fmtDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`);
export const fmtMinutes = (s: number) => (s <= 0 ? "0 min" : s < 60 ? "Under 1 min" : `${Math.round(s / 60)} min`);

/** Distance and time above the map. */
export function RouteSummary({ result, retry, destination }: { result: RouteResult | null; retry: () => void; destination: ReactNode }) {
  return (
    <div className="border-b border-border px-5 py-3">
      {!result && <p className="text-sm text-muted-foreground" role="status">Calculating route…</p>}
      {result && !result.ok && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-critical" role="alert">
          {result.error}
          <button className={btnCls} onClick={retry}>Try again</button>
        </div>
      )}
      {result?.ok && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_2fr]">
          <Field label="Route distance" value={fmtDistance(result.route.distanceMeters)} emphasis />
          <Field label="Estimated travel time" value={fmtMinutes(result.route.durationSeconds)} emphasis />
          <div className="col-span-2 sm:col-span-1"><Field label="From substation to" value={destination} /></div>
        </dl>
      )}
    </div>
  );
}

/** Turn-by-turn list below the map. */
export function RouteDirections({ result }: { result: RouteResult | null }) {
  if (!result?.ok) return null;
  return (
    <details className="border-t border-border">
      <summary className="cursor-pointer px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted/40">
        Driving directions ({result.route.steps.length} steps)
      </summary>
      <ol className="max-h-72 divide-y divide-border overflow-y-auto border-t border-border">
        {result.route.steps.map((step, n) => (
          <li key={n} className="flex items-baseline gap-3 px-5 py-2 text-sm">
            <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{n + 1}</span>
            <span className="min-w-0 flex-1">{step.instruction}</span>
            {step.distanceMeters > 0 && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{fmtDistance(step.distanceMeters)}</span>}
          </li>
        ))}
      </ol>
      <p className="border-t border-border px-5 py-2 text-xs text-muted-foreground">
        Road network suggestion without live traffic, closures or fire truck access limits. Time is not an emergency response estimate.
      </p>
    </details>
  );
}
