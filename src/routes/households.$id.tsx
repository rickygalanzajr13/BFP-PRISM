import { createFileRoute, Link } from "@tanstack/react-router";
import { useHousehold, getDevice, useIncidents } from "@/lib/store";
import { getIncidentHazards } from "@/lib/hazards";
import { RegisteredContactsPanel } from "@/components/prism/HouseholdContacts";
import { HazardList } from "@/components/prism/HazardBadges";
import { fmtShortDate, fmtTime } from "@/lib/format";
import { Panel, Field, Status, DemoNote } from "@/components/prism/ui";

export const Route = createFileRoute("/households/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Household ${params.id} — BFP-PRISM` },
      { name: "description", content: `Registered profile and pre-arrival details for household ${params.id}.` },
      { property: "og:title", content: `Household ${params.id} — BFP-PRISM` },
      { property: "og:description", content: `Household profile ${params.id}.` },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { id } = Route.useParams();
  const h = useHousehold(id);
  const inc = useIncidents().filter((i) => i.householdId === id);
  if (!h) return <div className="py-16 text-center text-sm">Household not found. <Link to="/households" className="font-medium text-primary hover:underline">Back</Link></div>;
  const d = getDevice(h.deviceId)!;
  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-muted-foreground"><Link to="/households" className="font-medium text-primary hover:underline">Household Registry</Link> / {h.id}</div>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-foreground">{h.homeownerName} <span className="font-normal text-muted-foreground">· {h.id}</span></h1>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Household Information">
          <dl className="grid grid-cols-2 gap-4 p-5">
            <Field label="Homeowner" value={h.homeownerName} emphasis />
            <Field label="Assigned Device" value={h.deviceId} />
            <div className="col-span-2"><Field label="Exact Address" value={h.address} /></div>
            <Field label="Barangay" value={h.barangay} />
            <Field label="Nearest Landmark" value={h.landmark} />
            <Field label="Coordinates" value={`${h.latitude.toFixed(4)}, ${h.longitude.toFixed(4)}`} />
          </dl>
        </Panel>
        <Panel title="Pre-Arrival Details">
          <dl className="grid grid-cols-2 gap-4 p-5">
            <Field label="Road Accessibility" value={h.roadAccessibility} emphasis />
            <Field label="House Construction" value={h.houseConstruction} emphasis />
            <div className="col-span-2"><Field label="Additional Accessibility Notes" value={h.accessibilityNotes} /></div>
            <Field label="Assigned IoT Device" value={d.id} />
            <Field label="Device Status" value={<Status value={d.status} />} />
          </dl>
        </Panel>
      </div>
      <RegisteredContactsPanel household={h} />
      <Panel title="Incident Record" bodyClass="divide-y divide-border">
        {inc.length === 0 && <p className="p-5 text-sm text-muted-foreground">No incidents recorded.</p>}
        {inc.map((i) => (
          <Link key={i.id} to="/incidents/$id" params={{ id: i.id }} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm transition-colors hover:bg-muted/40">
            <span className="font-semibold text-primary">{i.id}</span>
            <HazardList hazards={getIncidentHazards(i)} compact />
            <Status value={i.riskLevel} />
            <span className="text-muted-foreground">{fmtShortDate(i.detectedAt)} {fmtTime(i.detectedAt)}</span><span className="font-medium">{i.responseStatus === "Resolved" ? i.outcome : i.responseStatus}</span>
          </Link>
        ))}
      </Panel>
      <DemoNote />
    </div>
  );
}
