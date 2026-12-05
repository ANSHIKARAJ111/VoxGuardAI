import db from "../../config/database.js";
import type { AnalysisResult } from "./analysis.service.js";
import type { ContextualFinding } from "../context/contextual-analysis.service.js";
import type {
  ContextualAnalysisStatus,
  EnrichedAnalysisResult,
} from "../context/analysis-orchestrator.service.js";

export interface AnalysisHistoryRecord extends AnalysisResult {
  deterministicAnalysis: AnalysisResult;
  contextualFindings: ContextualFinding[];
  contextualConfidence: number;
  contextualAnalysisStatus: ContextualAnalysisStatus;
  mlPrediction: EnrichedAnalysisResult["mlPrediction"];
  mlAnalysisStatus: EnrichedAnalysisResult["mlAnalysisStatus"];
}

const insertAnalysis = db.prepare(`
  INSERT INTO analysis_results (
    call_id,
    risk_score,
    risk_level,
    safe,
    total_violations,
    violations_json,
    reasons_json,
    analyzed_at,
    deterministic_analysis_json,
    contextual_findings_json,
    contextual_confidence,
    contextual_analysis_status,
    ml_prediction_json,
    ml_analysis_status
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

export function saveAnalysisResult(
  result: EnrichedAnalysisResult
): void {
  insertAnalysis.run(
    result.callId,
    result.riskScore,
    result.riskLevel,
    result.safe ? 1 : 0,
    result.totalViolations,
    JSON.stringify(result.violations),
    JSON.stringify(result.reasons),
    result.analyzedAt,
    JSON.stringify(result.deterministicAnalysis),
    JSON.stringify(result.contextualFindings),
    result.contextualConfidence,
    result.contextualAnalysisStatus,
    JSON.stringify(result.mlPrediction),
    result.mlAnalysisStatus
  );
}

export function getAnalysisHistory(
  callId: string
): AnalysisHistoryRecord[] {
  const rows = db.prepare(`
    SELECT
      call_id AS callId,
      risk_score AS riskScore,
      risk_level AS riskLevel,
      safe,
      total_violations AS totalViolations,
      violations_json AS violationsJson,
      reasons_json AS reasonsJson,
      analyzed_at AS analyzedAt,
      deterministic_analysis_json AS deterministicAnalysisJson,
      contextual_findings_json AS contextualFindingsJson,
      contextual_confidence AS contextualConfidence,
      contextual_analysis_status AS contextualAnalysisStatus,
      ml_prediction_json AS mlPredictionJson,
      ml_analysis_status AS mlAnalysisStatus
    FROM analysis_results
    WHERE call_id = ?
    ORDER BY id DESC
  `).all(callId) as {
    callId: string;
    riskScore: number;
    riskLevel: AnalysisResult["riskLevel"];
    safe: number;
    totalViolations: number;
    violationsJson: string;
    reasonsJson: string;
    analyzedAt: string;
    deterministicAnalysisJson: string;
    contextualFindingsJson: string;
    contextualConfidence: number;
    contextualAnalysisStatus: ContextualAnalysisStatus;
    mlPredictionJson: string;
    mlAnalysisStatus: EnrichedAnalysisResult["mlAnalysisStatus"];
  }[];

  return rows.map((row) => {
    const baseAnalysis: AnalysisResult = {
      callId: row.callId,
      riskScore: row.riskScore,
      riskLevel: row.riskLevel,
      safe: row.safe === 1,
      totalViolations: row.totalViolations,
      violations: JSON.parse(row.violationsJson),
      reasons: JSON.parse(row.reasonsJson),
      analyzedAt: row.analyzedAt,
    };

    const parsedDeterministic = JSON.parse(
      row.deterministicAnalysisJson || "{}"
    ) as Partial<AnalysisResult>;

    const deterministicAnalysis: AnalysisResult =
      parsedDeterministic.callId
        ? parsedDeterministic as AnalysisResult
        : baseAnalysis;

    return {
      ...baseAnalysis,
      deterministicAnalysis,
      contextualFindings: JSON.parse(
        row.contextualFindingsJson || "[]"
      ),
      contextualConfidence: row.contextualConfidence,
      contextualAnalysisStatus: row.contextualAnalysisStatus,
      mlPrediction: JSON.parse(row.mlPredictionJson || "null"),
      mlAnalysisStatus: row.mlAnalysisStatus,
    };
  });
}
