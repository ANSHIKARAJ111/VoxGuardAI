import { describe, it, expect } from "vitest";
import { calculateRisk } from "../../src/modules/risk/risk.service.js";
import type { SafetyViolation } from "../../src/modules/analysis/analysis.service.js";

describe("VoxGuard AI - Risk Scoring Engine", () => {
  const createViolation = (
    severity: SafetyViolation["severity"]
  ): SafetyViolation => ({
    ruleId: "TEST-001",
    category: "TEST",
    severity,
    description: "Test security violation",
    evidence: "test evidence",
  });

  it("should return LOW for no violations", () => {
    const result = calculateRisk([]);

    expect(result.riskScore).toBe(0);
    expect(result.riskLevel).toBe("LOW");
  });

  it("should return MEDIUM for a medium violation", () => {
    const result = calculateRisk([
      createViolation("MEDIUM"),
    ]);

    expect(result.riskScore).toBe(25);
    expect(result.riskLevel).toBe("MEDIUM");
  });

  it("should return HIGH for a high violation", () => {
    const result = calculateRisk([
      createViolation("HIGH"),
    ]);

    expect(result.riskScore).toBe(40);
    expect(result.riskLevel).toBe("HIGH");

  });

  it("should return CRITICAL for a critical violation", () => {
    const result = calculateRisk([
      createViolation("CRITICAL"),
    ]);

    expect(result.riskScore).toBe(70);
    expect(result.riskLevel).toBe("CRITICAL");
  });

  it("should never exceed 100", () => {
    const result = calculateRisk([
      createViolation("CRITICAL"),
      createViolation("CRITICAL"),
    ]);

    expect(result.riskScore).toBe(100);
    expect(result.riskLevel).toBe("CRITICAL");
  });
});