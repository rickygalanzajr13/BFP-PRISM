// Request/response contract for Berong Bumbero, shared by browser and server.
// The snapshot is deliberately free of personal information: no homeowner names,
// contact numbers, addresses or accessibility tags. Unknown keys are stripped.
import { z } from "zod";

export const MAX_QUESTION_CHARS = 1000;
export const MAX_HISTORY = 12;

const short = z.string().max(80);
const ids = z.array(short).max(200);
const counts = z.record(short, z.number());

const incidentRecord = z.object({
  id: short,
  deviceId: short,
  riskLevel: short,
  detectedHazards: z.array(short).max(8),
  alertStatus: short,
  responseStatus: short,
  outcome: short,
  detectedAt: short,
  temperatureC: z.number(),
  smokeLevel: short,
  gasLevel: short,
  flameDetected: z.boolean(),
});

export const snapshotSchema = z.object({
  dataSource: short,
  currentDate: short,
  incidents: z.object({
    total: z.number(),
    byRisk: counts,
    byResponseStatus: counts,
    byOutcome: counts,
    byHazard: counts,
    latestRecordedDate: short.nullable(),
    active: z.array(incidentRecord).max(50),
    detectedToday: z.array(incidentRecord).max(50),
    mostRecent: z.array(incidentRecord).max(10),
  }),
  devices: z.object({
    total: z.number(),
    online: z.number(),
    offline: ids,
    warningSensorStatus: ids,
    criticalSensorStatus: ids,
    onBackupBattery: ids,
    lowOrCriticalBattery: ids,
    withoutPowerTelemetry: z.number(),
  }),
  households: z.object({ total: z.number() }),
  hydrants: z.object({
    total: z.number(),
    operational: z.number(),
    nonOperational: z.number(),
    coordinatesNeedVerification: z.number(),
  }),
});

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(8000),
      }),
    )
    .min(1)
    .max(MAX_HISTORY)
    .refine((m) => {
      const last = m[m.length - 1];
      return last?.role === "user" && last.content.length <= MAX_QUESTION_CHARS;
    }, "The last message must be a user question within the length limit."),
  snapshot: snapshotSchema,
});

export type AssistantSnapshot = z.infer<typeof snapshotSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export type ChatErrorCode = "not_configured" | "rate_limited" | "timeout" | "unavailable";
export type ChatReply =
  { ok: true; text: string } | { ok: false; code: ChatErrorCode; message: string };

export type AssistantStatus = "available" | "not_configured" | "unreachable";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  /** Error notices are shown in the chat but never sent back to the model. */
  isError?: boolean;
}
