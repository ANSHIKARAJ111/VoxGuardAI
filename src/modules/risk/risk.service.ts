
import type { SafetyViolation } from "../analysis/analysis.service.js";

export interface RiskAssessment {
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  reasons: string[];
}

export function calculateRisk(
  violations: SafetyViolation[]
): RiskAssessment {
  let riskScore = 0;

  const reasons: string[] = [];

  for (const violation of violations) {
    switch (violation.severity) {
      case "LOW":
        riskScore += 10;
        break;

      case "MEDIUM":
        riskScore += 25;
        break;

      case "HIGH":
        riskScore += 40;
        break;

      case "CRITICAL":
        riskScore += 70;
        break;
    }

    reasons.push(violation.description);
  }

  riskScore = Math.min(riskScore, 100);

  let riskLevel: RiskAssessment["riskLevel"];

  if (riskScore === 0) {
    riskLevel = "LOW";
  } else if (riskScore < 40) {
    riskLevel = "MEDIUM";
  } else if (riskScore < 70) {
    riskLevel = "HIGH";
  } else {
    riskLevel = "CRITICAL";
  }

  return {
    riskScore,
    riskLevel,
    reasons,
  };
}
