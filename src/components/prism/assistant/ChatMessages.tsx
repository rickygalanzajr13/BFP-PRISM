// Welcome state, suggested questions, message bubbles and typing indicator.
import { useEffect, useRef } from "react";
import {
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Flame,
  RadioTower,
  ShieldAlert,
  Siren,
} from "lucide-react";
import type { ChatMessage } from "@/lib/assistant/schema";
import { fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AssistantAvatar, AssistantPortrait } from "./AssistantAvatar";

const SUGGESTIONS = [
  { text: "How do I monitor active incidents?", icon: Siren },
  { text: "Explain the risk classifications.", icon: ShieldAlert },
  { text: "What hazards can BFP-PRISM detect?", icon: Flame },
  { text: "How do I check device status?", icon: RadioTower },
  { text: "Summarize today's incidents.", icon: ClipboardList },
];

/** The mascot stands behind a reflective stripe like the one on the uniform, which frames the waist crop. */
function Welcome({ onPick, disabled }: { onPick: (q: string) => void; disabled: boolean }) {
  return (
    <div>
      <div className="relative flex items-end justify-between gap-2 overflow-hidden bg-[oklch(0.94_0.025_256)] pl-5 pr-3 pt-3 dark:bg-[oklch(0.36_0.04_258)]">
        <h3 className="pb-5 text-[1.35rem] font-semibold leading-tight tracking-tight text-foreground">
          Hello! I'm
          <br />
          Berong Bumbero.
        </h3>
        <AssistantPortrait className="h-36 shrink-0 animate-in fade-in slide-in-from-bottom-4 duration-500 motion-reduce:animate-none [@media(min-height:760px)]:h-44" />
      </div>
      <div aria-hidden="true" className="relative h-2 bg-[#f5e11c]">
        <div className="absolute inset-x-0 top-[3px] h-0.5 bg-[#c8ced6]" />
      </div>

      <div className="space-y-4 p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          I'm your virtual assistant for the BFP-PRISM dashboard. I can help you navigate the
          system, understand incident information, and answer questions about dashboard features.
          How can I assist you today?
        </p>
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {SUGGESTIONS.map(({ text, icon: Icon }) => (
            <li key={text}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(text)}
                className="group flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
              >
                <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="flex-1">{text}</span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const ENTER = "animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none";

function Bubble({ m }: { m: ChatMessage }) {
  const mine = m.role === "user";
  return (
    <li className={cn("flex gap-2", ENTER, mine && "justify-end")}>
      {!mine && <AssistantAvatar className="mt-0.5" />}
      <div className={cn("flex min-w-0 max-w-[82%] flex-col", mine ? "items-end" : "items-start")}>
        <span className="sr-only">{mine ? "You said:" : "Berong Bumbero said:"}</span>
        <div
          {...(m.isError ? { role: "alert" } : {})}
          className={cn(
            "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
            mine && "rounded-br-md bg-primary text-primary-foreground",
            !mine && "rounded-tl-md border text-foreground",
            !mine && !m.isError && "border-border bg-card shadow-2xs",
            m.isError && "border-critical/30 bg-critical-soft",
          )}
        >
          {m.isError && (
            <CircleAlert
              className="mr-1.5 inline size-4 align-[-3px] text-critical"
              aria-hidden="true"
            />
          )}
          {m.content}
        </div>
        <time dateTime={m.createdAt} className="mt-1 px-1 text-[11px] text-muted-foreground">
          {fmtTime(m.createdAt)}
        </time>
      </div>
    </li>
  );
}

export function ChatMessages({
  messages,
  pending,
  onPick,
}: {
  messages: ChatMessage[];
  pending: boolean;
  onPick: (q: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    // Show the welcome section from the top; follow the newest message once chatting.
    if (!el) return;
    const chatting = messages.length > 0 || pending;
    el.scrollTo({ top: chatting ? el.scrollHeight : 0, behavior: chatting ? "smooth" : "auto" });
  }, [messages, pending]);

  return (
    <div
      ref={scroller}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/50"
      aria-live="polite"
    >
      {messages.length === 0 && !pending ? (
        <Welcome onPick={onPick} disabled={pending} />
      ) : (
        <ul className="space-y-3 p-4">
          {messages.map((m) => (
            <Bubble key={m.id} m={m} />
          ))}
          {pending && (
            <li className={cn("flex gap-2", ENTER)} aria-label="Berong Bumbero is typing">
              <AssistantAvatar />
              <span className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-border bg-card px-3.5 py-3">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="size-1.5 animate-bounce rounded-full bg-primary/60 motion-reduce:animate-pulse"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
