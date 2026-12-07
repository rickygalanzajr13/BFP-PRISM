import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, ChevronRight, ShieldAlert, WifiOff } from "lucide-react";
import { useIncidents, devices, getHousehold } from "@/lib/store";
import { getIncidentHazards } from "@/lib/hazards";
import { meta } from "@/lib/meta";
import { fmtTime, fmtDate } from "@/lib/format";
import type { RiskLevel } from "@/lib/types";
import { IncidentMap } from "@/components/prism/IncidentMap";
import { IncidentPopup } from "@/components/prism/IncidentPopup";
import { HazardList } from "@/components/prism/HazardBadges";
import { PageHeader, Panel, Status, Table, toneOf, DemoNote } from "@/components/prism/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => meta("Dashboard", "Live overview of active incidents and detected hazards monitored by BFP-PRISM sensor nodes."),
  component: Dashboard,
});

const riskRank: Record<RiskLevel, number> = { Critical: 0, Warning: 1, Normal: 2 };

const cardBorderByRisk: Record<RiskLevel, string> = {
  Critical: "border-l-critical bg-red-50/30 dark:bg-red-950/15",
  Warning: "border-l-warning bg-amber-50/25 dark:bg-amber-950/10",
  Normal: "border-l-normal bg-card",
};

const rowTintByRisk: Record<RiskLevel, string> = {
  Critical: "bg-red-50/35 hover:bg-red-50/60 dark:bg-red-950/15 dark:hover:bg-red-950/25",
  Warning: "bg-amber-50/25 hover:bg-amber-50/50 dark:bg-amber-950/10 dark:hover:bg-amber-950/20",
  Normal: "",
};

