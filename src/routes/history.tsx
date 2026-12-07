import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useIncidents, getHousehold } from "@/lib/store";
import { getIncidentHazards, hasDetectedHazard } from "@/lib/hazards";
import { HAZARD_TYPES } from "@/lib/types";
import { meta } from "@/lib/meta";
import { fmtShortDate, fmtTime, fmtDuration } from "@/lib/format";
import { HazardList } from "@/components/prism/HazardBadges";
import { Panel, Status, Table, PageHeader, Select, inputCls, DemoNote, usePagination, Pagination } from "@/components/prism/ui";

export const Route = createFileRoute("/history")({
  head: () => meta("Incident History", "Searchable record of past incidents, response times and outcomes."),
  component: History,
});

function History() {
  const rows0 = useIncidents().filter((i) => i.responseStatus === "Resolved");
  const nav = useNavigate();
  const [q, setQ] = useState(""); const [date, setDate] = useState(""); const [hazard, setHazard] = useState("");
  const [risk, setRisk] = useState(""); const [outcome, setOutcome] = useState(""); const [status, setStatus] = useState("");
  const s = q.toLowerCase();
  const rows = rows0.filter((i) => { const h = getHousehold(i.householdId)!;
    return (!s || [i.id, h.address, h.homeownerName].some((v) => v.toLowerCase().includes(s)))
      && (!date || fmtShortDate(i.detectedAt) === date) && hasDetectedHazard(i, hazard)
      && (!risk || i.riskLevel === risk) && (!outcome || i.outcome === outcome) && (!status || i.responseStatus === status); });
  const pg = usePagination(rows, JSON.stringify([q, date, hazard, risk, outcome, status]));

  return (
    <div>
      <PageHeader title="Incident History" sub={`${rows.length} of ${rows0.length} records`} />
      <Panel>
        <div className="flex flex-wrap gap-2.5 border-b border-border p-4">
          <input className={inputCls + " w-full md:w-80"} placeholder="Search incident ID, address, homeowner" value={q} onChange={(e) => setQ(e.target.value)} />
          <input type="date" aria-label="Date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          <Select label="Hazard" value={hazard} onChange={setHazard} options={[...HAZARD_TYPES]} />
          <Select label="Risk" value={risk} onChange={setRisk} options={["Critical", "Warning", "Normal"]} />
          <Select label="Response Status" value={status} onChange={setStatus} options={["Resolved"]} />
          <Select label="Outcome" value={outcome} onChange={setOutcome} options={["Resolved", "False Alert"]} />
        </div>
        <Table head={["Date/Time", "Incident ID", "Address", "Detected Hazards", "Risk Level", "Alert Status", "Response Status", "Response Time", "Incident Outcome"].map((l) => ({ key: l, label: l }))}>
          {pg.pageRows.map((i) => (
            <tr key={i.id} className="cursor-pointer" onClick={() => nav({ to: "/incidents/$id", params: { id: i.id } })}>
              <td className="whitespace-nowrap text-muted-foreground">{fmtShortDate(i.detectedAt)} {fmtTime(i.detectedAt)}</td>
              <td className="whitespace-nowrap font-semibold text-primary hover:underline">{i.id}</td><td>{getHousehold(i.householdId)?.address}</td>
              <td><HazardList hazards={getIncidentHazards(i)} compact /></td>
              <td><Status value={i.riskLevel} /></td><td>{i.alertStatus}</td><td>{i.responseStatus}</td>
              <td className="tabular-nums">{fmtDuration(i.responseTime)}</td><td><Status value={i.outcome} /></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={9} className="py-8 text-center text-muted-foreground">No records match the filters.</td></tr>}
        </Table>
        <Pagination {...pg} />
      </Panel>
      <DemoNote />
    </div>
  );
}
