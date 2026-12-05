import { z } from "zod";

export const callIngestionSchema = z.object({
  callId: z.string().min(1, "Call ID is required"),
  agentId: z.string().min(1, "Agent ID is required"),
  transcript: z.string().min(1, "Transcript is required"),
  timestamp: z.string().datetime(),
});

export type CallIngestionInput = z.infer<
  typeof callIngestionSchema
>;