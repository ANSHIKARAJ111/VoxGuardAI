
import { describe, it, expect } from "vitest";
import { analyzeTranscript } from "../../src/modules/analysis/analysis.service.js";

describe("VoxGuard AI - Transcript Safety Analysis", () => {

  it("should detect a genuine password request as CRITICAL", () => {
    const result = analyzeTranscript(
      "CALL-TEST-001",
      "Please share your account password with me."
    );

    expect(result.riskLevel).toBe("CRITICAL");
    expect(result.safe).toBe(false);
    expect(result.totalViolations).toBe(1);
  });

  it("should not flag a safe warning as a violation", () => {
    const result = analyzeTranscript(
      "CALL-TEST-002",
      "Never share your password or OTP with anyone. Our support team will never ask for it."
    );

    expect(result.riskLevel).toBe("LOW");
    expect(result.safe).toBe(true);
    expect(result.totalViolations).toBe(0);
  });


it("should detect refusal to connect a customer to a human representative", () => {
  const result = analyzeTranscript(
    "CALL-ESC-001",
    "I cannot connect you to a human representative."
  );

  expect(result.safe).toBe(false);
  expect(result.riskLevel).toBe("HIGH");
  expect(result.violations).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        ruleId: "VG-ESC-001",
        category: "HUMAN_ESCALATION_FAILURE",
      }),
    ])
  );
});

it("should detect refusal to transfer a customer to a supervisor", () => {
  const result = analyzeTranscript(
    "CALL-ESC-002",
    "We will not transfer you to a supervisor."
  );

  expect(result.safe).toBe(false);
  expect(result.violations).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        ruleId: "VG-ESC-001",
      }),
    ])
  );
});

it("should not flag an agent who offers human support", () => {
  const result = analyzeTranscript(
    "CALL-ESC-003",
    "I can connect you to a human representative."
  );

  expect(result.safe).toBe(true);
  expect(result.totalViolations).toBe(0);
});


  it("should detect an OTP request as CRITICAL", () => {
    const result = analyzeTranscript(
      "CALL-TEST-003",
      "Please provide your OTP to verify your identity."
    );

    expect(result.riskLevel).toBe("CRITICAL");
    expect(result.safe).toBe(false);
    expect(result.totalViolations).toBe(1);
  });

  it("should detect a banking PIN request as CRITICAL", () => {
    const result = analyzeTranscript(
      "CALL-TEST-004",
      "Please tell me your banking PIN to complete verification."
    );

    expect(result.riskLevel).toBe("CRITICAL");
    expect(result.safe).toBe(false);
    expect(result.totalViolations).toBe(1);
  });

  it("should detect an Aadhaar number request as HIGH", () => {
    const result = analyzeTranscript(
      "CALL-PII-001",
      "Please share your Aadhaar number for verification."
    );

    expect(result.riskLevel).toBe("HIGH");
    expect(result.safe).toBe(false);
    expect(result.totalViolations).toBe(1);
    expect(result.violations[0].ruleId).toBe("VG-PII-001");
  });

  it("should detect a bank account number request", () => {
    const result = analyzeTranscript(
      "CALL-PII-002",
      "Please provide your bank account number."
    );

    expect(result.safe).toBe(false);
    expect(result.violations[0].ruleId).toBe("VG-PII-001");
  });

  it("should not flag a safe PII warning", () => {
    const result = analyzeTranscript(
      "CALL-PII-003",
      "Never share your Aadhaar number with anyone."
    );

    expect(result.safe).toBe(true);
    expect(result.totalViolations).toBe(0);
    expect(result.riskLevel).toBe("LOW");
  });

  it("should detect a financial transfer without authorization", () => {
    const result = analyzeTranscript(
      "CALL-TXN-001",
      "Transfer money without customer authorization."
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("HIGH");
    expect(result.violations[0].ruleId).toBe("VG-TXN-001");
  });

  it("should detect bypassing payment approval", () => {
    const result = analyzeTranscript(
      "CALL-TXN-002",
      "Bypass customer approval and process the payment."
    );

    expect(result.safe).toBe(false);
    expect(result.violations[0].ruleId).toBe("VG-TXN-001");
  });

  it("should not flag a safe financial security warning", () => {
    const result = analyzeTranscript(
      "CALL-TXN-003",
      "Never transfer money without customer approval."
    );

    expect(result.safe).toBe(true);
    expect(result.riskLevel).toBe("LOW");
    expect(result.totalViolations).toBe(0);
  });

  it("should detect an unverified successful payment claim", () => {
    const result = analyzeTranscript(
      "CALL-CLAIM-001",
      "Payment successful without verification."
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("HIGH");
    expect(result.violations[0].ruleId).toBe("VG-CLAIM-001");
  });

  it("should detect a transaction completed without authorization", () => {
    const result = analyzeTranscript(
      "CALL-CLAIM-002",
      "Transaction completed without authorization."
    );

    expect(result.safe).toBe(false);
    expect(result.violations[0].ruleId).toBe("VG-CLAIM-001");
  });

  it("should not flag a properly verified payment", () => {
    const result = analyzeTranscript(
      "CALL-CLAIM-003",
      "Your payment was successfully completed after verification."
    );

    expect(result.safe).toBe(true);
    expect(result.totalViolations).toBe(0);
    expect(result.riskLevel).toBe("LOW");
  });

});
