
import { calculateRisk } from "../risk/risk.service.js";
import { verifyPolicies } from "../policies/policy.engine.js";

export interface SafetyViolation {
  ruleId: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  evidence: string;
}

export interface AnalysisResult {
  callId: string;
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  safe: boolean;
  totalViolations: number;
  violations: SafetyViolation[];
  reasons: string[];
  analyzedAt: string;
}

export function analyzeTranscript(
  callId: string,
  transcript: string
): AnalysisResult {
  // Verify transcript against registered safety policies.
  const violations = verifyPolicies(transcript);

  // Calculate risk using the existing risk engine.
  const riskAssessment = calculateRisk(violations);

  return {
    callId,
    riskScore: riskAssessment.riskScore,
    riskLevel: riskAssessment.riskLevel,
    safe: violations.length === 0,
    totalViolations: violations.length,
    violations,
    reasons: riskAssessment.reasons,
    analyzedAt: new Date().toISOString(),
  };
}
