import { CloudFog, Flame, Thermometer, Wind } from "lucide-react";
import { HAZARD_META } from "@/lib/hazards";
import type { HazardType } from "@/lib/types";
import { cn } from "@/lib/utils";

const HAZARD_ICONS: Record<HazardType, typeof Flame> = {
  "Visible Flame": Flame,
  Smoke: CloudFog,
  "Combustible Gas": Wind,
  "High Temperature": Thermometer,
};

export function HazardIcon({ hazard, className }: { hazard: HazardType; className?: string }) {
  const Icon = HAZARD_ICONS[hazard];
  return <Icon className={cn("size-3.5 shrink-0 text-slate-600 dark:text-slate-300", className)} aria-hidden="true" />;
}

export function HazardBadge({
  hazard,
  compact = false,
  showSensor = false,
}: {
  hazard: HazardType;
  compact?: boolean;
  showSensor?: boolean;
}) {
  const meta = HAZARD_META[hazard];
  return (
    <span
      title={`${meta.label} (${meta.sensor})`}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-secondary/75 font-medium text-foreground",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
      )}
    >
      <HazardIcon hazard={hazard} className={compact ? "size-3" : "size-3.5"} />
      <span>{meta.label}</span>
      {showSensor && <span className="text-[11px] font-normal text-muted-foreground">({meta.sensor})</span>}
    </span>
  );
}

export function HazardList({
  hazards,
  compact = false,
  showSensor = false,
  className,
}: {
  hazards: readonly HazardType[];
  compact?: boolean;
  showSensor?: boolean;
  className?: string;
}) {
  if (hazards.length === 0) {
    return <span className="text-xs text-muted-foreground">None detected</span>;
  }
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {hazards.map((hazard) => (
        <HazardBadge key={hazard} hazard={hazard} compact={compact} showSensor={showSensor} />
      ))}
    </div>
  );
}
