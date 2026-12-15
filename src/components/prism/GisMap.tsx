// Real GIS map (Leaflet + OpenStreetMap). Browser-only: loaded lazily via IncidentMap.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef, type ReactNode } from "react";
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, Polyline, useMap } from "react-leaflet";
import type { GeoJsonObject } from "geojson";
import type { Tone } from "./ui";
import type { MapMarker } from "./IncidentMap";
// Barangay Commonwealth boundary — OpenStreetMap relation 1762721 (© OSM contributors, ODbL).
// For visualization only; not official cadastral/survey data.
import brgyBoundary from "@/data/barangay-commonwealth-boundary.json";
import { isInScope } from "@/lib/geo-scope";
import { fireTruckSvg } from "./fire-truck-icon";

const QC_GEOJSON = brgyBoundary as unknown as GeoJsonObject;
export const QC_BOUNDS = L.geoJSON(QC_GEOJSON).getBounds();
const QC_MAX_BOUNDS = QC_BOUNDS.pad(0.25);
export const SERVICE_CENTER: [number, number] = [QC_BOUNDS.getCenter().lat, QC_BOUNDS.getCenter().lng];
export const SERVICE_ZOOM = 15;

const fill: Record<Tone, string> = { critical: "bg-critical", warning: "bg-warning", normal: "bg-normal", offline: "bg-offline" };
const stroke: Record<Tone, string> = { critical: "text-critical", warning: "text-warning", normal: "text-hydrant", offline: "text-offline" };

// Lucide "droplet" glyph, inlined so Leaflet divIcons can use it as raw HTML.
const DROPLET_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>`;
const ALERT_GLYPH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7v6"/><path d="M12 17h.01"/></svg>`;
const CHECK_GLYPH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

