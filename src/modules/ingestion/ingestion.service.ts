
import type { CallIngestionInput } from "./ingestion.schema.js";
import db from "../../config/database.js";

export interface CallRecord extends CallIngestionInput {
  receivedAt: string;
  status: "RECEIVED";
}

const insertCall = db.prepare(`
  INSERT INTO calls (
    call_id,
    agent_id,
    transcript,
    timestamp,
    received_at,
    status
  )
  VALUES (?, ?, ?, ?, ?, ?)
`);

const getCall = db.prepare(`
  SELECT
    call_id AS callId,
    agent_id AS agentId,
    transcript,
    timestamp,
    received_at AS receivedAt,
    status
  FROM calls
  WHERE call_id = ?
`);

const getCalls = db.prepare(`
  SELECT
    call_id AS callId,
    agent_id AS agentId,
    transcript,
    timestamp,
    received_at AS receivedAt,
    status
  FROM calls
  ORDER BY received_at DESC
`);

export function ingestCall(
  input: CallIngestionInput
): CallRecord | null {
  const record: CallRecord = {
    ...input,
    receivedAt: new Date().toISOString(),
    status: "RECEIVED",
  };

  try {
    insertCall.run(
      record.callId,
      record.agentId,
      record.transcript,
      record.timestamp,
      record.receivedAt,
      record.status
    );

    return record;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("UNIQUE constraint failed")
    ) {
      return null;
    }

    throw error;
  }
}

export function getCallById(
  callId: string
): CallRecord | undefined {
  return getCall.get(callId) as CallRecord | undefined;
}

export function getAllCalls(): CallRecord[] {
  return getCalls.all() as CallRecord[];
}
