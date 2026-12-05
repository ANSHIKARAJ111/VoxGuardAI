
import { analyzeTranscript } from "../analysis/analysis.service.js";
import {
  analyzeTranscriptWithContext,
  type ContextualFinding,
} from "./contextual-analysis.service.js";
import {
  getContextualProviderConfig,
  type ContextualAnalysisStatus,
} from "./contextual-analysis.config.js";
import {
  classifyTranscriptWithML,
  type MLClassificationResult,
} from "./ml-classification.service.js";

export type { ContextualAnalysisStatus };
import type { AnalysisResult } from "../analysis/analysis.service.js";

export interface EnrichedAnalysisResult extends AnalysisResult {
  deterministicAnalysis: AnalysisResult;
  contextualFindings: ContextualFinding[];
  contextualConfidence: number;
  contextualAnalysisStatus: ContextualAnalysisStatus;
  mlPrediction: MLClassificationResult | null;
  mlAnalysisStatus: "ACTIVE" | "FAILED" | "DISABLED";
}

function minimumScoreForRisk(
  riskLevel: AnalysisResult["riskLevel"]
): number {
  switch (riskLevel) {
    case "MEDIUM":
      return 25;
    case "HIGH":
      return 40;
    case "CRITICAL":
      return 70;
    default:
      return 0;
  }
}

function deterministicFallback(
  analysis: AnalysisResult,
  status: ContextualAnalysisStatus,
  mlStatus: "FAILED" | "DISABLED" = "DISABLED"
): EnrichedAnalysisResult {
  return {
    ...analysis,
    deterministicAnalysis: analysis,
    contextualFindings: [],
    contextualConfidence: 0,
    contextualAnalysisStatus: status,
    mlPrediction: null,
    mlAnalysisStatus: mlStatus,
  };
}

export async function analyzeCallWithContext(
  callId: string,
  transcript: string
): Promise<EnrichedAnalysisResult> {
  // Layer 1: Deterministic checks always run first.
  const deterministicAnalysis = analyzeTranscript(
    callId,
    transcript
  );

  // Layer 2: Qwen contextual analysis.
  const config = getContextualProviderConfig();

  let contextualFindings: ContextualFinding[] = [];
  let contextualConfidence = 0;
  let contextualStatus: ContextualAnalysisStatus =
    config.status;

  if (config.provider) {
    try {
      const contextualResult =
        await analyzeTranscriptWithContext(
          callId,
          transcript,
          config.provider
        );

      contextualFindings =
        contextualResult.contextualFindings;

      contextualConfidence =
        contextualResult.contextualConfidence;

      contextualStatus = "ACTIVE";
    } catch {
      contextualStatus = "FAILED";
    }
  }

  // Layer 3: Independent ML classification.
  let mlPrediction: MLClassificationResult | null = null;
  let mlStatus: "ACTIVE" | "FAILED" | "DISABLED" =
    "DISABLED";

  if (process.env.VOXGUARD_ML_BASE_URL?.trim()) {
    try {
      mlPrediction = await classifyTranscriptWithML(
        transcript
      );
      mlStatus = "ACTIVE";
    } catch {
      mlStatus = "FAILED";
    }
  }

  // Only validated Qwen findings contribute contextual risk.
  // ML predictions remain advisory and never independently
  // lower or increase the deterministic risk score.
  const highestContextualRisk = contextualFindings.reduce<
    AnalysisResult["riskLevel"]
  >(
    (highest, finding) => {
      const rank: Record<
        AnalysisResult["riskLevel"],
        number
      > = {
        LOW: 0,
        MEDIUM: 1,
        HIGH: 2,
        CRITICAL: 3,
      };

      const findingRisk =
        finding.severity === "HIGH"
          ? "HIGH"
          : finding.severity === "MEDIUM"
            ? "MEDIUM"
            : "LOW";

      return rank[findingRisk] > rank[highest]
        ? findingRisk
        : highest;
    },
    "LOW"
  );

  const riskScore = Math.max(
    deterministicAnalysis.riskScore,
    minimumScoreForRisk(highestContextualRisk)
  );

  const riskLevel: AnalysisResult["riskLevel"] =
    riskScore >= 70
      ? "CRITICAL"
      : riskScore >= 40
        ? "HIGH"
        : riskScore >= 25
          ? "MEDIUM"
          : "LOW";

  const contextualReasons = contextualFindings.map(
    (finding) =>
      `AI contextual detection (${finding.category}): ${finding.description}`
  );

  return {
    ...deterministicAnalysis,
    riskScore,
    riskLevel,
    safe:
      deterministicAnalysis.safe &&
      !contextualFindings.some((finding) => finding.category !== 'OTHER'),
    reasons: [
      ...deterministicAnalysis.reasons,
      ...contextualReasons,
    ],
    deterministicAnalysis,
    contextualFindings,
    contextualConfidence,
    contextualAnalysisStatus: contextualStatus,
    mlPrediction,
    mlAnalysisStatus: mlStatus,
  };
}