const STATION_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/></svg>`;

function icon(m: MapMarker, selected: boolean) {
  if (m.kind === "station") {
    return L.divIcon({ className: "", html: `<span class="flex size-8 items-center justify-center rounded-lg border-2 border-white bg-[#0f2a52] text-white shadow-md">${STATION_SVG}</span>`, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -16] });
  }
  if (m.kind === "vehicle") {
    return L.divIcon({ className: "", html: `<span class="relative flex size-10 items-center justify-center rounded-full border-2 border-white bg-[#0f2a52] text-white shadow-lg ring-4 ring-primary/35">${fireTruckSvg(28)}<span class="absolute -bottom-4 whitespace-nowrap rounded bg-slate-900 px-1 text-[9px] font-bold leading-4 text-white">SIMULATED GPS</span></span>`, iconSize: [40, 40], iconAnchor: [20, 20], popupAnchor: [0, -20] });
  }
  if (m.kind === "hydrant") {
    const cls = `block size-[18px] drop-shadow-[0_1px_1px_rgba(255,255,255,0.55)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] ${stroke[m.tone]} ${selected ? "rounded-full ring-2 ring-foreground" : ""}`;
    return L.divIcon({ className: "", html: `<span class="${cls}">${DROPLET_SVG}</span>`, iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -9] });
  }
  if (m.kind === "incident") {
    if (m.tone === "critical") {
      const cls = `flex size-7 items-center justify-center rounded-full border-2 border-card bg-critical text-critical-foreground shadow-sm ${selected ? "ring-2 ring-foreground" : "ring-4 ring-critical/30"}`;
      return L.divIcon({ className: "", html: `<span class="${cls}">${ALERT_GLYPH_SVG}</span>`, iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14] });
    }
    if (m.tone === "warning") {
      const cls = `flex size-6 items-center justify-center rounded-full border-2 border-card bg-warning text-slate-950 shadow-sm ${selected ? "ring-2 ring-foreground" : "ring-3 ring-warning/35"}`;
      return L.divIcon({ className: "", html: `<span class="${cls}">${ALERT_GLYPH_SVG}</span>`, iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -12] });
    }
    const cls = `flex size-5 items-center justify-center rounded-full border-2 border-card ${fill[m.tone]} text-white shadow-sm ${selected ? "ring-2 ring-foreground" : "ring-2 ring-foreground/40"}`;
    return L.divIcon({ className: "", html: `<span class="${cls}">${CHECK_GLYPH_SVG}</span>`, iconSize: [20, 20], iconAnchor: [10, 10], popupAnchor: [0, -10] });
  }
  const cls = `block size-3 rounded-[2px] border-2 border-card ${fill[m.tone]} ${selected ? "ring-2 ring-foreground" : ""}`;
  return L.divIcon({ className: "", html: `<span class="${cls}"></span>`, iconSize: [12, 12], iconAnchor: [6, 6], popupAnchor: [0, -6] });
}

function markerZIndex(m: MapMarker) {
  if (m.kind === "vehicle") return 1600;
  if (m.kind === "station") return 700;
  if (m.kind !== "incident") return 0;
  if (m.tone === "critical") return 1200;
  if (m.tone === "warning") return 1000;
  return 800;
}

function PrismMarker({ m, selected, onSelect, children }: { m: MapMarker; selected: boolean; onSelect: (id: string | null) => void; children: ReactNode }) {
  const ref = useRef<L.Marker>(null);
  useEffect(() => { if (!selected) return; const t = setTimeout(() => ref.current?.openPopup(), 300); return () => clearTimeout(t); }, [selected]);
  return (
    <Marker ref={ref} position={[m.lat, m.lng]} icon={icon(m, selected)} title={m.label} alt={m.label}
      zIndexOffset={markerZIndex(m)}
      eventHandlers={{ click: () => onSelect(m.id), popupclose: () => { if (selected) onSelect(null); } }}>
      <Popup minWidth={250} maxWidth={300} autoPanPaddingTopLeft={[16, 96]} autoPanPaddingBottomRight={[16, 16]}><div className="text-sm text-foreground">{children}</div></Popup>
    </Marker>
  );
}

export const HouseholdMarker = PrismMarker;
export const IncidentMarker = PrismMarker;

function MapSizeSync({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const map = useMap();
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    map.invalidateSize();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map, containerRef]);
  return null;
}

// --- Route camera (incident page and response tracking only) ---
// Maps without a route keep the barangay view, limits and controls defined below.
const ROUTE_MIN_ZOOM = 13; // one step wider than the general map, so a route fits on a phone

/** Frame the route and its end markers, leaving room for the controls and legend. */
function frameRoute(map: L.Map, container: HTMLElement, points: [number, number][], animate: boolean) {
  const overlayHeight = (name: string) => container.querySelector<HTMLElement>(`[data-map-overlay="${name}"]`)?.offsetHeight ?? 0;
  const area = L.latLngBounds(points);
  map.invalidateSize();
  map.setMinZoom(ROUTE_MIN_ZOOM);
  // Same barangay limit as the general map, widened only where the route itself reaches further.
  map.setMaxBounds(L.latLngBounds(QC_MAX_BOUNDS.getSouthWest(), QC_MAX_BOUNDS.getNorthEast()).extend(area.pad(0.5)));
  map.fitBounds(area, {
    paddingTopLeft: [36, overlayHeight("controls") + 24],
    paddingBottomRight: [36, overlayHeight("legend") + 48],
    maxZoom: 17,
    animate,
  });
}

/** Refit only when `frameKey` changes. Position updates alone never move the camera. */
function RouteCamera({ frameKey, frame }: { frameKey: string; frame: (animate: boolean) => void }) {
  const latest = useRef(frame);
  useEffect(() => {
    latest.current = frame;
  });
  useEffect(() => {
    // Wait for the container to reach its final size (the tracking dialog animates open).
    const t = setTimeout(() => latest.current(false), 250);
    return () => clearTimeout(t);
  }, [frameKey]);
  return null;
}

export default function GisMap({ markers, selected, onSelect, renderPopup, className, route, frameKey, showLegend = true }: {
  markers: MapMarker[]; selected: string | null; onSelect: (id: string | null) => void;
  renderPopup: (id: string) => ReactNode; className?: string; route?: [number, number][] | undefined; frameKey?: string | null | undefined; showLegend?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const incidents = markers.filter((m) => m.kind === "incident");

  // What a route view must show: the route, destination and vehicle (or the substation before departure).
  const framed = (): [number, number][] => {
    const moving = markers.some((m) => m.kind === "vehicle");
    const ends = markers.filter((m) => m.kind === "incident" || m.kind === "vehicle" || (m.kind === "station" && !moving));
    return [...(route ?? []), ...ends.map((m) => [m.lat, m.lng] as [number, number])];
  };
  const frame = (animate: boolean) => {
    if (route && mapRef.current && containerRef.current) frameRoute(mapRef.current, containerRef.current, framed(), animate);
  };
  const reset = () => (route ? frame(true) : mapRef.current?.fitBounds(QC_BOUNDS, { padding: [24, 24] }));
  const fit = (list: MapMarker[]) => {
    const map = mapRef.current; if (!map) return;
    if (list.length === 0) { reset(); return; }
    if (list.length === 1) { map.setView([list[0]!.lat, list[0]!.lng], 17); return; }
    map.fitBounds(L.latLngBounds(list.map((m) => [m.lat, m.lng] as [number, number])), { padding: [40, 40], maxZoom: 17 });
  };

  // Center + zoom on the selected marker.
  useEffect(() => {
    const m = markers.find((x) => x.id === selected);
    if (m && mapRef.current) mapRef.current.setView([m.lat, m.lng], Math.max(mapRef.current.getZoom(), 17));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  // The substation and a responding vehicle are always drawn, even if a road leaves the barangay.
  const inQC = markers.filter((m) => m.kind === "station" || m.kind === "vehicle" || isInScope(m.lat, m.lng));
  const btn = "block h-8 w-full px-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50";
  // The legend steps aside while a popup is open, so it never covers the popup's buttons.
  return (
    <div ref={containerRef} className={"relative isolate flex flex-col [&:has(.leaflet-popup)>[data-map-overlay=legend]]:hidden " + (className ?? "")}>
      <MapContainer ref={mapRef} bounds={QC_BOUNDS} boundsOptions={{ padding: [24, 24] }} maxBounds={QC_MAX_BOUNDS} maxBoundsViscosity={1}
        minZoom={14} maxZoom={19} className="min-h-0 w-full flex-1 bg-map" scrollWheelZoom>
        <MapSizeSync containerRef={containerRef} />
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        <GeoJSON data={QC_GEOJSON} interactive={false}
          style={{ color: "#475569", weight: 2, opacity: 0.8, fillColor: "#64748b", fillOpacity: 0.04, dashArray: "6 4" }} />
        {route && route.length > 1 && (
          <>
            <Polyline positions={route} pathOptions={{ color: "#ffffff", weight: 9, opacity: 0.9 }} interactive={false} />
            <Polyline positions={route} pathOptions={{ color: "#2563eb", weight: 5 }} interactive={false} />
            {frameKey !== null && <RouteCamera frameKey={frameKey ?? String(route[route.length - 1])} frame={frame} />}
          </>
        )}
        {inQC.map((m) => (
          <PrismMarker key={m.id} m={m} selected={selected === m.id} onSelect={onSelect}>{renderPopup(m.id)}</PrismMarker>
        ))}
      </MapContainer>
      <div data-map-overlay="controls" className="absolute right-3 top-3 z-[1000] w-40 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card/95 shadow-sm backdrop-blur-xs">
        <button className={btn} onClick={reset}>Reset view</button>
        {route ? (
          <button className={btn} onClick={() => frame(true)}>Fit route</button>
        ) : (
          <button className={btn} onClick={() => fit(incidents)} disabled={incidents.length === 0}>Fit active incidents</button>
        )}
      </div>
      {showLegend && <MapLegend />}
    </div>
  );
}

export function MapLegend() {
  return (
    <div data-map-overlay="legend" className="absolute bottom-6 left-3 right-3 z-[1000] flex max-w-fit flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-card/95 px-3 py-1.5 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-xs">
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-critical" />Critical</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-warning" />Warning</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-normal" />Normal</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-offline" />Offline</span>
      <span className="flex items-center gap-1.5 border-l border-border pl-3">
        <span className="flex size-4 items-center justify-center rounded-full bg-critical text-[9px] font-bold text-critical-foreground ring-2 ring-critical/30">!</span>
        Critical incident
      </span>
      <span className="flex items-center gap-1.5">
        <span className="flex size-3.5 items-center justify-center rounded-full bg-warning text-[9px] font-bold text-slate-950 ring-2 ring-warning/35">!</span>
        Warning incident
      </span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-muted-foreground" />Household</span>
      <span className="flex items-center gap-1.5"><span className="inline-flex size-4 text-hydrant" dangerouslySetInnerHTML={{ __html: DROPLET_SVG }} />Fire hydrant (blue = operational, red = non-operational)</span>
    </div>
  );
}
