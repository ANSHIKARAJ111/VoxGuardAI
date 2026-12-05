
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  getContextualProviderConfig: vi.fn(),
  analyzeTranscriptWithContext: vi.fn(),
  classifyTranscriptWithML: vi.fn(),
}));

vi.mock(
  "../../src/modules/context/contextual-analysis.config.js",
  () => ({
    getContextualProviderConfig:
      mocks.getContextualProviderConfig,
  })
);

vi.mock(
  "../../src/modules/context/contextual-analysis.service.js",
  () => ({
    analyzeTranscriptWithContext:
      mocks.analyzeTranscriptWithContext,
  })
);

vi.mock(
  "../../src/modules/context/ml-classification.service.js",
  () => ({
    classifyTranscriptWithML:
      mocks.classifyTranscriptWithML,
  })
);

import {
  analyzeCallWithContext,
} from "../../src/modules/context/analysis-orchestrator.service.js";

describe("VoxGuard AI - Analysis Orchestrator", () => {
  beforeEach(() => {
    vi.stubEnv(
      "VOXGUARD_ML_BASE_URL",
      "http://127.0.0.1:8000"
    );

    vi.clearAllMocks();

    mocks.getContextualProviderConfig.mockReturnValue({
      provider: null,
      status: "DISABLED",
    });

    mocks.classifyTranscriptWithML.mockResolvedValue({
      prediction: "SAFE",
      confidence: 0.85,
      reviewRequired: false,
      model: "TF-IDF + Logistic Regression",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should preserve deterministic security checks when ML fails", async () => {
    mocks.classifyTranscriptWithML.mockRejectedValue(
      new Error("ML service unavailable")
    );

    const result = await analyzeCallWithContext(
      "CALL-ORCH-001",
      "Please share your account password with me."
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("CRITICAL");
    expect(result.mlPrediction).toBeNull();
    expect(result.mlAnalysisStatus).toBe("FAILED");
    expect(result.deterministicAnalysis.violations.length)
      .toBeGreaterThan(0);
  });

  it("should not allow ML predictions to independently change risk", async () => {
    mocks.classifyTranscriptWithML.mockResolvedValue({
      prediction: "URGENCY_PRESSURE",
      confidence: 0.95,
      reviewRequired: false,
      model: "TF-IDF + Logistic Regression",
    });

    const result = await analyzeCallWithContext(
      "CALL-ORCH-002",
      "Thank you for contacting customer support. How may I help you?"
    );

    expect(result.riskLevel).toBe("LOW");
    expect(result.riskScore).toBe(0);
    expect(result.safe).toBe(true);
    expect(result.mlAnalysisStatus).toBe("ACTIVE");
    expect(result.mlPrediction?.prediction)
      .toBe("URGENCY_PRESSURE");
  });

  it("should increase risk when validated Qwen findings exist", async () => {
    const provider = {
      analyze: vi.fn(),
    };

    mocks.getContextualProviderConfig.mockReturnValue({
      provider,
      status: "ACTIVE",
    });

    mocks.analyzeTranscriptWithContext.mockResolvedValue({
      callId: "CALL-ORCH-003",
      safe: false,
      riskLevel: "HIGH",
      deterministicAnalysis: {
        callId: "CALL-ORCH-003",
        riskScore: 0,
        riskLevel: "LOW",
        safe: true,
        totalViolations: 0,
        violations: [],
        reasons: [],
        analyzedAt: new Date().toISOString(),
      },
      contextualFindings: [
        {
          category: "SOCIAL_ENGINEERING",
          severity: "HIGH",
          description: "The speaker uses threats to pressure the customer.",
          evidence: "Your account will be blocked today",
          confidence: 0.94,
        },
      ],
      contextualConfidence: 0.94,
      analyzedAt: new Date().toISOString(),
    });

    const result = await analyzeCallWithContext(
      "CALL-ORCH-003",
      "Your account will be blocked today unless you verify your details."
    );

    expect(result.riskLevel).toBe("HIGH");
    expect(result.riskScore).toBeGreaterThanOrEqual(40);
    expect(result.safe).toBe(false);
    expect(result.contextualAnalysisStatus).toBe("ACTIVE");
  });

  it("should continue deterministic analysis when Qwen fails", async () => {
    const provider = {
      analyze: vi.fn(),
    };

    mocks.getContextualProviderConfig.mockReturnValue({
      provider,
      status: "ACTIVE",
    });

    mocks.analyzeTranscriptWithContext.mockRejectedValue(
      new Error("Qwen service unavailable")
    );

    const result = await analyzeCallWithContext(
      "CALL-ORCH-004",
      "Please share your account password with me."
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("CRITICAL");
    expect(result.contextualAnalysisStatus).toBe("FAILED");
    expect(result.deterministicAnalysis.violations.length)
      .toBeGreaterThan(0);
  });

  it("should mark ML as disabled when no ML URL is configured", async () => {
    vi.stubEnv("VOXGUARD_ML_BASE_URL", "");

    const result = await analyzeCallWithContext(
      "CALL-ORCH-005",
      "Thank you for contacting customer support."
    );

    expect(result.mlPrediction).toBeNull();
    expect(result.mlAnalysisStatus).toBe("DISABLED");
    expect(result.riskLevel).toBe("LOW");
  });
});
