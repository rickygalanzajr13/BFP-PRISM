// Message input: Enter sends, Shift+Enter adds a line.
import { useLayoutEffect, useState, type KeyboardEvent, type RefObject } from "react";
import { Send } from "lucide-react";
import { MAX_QUESTION_CHARS } from "@/lib/assistant/schema";

export function ChatComposer({
  pending,
  onSend,
  inputRef,
}: {
  pending: boolean;
  onSend: (text: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const [text, setText] = useState("");
  // Grow with the text, up to about five lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    if (el.scrollHeight > 0) el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [text, inputRef]);
  const submit = () => {
    if (pending || !text.trim()) return;
    onSend(text);
    setText("");
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing: don't send while an input method is still composing a character.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };
  return (
    <form
      className="flex items-end gap-2 rounded-2xl border border-input bg-card p-1.5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        maxLength={MAX_QUESTION_CHARS}
        aria-label="Message Berong Bumbero"
        placeholder="Ask about the dashboard…"
        className="min-w-0 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-5 text-foreground outline-none placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        aria-label="Send message"
        disabled={pending || !text.trim()}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:bg-muted disabled:text-muted-foreground disabled:active:scale-100"
      >
        <Send className="size-4" aria-hidden="true" />
      </button>
    </form>
  );
}
