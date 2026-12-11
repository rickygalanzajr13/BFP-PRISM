// Berong Bumbero mascot. Only head-to-waist crops are used; never the full-body artwork.
import { cn } from "@/lib/utils";

/** Small rounded face crop for headers, messages and the launcher. */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-end justify-center overflow-hidden rounded-full bg-white ring-1 ring-border",
        className,
      )}
    >
      <img
        src="/assets/prism-assistant-face.png"
        alt=""
        width={192}
        height={192}
        className="size-[92%] object-contain"
      />
    </span>
  );
}

/** Half-body portrait for the welcome state. Aspect ratio is preserved. */
export function AssistantPortrait({ className }: { className?: string }) {
  return (
    <img
      src="/assets/prism-assistant.png"
      alt="Berong Bumbero, a friendly cartoon firefighter waving"
      width={503}
      height={600}
      className={cn("h-40 w-auto object-contain", className)}
    />
  );
}
