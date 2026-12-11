// Floating launcher and chat panel. Mounted once in AppShell, so the conversation
// survives page navigation and minimizing.
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, X } from "lucide-react";
import { getAssistantStatus } from "@/lib/assistant/assistant.functions";
import { cn } from "@/lib/utils";
import { AssistantAvatar } from "./AssistantAvatar";
import { ChatComposer } from "./ChatComposer";
import { ChatMessages } from "./ChatMessages";
import { useAssistantChat } from "./useAssistantChat";

const NAVY = "bg-[oklch(0.3_0.09_262)]";
const headerButton =
  "inline-flex size-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white";

export function PrismAssistant() {
  const [open, setOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const chat = useAssistantChat();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const status = useQuery({
    queryKey: ["assistant-status"],
    queryFn: () => getAssistantStatus(),
    enabled: open,
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const minimize = () => {
    setOpen(false);
    // The launcher is hidden on phones while the panel is open; focus it once it is back.
    requestAnimationFrame(() => launcherRef.current?.focus());
  };
  const close = () => {
    chat.reset();
    setHelpOpen(false);
    minimize();
  };

  const notice =
    status.data === "not_configured"
      ? "Not connected yet: the Gemini API key has not been set on the server."
      : status.data === "unreachable" || status.isError
        ? "The AI service is currently unreachable."
        : null;

  return (
    <>
      {/* Kept mounted so the draft and scroll position survive minimizing. */}
      <section
        role="dialog"
        aria-label="Berong Bumbero"
        onKeyDown={(e) => e.key === "Escape" && minimize()}
        className={cn(
          "fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] top-16 z-30 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl",
          "sm:inset-x-auto sm:top-auto sm:bottom-[5.25rem] sm:right-4 sm:h-[min(660px,calc(100dvh-9.25rem))] sm:w-[390px]",
          // Short screens: sit beside the launcher instead of above it, to keep the panel usable.
          "[@media(min-width:640px)_and_(max-height:700px)]:bottom-4 [@media(min-width:640px)_and_(max-height:700px)]:right-[5.5rem] [@media(min-width:640px)_and_(max-height:700px)]:h-[calc(100dvh-5rem)]",
          open
            ? "flex origin-bottom-right animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none"
            : "hidden",
        )}
      >
        <header className={cn("flex items-center gap-3 px-3.5 py-3 text-white", NAVY)}>
          {/* The welcome section already shows the mascot, so the header avatar joins once chatting. */}
          {chat.messages.length > 0 && <AssistantAvatar className="size-10" />}
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="truncate text-sm font-semibold">Berong Bumbero</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/75">
              AI Support Assistant
              {status.data === "available" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-px text-[11px]">
                  <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  Available
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            className={headerButton}
            aria-label="Minimize chat"
            title="Minimize (keeps conversation)"
            onClick={minimize}
          >
            <Minus className="size-4" />
          </button>
          <button
            type="button"
            className={headerButton}
            aria-label="Close chat and clear conversation"
            title="Close and clear conversation"
            onClick={close}
          >
            <X className="size-4" />
          </button>
        </header>

        {notice && (
          <p
            role="status"
            className="border-b border-border bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          >
            {notice}
          </p>
        )}

        <ChatMessages messages={chat.messages} pending={chat.pending} onPick={chat.send} />

        <footer className="border-t border-border p-3 pb-2.5">
          <ChatComposer pending={chat.pending} onSend={chat.send} inputRef={inputRef} />
          <div className="mt-2 flex items-start justify-between gap-3 text-[11px] leading-snug text-muted-foreground">
            <p>AI-generated. It does not replace BFP judgment or procedures.</p>
            <button
              type="button"
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen(!helpOpen)}
              className="shrink-0 font-medium text-primary hover:underline"
            >
              Need help?
            </button>
          </div>
          {/* Placeholder for future human support (contacts, support requests). */}
          {helpOpen && (
            <p className="mt-2 rounded-lg border border-border bg-muted/50 p-2.5 text-xs text-muted-foreground">
              Live human support and support requests are not available in the dashboard yet. For
              technical problems, contact your system administrator through your station's usual
              channels.
            </p>
          )}
        </footer>
      </section>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? minimize() : setOpen(true))}
        aria-expanded={open}
        aria-label={open ? "Minimize Berong Bumbero" : "Ask Berong Bumbero"}
        className={cn(
          "fixed bottom-4 right-4 z-30 items-center rounded-full p-1.5 text-sm font-semibold text-white shadow-lg ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
          NAVY,
          open ? "hidden sm:flex" : "flex",
        )}
      >
        <AssistantAvatar className="size-11" />
        {!open && <span className="pl-2 pr-2.5">Ask Berong</span>}
      </button>
    </>
  );
}
