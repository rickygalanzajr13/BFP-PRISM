import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AlertCircle, AlertTriangle, ChevronRight, ShieldAlert, WifiOff } from "lucide-react";
import { useIncidents, devices, getHousehold } from "@/lib/store";
import { meta } from "@/lib/meta";
import { fmtTime, fmtDate } from "@/lib/format";
import { IncidentMap } from "@/components/prism/IncidentMap";
import { IncidentPopup } from "@/components/prism/IncidentPopup";
import { PageHeader, Panel, Status, Table, toneOf, DemoNote } from "@/components/prism/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => meta("Dashboard", "Live overview of active fire, smoke and gas incidents detected by BFP-PRISM sensor nodes."),
  component: Dashboard,
});

function Dashboard() {
  const all = useIncidents();
  const active = all.filter((i) => i.responseStatus !== "Resolved");
  const [sel, setSel] = useState<string | null>(null);
  const nav = useNavigate();
  const stats = [
    {
      label: "Critical",
      value: active.filter((i) => i.riskLevel === "Critical").length,
      tone: "text-critical",
      icon: AlertTriangle,
      iconBox: "bg-red-50 text-critical dark:bg-red-950/50",
    },
    {
      label: "Warning",
      value: active.filter((i) => i.riskLevel === "Warning").length,
      tone: "text-warning-foreground",
      icon: AlertCircle,
      iconBox: "bg-amber-50 text-warning-foreground dark:bg-amber-950/50",
    },
    {
      label: "Active Incidents",
      value: active.length,
      tone: "text-foreground",
      icon: ShieldAlert,
      iconBox: "bg-blue-50 text-primary dark:bg-blue-950/50",
    },
    {
      label: "Offline Devices",
      value: devices.filter((d) => d.status === "Offline").length,
      tone: "text-muted-foreground",
      icon: WifiOff,
      iconBox: "bg-slate-100 text-muted-foreground dark:bg-slate-800/80",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        sub="Live overview of active fire, smoke and gas incidents detected by BFP-PRISM sensor nodes."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="flex items-start justify-between rounded-xl border border-border bg-card p-5 shadow-[0_1px_3px_0_rgb(15_23_42/0.04),0_1px_2px_-1px_rgb(15_23_42/0.04)]"
            >
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</div>
                <div className={cn("mt-2 text-3xl font-bold tracking-tight", s.tone)}>{s.value}</div>
              </div>
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", s.iconBox)}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Panel
          title="Live Incident Map"
          action={<span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{fmtDate(new Date("2026-09-29T10:45:00+08:00").toISOString())}</span>}
        >
          <IncidentMap className="h-[440px]" selected={sel} onSelect={setSel}
            markers={active.map((i) => ({ id: i.id, lat: i.latitude, lng: i.longitude, tone: toneOf(i.riskLevel), kind: "incident", label: i.id }))}
            renderPopup={(id) => <IncidentPopup i={active.find((i) => i.id === id)!} />} />
        </Panel>

        <Panel
          title="Active Incident Summary"
          action={
            <Link to="/incidents" className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline">
              View all <ChevronRight className="size-3.5" />
            </Link>
          }
          bodyClass="space-y-3 p-4"
        >
          {active.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No active incidents.</p>}
          {active.map((i) => {
            const h = getHousehold(i.householdId)!;
            return (
              <Link
                key={i.id}
                to="/incidents/$id"
                params={{ id: i.id }}
                className={cn(
                  "block rounded-lg border border-border border-l-4 bg-card p-3.5 shadow-2xs transition-colors hover:bg-muted/40",
                  i.riskLevel === "Critical" ? "border-l-critical" : "border-l-warning",
                )}
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-foreground">{i.id}</span>
                  <Status value={i.riskLevel} strong />
                </div>
                <div className="mt-1.5 text-sm font-medium text-foreground">{i.hazardType} — {h.address}, {h.barangay}</div>
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>Access: <b className="font-medium text-foreground">{h.roadAccessibility}</b></span>
                  <span>Construction: <b className="font-medium text-foreground">{h.houseConstruction}</b></span>
                  <span>Detected {fmtTime(i.detectedAt)}</span>
                  <span>Status: <b className="font-medium text-foreground">{i.responseStatus}</b></span>
                </div>
              </Link>
            );
          })}
        </Panel>
      </div>

      <Panel title="Active Incidents">
        <Table head={["Risk", "Incident ID", "Address", "Hazard", "Status", "Detected", "Action"].map((l) => ({ key: l, label: l }))}>
          {active.map((i) => (
            <tr key={i.id} className="cursor-pointer" onClick={() => nav({ to: "/incidents/$id", params: { id: i.id } })}>
              <td><Status value={i.riskLevel} strong /></td>
              <td className="font-semibold text-foreground">{i.id}</td>
              <td>{getHousehold(i.householdId)?.address}</td>
              <td>{i.hazardType}</td>
              <td>{i.responseStatus}</td>
              <td className="text-muted-foreground">{fmtTime(i.detectedAt)}</td>
              <td><Link to="/incidents/$id" params={{ id: i.id }} className="font-medium text-primary hover:underline" onClick={(e) => e.stopPropagation()}>View</Link></td>
            </tr>
          ))}
        </Table>
      </Panel>
      <DemoNote />
    </div>
  );
}
