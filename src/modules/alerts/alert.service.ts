
import db from "../../config/database.js";
import type { AnalysisResult } from "../analysis/analysis.service.js";

export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";

export interface SecurityAlert {
  alertId: string;
  callId: string;
  riskLevel: AnalysisResult["riskLevel"];
  riskScore: number;
  message: string;
  reasons: string[];
  createdAt: string;
  status: AlertStatus;
}

const insertAlert = db.prepare(`
  INSERT OR IGNORE INTO alerts (
    alert_id,
    call_id,
    risk_level,
    risk_score,
    message,
    reasons_json,
    created_at,
    status
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')
`);

export function generateAlert(
  analysis: AnalysisResult
): SecurityAlert | null {
  if (
    analysis.riskLevel !== "HIGH" &&
    analysis.riskLevel !== "CRITICAL"
  ) {
    return null;
  }

  const alert: SecurityAlert = {
    alertId: `ALT-${analysis.callId}-${analysis.riskLevel}`,
    callId: analysis.callId,
    riskLevel: analysis.riskLevel,
    riskScore: analysis.riskScore,
    message:
      analysis.riskLevel === "CRITICAL"
        ? "Critical security violation detected in voice call."
        : "High-risk security behavior detected in voice call.",
    reasons: analysis.reasons,
    createdAt: new Date().toISOString(),
    status: "OPEN",
  };

  insertAlert.run(
    alert.alertId,
    alert.callId,
    alert.riskLevel,
    alert.riskScore,
    alert.message,
    JSON.stringify(alert.reasons),
    alert.createdAt
  );

  return alert;
}

export function getAllAlerts(): SecurityAlert[] {
  const rows = db.prepare(`
    SELECT
      alert_id AS alertId,
      call_id AS callId,
      risk_level AS riskLevel,
      risk_score AS riskScore,
      message,
      reasons_json AS reasonsJson,
      created_at AS createdAt,
      status
    FROM alerts
    ORDER BY created_at DESC
  `).all() as {
    alertId: string;
    callId: string;
    riskLevel: AnalysisResult["riskLevel"];
    riskScore: number;
    message: string;
    reasonsJson: string;
    createdAt: string;
    status: AlertStatus;
  }[];

  return rows.map(({ reasonsJson, ...row }) => ({
    ...row,
    reasons: JSON.parse(reasonsJson),
  }));
}

export function updateAlertStatus(
  alertId: string,
  status: AlertStatus
): SecurityAlert | null {
  const result = db.prepare(`
    UPDATE alerts
    SET status = ?
    WHERE alert_id = ?
  `).run(status, alertId);

  if (result.changes === 0) {
    return null;
  }

  return getAllAlerts().find(
    (alert) => alert.alertId === alertId
  ) ?? null;
}
