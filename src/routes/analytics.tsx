import { createFileRoute } from "@tanstack/react-router";
import { useIncidents } from "@/lib/store";
import { getIncidentHazards } from "@/lib/hazards";
import { HAZARD_TYPES, type RiskLevel } from "@/lib/types";
import { meta } from "@/lib/meta";
import { fmtDuration, fmtShortDate } from "@/lib/format";
import { HazardIcon } from "@/components/prism/HazardBadges";
import { Panel, PageHeader, DemoNote } from "@/components/prism/ui";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export const Route = createFileRoute("/analytics")({
  head: () => meta("Response Analytics", "Historical incident counts, acknowledgment times and false-alert rates."),
  component: Analytics,
});

function Bars({
  data,
  colorOf,
  iconOf,
  formatValue,
}: {
  data: [string, number][];
  colorOf?: (k: string) => string;
  iconOf?: (k: string) => ReactNode;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d[1]));
  return (
    <div className="space-y-3 p-5">
      {data.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[155px_1fr_52px] items-center gap-3 text-sm">
          <span className="flex items-center gap-2 truncate font-medium text-muted-foreground">
            {iconOf?.(k)}
            <span className="truncate">{k}</span>
          </span>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full transition-all", colorOf?.(k) ?? "bg-primary")} style={{ width: `${(v / max) * 100}%` }} />
          </div>
          <span className="text-right font-semibold tabular-nums text-foreground">
            {formatValue ? formatValue(v) : v}
          </span>
        </div>
      ))}
    </div>
  );
}

function Analytics() {
  const all = useIncidents();
  const acked = all.filter((i) => i.responseTime != null);
  const avgAck = Math.round(acked.reduce((s, i) => s + i.responseTime!, 0) / Math.max(1, acked.length));
  const resolved = all.filter((i) => i.resolvedAt && i.receivedAt);
  const avgUpd = Math.round(resolved.reduce((s, i) => s + (new Date(i.resolvedAt!).getTime() - new Date(i.receivedAt!).getTime()) / 1000, 0) / Math.max(1, resolved.length));
  const count = (f: (i: (typeof all)[number]) => string) => Object.entries(all.reduce<Record<string, number>>((m, i) => ((m[f(i)] = (m[f(i)] ?? 0) + 1), m), {}));
  const hazardCounts: [string, number][] = HAZARD_TYPES.map((hazard) => [
    hazard,
    all.filter((i) => getIncidentHazards(i).includes(hazard)).length,
  ]);
  const riskLevels: RiskLevel[] = ["Critical", "Warning", "Normal"];
  const riskCounts: [string, number][] = riskLevels.map((level) => [
    level,
    all.filter((i) => i.riskLevel === level).length,
  ]);
  const byDay = Object.entries(acked.reduce<Record<string, number[]>>((m, i) => ((m[fmtShortDate(i.detectedAt)] ??= []).push(i.responseTime!), m), {}))
    .sort().slice(-7).map(([d, a]) => [d.slice(5), a.reduce((x, y) => x + y, 0) / a.length] as [string, number]);

  const stats = [["Total Incidents", String(all.length)], ["Active Incidents", String(all.filter((i) => i.responseStatus !== "Resolved").length)],
    ["Resolved Incidents", String(all.filter((i) => i.outcome === "Resolved").length)], ["False Alerts", String(all.filter((i) => i.outcome === "False Alert").length)],
    ["Avg. Response Time", fmtDuration(avgAck)], ["Avg. Received-to-Resolved", fmtDuration(avgUpd)]];

  return (
    <div className="space-y-5">
      <PageHeader title="Response Analytics" sub="All recorded incidents in the demo dataset" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_3px_0_rgb(15_23_42/0.04)]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{l}</div>
            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground">{v}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Detected Hazard Detections">
          <Bars
            data={hazardCounts}
            iconOf={(k) => <HazardIcon hazard={k as (typeof HAZARD_TYPES)[number]} />}
          />
          <p className="border-t border-border bg-muted/25 px-5 py-2.5 text-xs text-muted-foreground">
            Incidents with multiple detected hazards are counted in each corresponding hazard type.
          </p>
        </Panel>
        <Panel title="Incidents by Risk Classification">
          <Bars
            data={riskCounts}
            colorOf={(k) => (k === "Critical" ? "bg-critical" : k === "Warning" ? "bg-warning" : "bg-normal")}
          />
        </Panel>
        <Panel title="Avg. Acknowledgment Time — Last 7 Days With Incidents">
          <Bars data={byDay} formatValue={(v) => fmtDuration(Math.round(v))} />
        </Panel>
        <Panel title="Incident Outcome — Resolved vs False Alerts">
          <Bars data={count((i) => i.outcome)} colorOf={(k) => (k === "Resolved" ? "bg-normal" : k === "Pending" ? "bg-warning" : "bg-offline")} />
        </Panel>
      </div>
      <DemoNote />
    </div>
  );
}
