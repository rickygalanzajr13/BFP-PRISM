// Chat endpoints (TanStack Start server functions; CSRF-protected by src/start.ts).
// Server-only code is imported inside the handlers so it stays out of the browser bundle.
import { createServerFn } from "@tanstack/react-start";
import { chatRequestSchema } from "./schema";

export const sendAssistantMessage = createServerFn({ method: "POST" })
  .validator(chatRequestSchema)
  .handler(async ({ data }) => {
    const { askGemini } = await import("./gemini.server");
    return askGemini(data);
  });

export const getAssistantStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { checkGemini } = await import("./gemini.server");
  return checkGemini();
});
