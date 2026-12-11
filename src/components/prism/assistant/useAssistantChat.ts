// Conversation state and API communication for Berong Bumbero.
import { useRef, useState } from "react";
import { sendAssistantMessage } from "@/lib/assistant/assistant.functions";
import { MAX_HISTORY, type ChatMessage } from "@/lib/assistant/schema";
import { buildSnapshot } from "@/lib/assistant/snapshot";
import { devices, useHouseholds, useHydrants, useIncidents } from "@/lib/store";

const FAILED = "I couldn't reach the assistant service. Check your connection and try again.";

let nextId = 0;
const message = (role: ChatMessage["role"], content: string, isError = false): ChatMessage => ({
  id: `m${++nextId}`,
  role,
  content,
  createdAt: new Date().toISOString(),
  ...(isError ? { isError } : {}),
});

export function useAssistantChat() {
  const incidents = useIncidents();
  const hydrants = useHydrants();
  const households = useHouseholds();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  // Bumped by reset() so a reply to a cleared conversation is dropped.
  const session = useRef(0);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy.current) return;
    busy.current = true;
    const started = session.current;
    const userMessage = message("user", question);
    // Drop error notices and the questions they failed to answer, so turns stay paired.
    const answered = messages.filter(
      (m, i) => !m.isError && !(m.role === "user" && messages[i + 1]?.isError),
    );
    const history = [...answered, userMessage];
    setMessages((list) => [...list, userMessage]);
    setPending(true);

    let reply: ChatMessage;
    try {
      const result = await sendAssistantMessage({
        data: {
          messages: history
            // One below the limit, so the window starts on a user turn.
            .slice(-(MAX_HISTORY - 1))
            .map(({ role, content }) => ({ role, content: content.slice(0, 8000) })),
          snapshot: buildSnapshot({
            incidents,
            devices,
            hydrants,
            householdCount: households.length,
          }),
        },
      });
      reply = result.ok
        ? message("assistant", result.text)
        : message("assistant", result.message, true);
    } catch {
      reply = message("assistant", FAILED, true);
    }
    if (started !== session.current) return;
    setMessages((list) => [...list, reply]);
    setPending(false);
    busy.current = false;
  }

  function reset() {
    session.current += 1;
    busy.current = false;
    setPending(false);
    setMessages([]);
  }

  return { messages, pending, send, reset };
}
