import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "critical" | "warning" | "normal" | "offline";

export function toneOf(v: string): Tone {
  const s = v.toLowerCase();
  if (s === "critical" || s === "not acknowledged" || s === "detected") return "critical";
  if (s === "warning" || s === "pending") return "warning";
  if (s === "offline" || s === "false alert") return "offline";
  return "normal";
}

const dot: Record<Tone, string> = { critical: "bg-critical", warning: "bg-warning", normal: "bg-normal", offline: "bg-offline" };
const badgeTone: Record<Tone, string> = {
  critical: "border-red-200/80 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
  warning: "border-amber-200/80 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
  normal: "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
  offline: "border-slate-200/80 bg-slate-100 text-slate-600 dark:border-slate-700/60 dark:bg-slate-800/70 dark:text-slate-300",
};

export function Status({ value, tone, strong }: { value: string; tone?: Tone; strong?: boolean }) {
  const t = tone ?? toneOf(value);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        badgeTone[t],
        strong && "font-semibold uppercase tracking-wide text-[11px]",
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", dot[t])} />
      {value}
    </span>
  );
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_3px_0_rgb(15_23_42/0.04),0_1px_2px_-1px_rgb(15_23_42/0.04)]", className)}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {action}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Field({ label, value, emphasis }: { label: string; value: ReactNode; emphasis?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-sm text-foreground", emphasis && "font-semibold")}>{value}</dd>
    </div>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export const inputCls =
  "h-9 rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-2xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15";
export const btnCls =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-2xs transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50";
export const btnPrimaryCls =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50";

export function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: string[]; label: string }) {
  return (
    <select aria-label={label} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}: All</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export function Table({ head, children, onSort, sort }: { head: { key: string; label: string; sortable?: boolean }[]; children: ReactNode; onSort?: (k: string) => void; sort?: { key: string; dir: 1 | -1 } }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50 text-left">
            {head.map((h) => (
              <th key={h.key} className="px-2.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-4 last:pr-4">
                {h.sortable && onSort ? (
                  <button className="inline-flex items-center gap-1 uppercase transition-colors hover:text-foreground" onClick={() => onSort(h.key)}>
                    {h.label}{sort?.key === h.key ? (sort.dir === 1 ? " ▲" : " ▼") : ""}
                  </button>
                ) : h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:px-2.5 [&_td]:py-3 [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_tr]:border-b [&_tr]:border-border [&_tr:last-child]:border-0 [&_tr]:transition-colors [&_tr:hover]:bg-muted/40">{children}</tbody>
      </table>
    </div>
  );
}

export function DemoNote() {
  return <p className="mt-4 text-xs text-muted-foreground">Demo data — all names, contact numbers and addresses are fictional.</p>;
}

export const PAGE_SIZE = 10;

/** Fixed-size pagination over already-filtered rows. Resets to page 1 when resetKey changes; clamps invalid pages. */
export function usePagination<T>(rows: T[], resetKey: string) {
  const [page, setPage] = useState(1);
  const [lastKey, setLastKey] = useState(resetKey);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  let current = page;
  if (lastKey !== resetKey) { setLastKey(resetKey); setPage(1); current = 1; }
  if (current > pages) current = 1;
  const start = (current - 1) * PAGE_SIZE;
  return { page: current, pages, total: rows.length, start, pageRows: rows.slice(start, start + PAGE_SIZE),
    setPage: (p: number) => setPage(Math.min(pages, Math.max(1, p))) };
}

function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = [1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages);
  const sorted = [...new Set(set)].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1]! > 1) out.push("…"); out.push(p); });
  return out;
}

export function Pagination({ page, pages, total, start, setPage }: { page: number; pages: number; total: number; start: number; setPage: (p: number) => void }) {
  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
      <p className="text-xs text-muted-foreground">Showing {start + 1}–{Math.min(start + PAGE_SIZE, total)} of {total}</p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
          <button className={btnCls + " h-8 px-3 text-xs disabled:opacity-50 disabled:hover:bg-card"} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          {pageList(page, pages).map((p, i) => p === "…"
            ? <span key={"e" + i} className="px-1.5 text-sm text-muted-foreground">…</span>
            : <button key={p} aria-current={p === page ? "page" : undefined} onClick={() => setPage(p)}
                className={cn(btnCls, "h-8 min-w-8 px-2.5 text-xs", p === page && "border-primary bg-primary text-primary-foreground hover:bg-primary/90")}>{p}</button>)}
          <button className={btnCls + " h-8 px-3 text-xs disabled:opacity-50 disabled:hover:bg-card"} disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
