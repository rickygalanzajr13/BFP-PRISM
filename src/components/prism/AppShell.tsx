// src/components/prism/AppShell.tsx  (full file)
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  Droplets,
  ChartNoAxesColumnIncreasing,
  History,
  House,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RadioTower,
  Siren,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useIncidents } from "@/lib/store";
import bfpLogo from "@/assets/bfp-logo.png";
import { PrismAssistant } from "./assistant/PrismAssistant";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/incidents", label: "Active Incidents", icon: Siren },
  { to: "/map", label: "Map", icon: Map },
  { to: "/history", label: "Incident History", icon: History },
  { to: "/devices", label: "Devices", icon: RadioTower },
  { to: "/analytics", label: "Response Analytics", icon: ChartNoAxesColumnIncreasing },
  { to: "/households", label: "Household Registry", icon: House },
  { to: "/hydrants", label: "Fire Hydrants", icon: Droplets },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const unack = useIncidents().filter((i) => i.responseStatus !== "Resolved" && i.alertStatus === "Not Acknowledged").length;
  const current = [...NAV].reverse().find((n) => (n.to === "/" ? path === "/" : path.startsWith(n.to)));
  const title = path.startsWith("/incidents/") ? "Incident Detail" : path.startsWith("/households/") ? "Household Profile" : current?.label ?? "BFP-PRISM";

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains("dark"));
    setCollapsed(window.localStorage.getItem("bfp-prism-sidebar") === "collapsed");
  }, []);

  function setSidebarCollapsed(enabled: boolean) {
    setCollapsed(enabled);
    window.localStorage.setItem("bfp-prism-sidebar", enabled ? "collapsed" : "expanded");
  }

  function setTheme(enabled: boolean) {
    setDarkMode(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    document.documentElement.style.colorScheme = enabled ? "dark" : "light";
    window.localStorage.setItem("bfp-prism-theme", enabled ? "dark" : "light");
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[transform,width] duration-200 lg:translate-x-0",
          collapsed && "lg:w-16",
          open ? "translate-x-0 shadow-xl lg:shadow-none" : "-translate-x-full",
        )}
      >
        <div className={cn("border-b border-sidebar-border px-4 py-4", collapsed && "lg:px-2")}>
          <div className={cn("flex items-center gap-3", collapsed && "lg:justify-center")}>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 p-1.5 ring-1 ring-primary/15">
              <img
                src={bfpLogo}
                alt="Bureau of Fire Protection seal"
                className="size-full object-contain"
              />
            </div>
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <div className="text-base font-bold tracking-tight text-foreground">BFP-PRISM</div>
              <p className="text-[11px] leading-snug font-medium text-muted-foreground">Pre-Arrival Response Information</p>
            </div>
          </div>
        </div>

        <nav className={cn("flex-1 space-y-1 overflow-y-auto px-3 py-4", collapsed && "lg:px-2")}>
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = current?.to === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                title={collapsed ? n.label : undefined}
                aria-label={collapsed ? n.label : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  collapsed && "lg:justify-center lg:px-0",
                  active
                    ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                    : "font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                {active && (
                  <span
                    className={cn(
                      "absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary",
                      collapsed && "lg:left-0.5",
                    )}
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn(
                    "size-4 shrink-0 transition-colors",
                    active ? "text-sidebar-primary" : "text-muted-foreground group-hover:text-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className={cn("truncate", collapsed && "lg:hidden")}>{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={cn("space-y-3 border-t border-sidebar-border p-3 text-xs", collapsed && "lg:px-2")}>
          <div className={cn("flex items-center justify-between gap-3 px-1", collapsed && "lg:justify-center lg:px-0")}>
            <label htmlFor="theme-switch" className="flex cursor-pointer items-center gap-2 font-medium text-muted-foreground hover:text-foreground">
              {darkMode ? <Moon className="size-4" aria-hidden="true" /> : <Sun className="size-4" aria-hidden="true" />}
              <span className={cn(collapsed && "lg:hidden")}>Dark mode</span>
            </label>
            <button
              id="theme-switch"
              type="button"
              role="switch"
              aria-checked={darkMode}
              aria-label="Toggle dark mode"
              onClick={() => setTheme(!darkMode)}
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                collapsed && "lg:hidden",
                darkMode ? "bg-sidebar-primary" : "bg-input",
              )}
            >
              <span className={cn("ml-0.5 size-4 rounded-full bg-white shadow-xs transition-transform", darkMode && "translate-x-4")} />
            </button>
          </div>

          <div
            className={cn("flex items-center gap-2 px-1 text-muted-foreground", collapsed && "lg:justify-center lg:px-0")}
            title={collapsed ? "System Status: Online" : undefined}
          >
            <span className="size-2 shrink-0 rounded-full bg-normal ring-2 ring-normal/20" />
            <span className={cn("font-medium", collapsed && "lg:hidden")}>System Status: Online</span>
          </div>

          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl border border-border/80 bg-muted/60 p-2.5",
              collapsed && "lg:justify-center lg:border-0 lg:bg-transparent lg:p-1",
            )}
            title={collapsed ? "FO2 R. Lim — Authorized BFP Personnel" : undefined}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              RL
            </span>
            <div className={cn("min-w-0 leading-tight", collapsed && "lg:hidden")}>
              <div className="truncate text-xs font-semibold text-foreground">FO2 R. Lim</div>
              <div className="truncate text-[11px] text-muted-foreground">Authorized BFP Personnel</div>
            </div>
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[1px] lg:hidden" onClick={() => setOpen(false)} />}

      <div className={cn("flex min-w-0 flex-1 flex-col transition-[padding] duration-200 lg:pl-60", collapsed && "lg:pl-16")}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-xs sm:px-6">
          <button
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted lg:hidden"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-4" />
          </button>
          <button
            type="button"
            className="hidden size-8 items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:inline-flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSidebarCollapsed(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>
          <h1 className="text-sm font-semibold text-foreground">{title}</h1>
          <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 font-medium sm:inline-flex">
              <span className="size-2 rounded-full bg-normal" />
              Data link: Online (demo feed)
            </span>
            <Link
              to="/incidents"
              className="relative inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted"
              aria-label={`${unack} unacknowledged alerts`}
            >
              <Bell className="size-4" />
              {unack > 0 && (
                <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-critical px-1 text-center text-[10px] font-semibold leading-[18px] text-critical-foreground shadow-xs">
                  {unack}
                </span>
              )}
            </Link>
            <span className="flex items-center gap-2 border-l border-border pl-3 text-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary ring-1 ring-primary/20">
                RL
              </span>
              <span className="hidden font-medium md:inline">FO2 R. Lim</span>
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1480px] flex-1 p-4 pb-24 sm:p-6 sm:pb-24">{children}</main>
      </div>
      <PrismAssistant />
    </div>
  );
}