function Dashboard() {
  const all = useIncidents();
  const active = useMemo(
    () =>
      all
        .filter((i) => i.responseStatus !== "Resolved")
        .sort(
          (a, b) =>
            riskRank[a.riskLevel] - riskRank[b.riskLevel] ||
            new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime(),
        ),
    [all],
  );
  const [sel, setSel] = useState<string | null>(null);
  const nav = useNavigate();

  const criticalActive = active.filter((i) => i.riskLevel === "Critical");
  const warningActive = active.filter((i) => i.riskLevel === "Warning");
  const unackCritical = criticalActive.filter((i) => i.alertStatus === "Not Acknowledged").length;
  const unackWarning = warningActive.filter((i) => i.alertStatus === "Not Acknowledged").length;
  const unackTotal = active.filter((i) => i.alertStatus === "Not Acknowledged").length;
  const respondingCount = active.filter((i) => i.responseStatus === "Responding").length;
  const offlineCount = devices.filter((d) => d.status === "Offline").length;
  const onlineCount = devices.length - offlineCount;

  const stats = [
    {
      label: "Critical Incidents",
      value: criticalActive.length,
      detail:
        criticalActive.length === 0
          ? "No active critical alerts"
          : unackCritical > 0
            ? `${unackCritical} awaiting acknowledgment`
            : "All critical alerts acknowledged",
      cardCls:
        "border-red-700/50 bg-gradient-to-br from-red-600 to-red-700 dark:border-red-800/70 dark:from-red-600 dark:to-red-800",
      valueCls: "text-3xl sm:text-4xl text-white",
      icon: AlertTriangle,
    },
    {
      label: "Warning Incidents",
      value: warningActive.length,
      detail:
        warningActive.length === 0
          ? "No active warning alerts"
          : unackWarning > 0
            ? `${unackWarning} awaiting acknowledgment`
            : "Elevated conditions monitored",
      cardCls:
        "border-amber-700/50 bg-gradient-to-br from-amber-600 to-amber-700 dark:border-amber-800/70 dark:from-amber-600 dark:to-amber-800",
      valueCls: "text-3xl sm:text-4xl text-white",
      icon: AlertCircle,
    },
    {
      label: "Active Incidents",
      value: active.length,
      detail: `${unackTotal} unacknowledged · ${respondingCount} responding`,
      cardCls:
        "border-blue-700/50 bg-gradient-to-br from-blue-600 to-blue-700 dark:border-blue-800/70 dark:from-blue-600 dark:to-blue-800",
      valueCls: "text-3xl sm:text-4xl text-white",
      icon: ShieldAlert,
    },
    {
      label: "Offline Devices",
      value: offlineCount,
      detail: `${onlineCount} online of ${devices.length} registered nodes`,
      cardCls:
        "border-slate-700/50 bg-gradient-to-br from-slate-600 to-slate-700 dark:border-slate-800/70 dark:from-slate-600 dark:to-slate-800",
      valueCls: "text-3xl sm:text-4xl text-white",
      icon: WifiOff,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        sub="Prioritized situational overview of active incidents, risk levels, and sensor-detected hazards."
      />

      <section aria-label="Incident and device summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className={cn(
                "flex flex-col justify-between rounded-xl border p-5 text-white shadow-[0_2px_8px_-2px_rgb(15_23_42/0.16),0_1px_3px_0_rgb(15_23_42/0.08)]",
                s.cardCls,
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/90">{s.label}</div>
                  <div className={cn("mt-2 font-bold tracking-tight tabular-nums", s.valueCls)}>{s.value}</div>
                </div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20">
                  <Icon className="size-5 text-white" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 text-xs font-medium text-white/85">{s.detail}</div>
            </div>
          );
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
        <Panel
          title="Live Incident Map"
          className="flex flex-col"
          bodyClass="flex flex-1 flex-col"
          action={
            <div className="flex flex-wrap items-center gap-2">
              {criticalActive.length > 0 && <Status value={`${criticalActive.length} Critical`} tone="critical" strong />}
              {warningActive.length > 0 && <Status value={`${warningActive.length} Warning`} tone="warning" strong />}
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                {fmtDate(new Date("2026-09-29T10:45:00+08:00").toISOString())}
              </span>
            </div>
          }
        >
          <IncidentMap
            className="h-[460px] w-full xl:h-auto xl:min-h-[460px] xl:flex-1"
            selected={sel}
            onSelect={setSel}
            markers={active.map((i) => ({
              id: i.id,
              lat: i.latitude,
              lng: i.longitude,
              tone: toneOf(i.riskLevel),
              kind: "incident",
              label: `${i.id} (${i.riskLevel})`,
            }))}
            renderPopup={(id) => <IncidentPopup i={active.find((i) => i.id === id)!} />}
          />
        </Panel>

        <Panel
          title="Priority Incident Feed"
          action={
            <Link to="/incidents" className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline">
              View all <ChevronRight className="size-3.5" />
            </Link>
          }
          bodyClass="space-y-3 p-4 xl:max-h-[680px] xl:overflow-y-auto"
        >
          {active.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No active incidents.</p>}
          {active.map((i) => {
            const h = getHousehold(i.householdId)!;
            const hazards = getIncidentHazards(i);
            return (
              <Link
                key={i.id}
                to="/incidents/$id"
                params={{ id: i.id }}
                className={cn(
                  "block rounded-lg border border-border border-l-4 p-3.5 shadow-2xs transition-colors hover:bg-muted/40",
                  cardBorderByRisk[i.riskLevel],
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{i.id}</span>
                    <Status value={i.riskLevel} strong />
                  </div>
                  <Status value={i.alertStatus} />
                </div>
                <div className="mt-1.5 text-sm font-medium text-foreground">
                  {h.address}, {h.barangay}
                  <span className="font-normal text-muted-foreground"> · {h.homeownerName}</span>
                </div>
                <div className="mt-2">
                  <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Detected Hazards</div>
                  <HazardList hazards={hazards} compact />
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border/70 pt-2 text-xs text-muted-foreground">
                  <span>
                    Access: <b className="font-medium text-foreground">{h.roadAccessibility}</b>
                  </span>
                  <span>
                    Construction: <b className="font-medium text-foreground">{h.houseConstruction}</b>
                  </span>
                  <span>Detected {fmtTime(i.detectedAt)}</span>
                  <span>
                    Response: <b className="font-medium text-foreground">{i.responseStatus}</b>
                  </span>
                </div>
              </Link>
            );
          })}
        </Panel>
      </div>

      <Panel
        title="Active Incidents"
        action={
          <span className="text-xs text-muted-foreground">Sorted by risk severity and detection time</span>
        }
      >
        <Table
          head={["Risk Level", "Incident ID", "Address", "Detected Hazards", "Alert Status", "Response", "Detected", "Action"].map((l) => ({
            key: l,
            label: l,
          }))}
        >
          {active.map((i) => {
            const h = getHousehold(i.householdId);
            const hazards = getIncidentHazards(i);
            return (
              <tr
                key={i.id}
                className={cn("cursor-pointer", rowTintByRisk[i.riskLevel])}
                onClick={() => nav({ to: "/incidents/$id", params: { id: i.id } })}
              >
                <td>
                  <Status value={i.riskLevel} strong />
                </td>
                <td className="whitespace-nowrap font-semibold text-foreground">{i.id}</td>
                <td>
                  <div className="font-medium text-foreground">{h?.address}</div>
                  <div className="text-xs text-muted-foreground">{h?.homeownerName}</div>
                </td>
                <td>
                  <HazardList hazards={hazards} compact />
                </td>
                <td>
                  <Status value={i.alertStatus} />
                </td>
                <td className="font-medium text-foreground">{i.responseStatus}</td>
                <td className="whitespace-nowrap text-muted-foreground">{fmtTime(i.detectedAt)}</td>
                <td>
                  <Link
                    to="/incidents/$id"
                    params={{ id: i.id }}
                    className="font-medium text-primary hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View
                  </Link>
                </td>
              </tr>
            );
          })}
          {active.length === 0 && (
            <tr>
              <td colSpan={8} className="py-8 text-center text-muted-foreground">
                No active incidents.
              </td>
            </tr>
          )}
        </Table>
      </Panel>
      <DemoNote />
    </div>
  );
}
