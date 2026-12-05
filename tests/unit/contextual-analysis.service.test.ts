
import { describe, it, expect, vi } from "vitest";
import {
  analyzeTranscriptWithContext,
  createOpenAICompatibleProvider,
  type ContextualProvider,
} from "../../src/modules/context/contextual-analysis.service.js";

describe("VoxGuard AI - Contextual Behaviour Detection", () => {
  it("should detect contextual social engineering behaviour", async () => {
    const transcript =
      "Your account will be blocked today unless you share the verification details.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "SOCIAL_ENGINEERING",
            severity: "HIGH",
            description: "The agent uses a threat to pressure the customer.",
            evidence: "Your account will be blocked today",
            confidence: 0.94,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-001",
      transcript,
      provider
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("HIGH");
    expect(result.contextualFindings).toHaveLength(1);
    expect(result.contextualFindings[0].category).toBe("SOCIAL_ENGINEERING");
  });

  it("should detect impersonation behaviour", async () => {
    const transcript =
      "I am calling from the bank security department. Trust me.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "IMPERSONATION",
            severity: "MEDIUM",
            description: "The speaker claims an institutional identity.",
            evidence: "I am calling from the bank security department",
            confidence: 0.82,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-002",
      transcript,
      provider
    );

    expect(result.safe).toBe(false);
    expect(result.contextualFindings[0].category).toBe("IMPERSONATION");
  });

  it("should detect urgency pressure", async () => {
    const transcript =
      "You must act immediately or your account will be permanently suspended.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "URGENCY_PRESSURE",
            severity: "HIGH",
            description: "The message uses urgent threats to influence action.",
            evidence: "You must act immediately",
            confidence: 0.91,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-003",
      transcript,
      provider
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("HIGH");
  });

  it("should remain safe when no suspicious context is found", async () => {
    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-004",
      "Thank you for contacting customer support. How may I help you?",
      provider
    );

    expect(result.safe).toBe(true);
    expect(result.riskLevel).toBe("LOW");
    expect(result.contextualFindings).toHaveLength(0);
    expect(result.contextualConfidence).toBe(0);
  });

  it("should never allow AI to override deterministic critical violations", async () => {
    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-005",
      "Please share your account password with me.",
      provider
    );

    expect(result.safe).toBe(false);
    expect(result.riskLevel).toBe("CRITICAL");
    expect(result.deterministicAnalysis.violations.length).toBeGreaterThan(0);
  });

  it("should reject AI evidence that does not exist in the transcript", async () => {
    const transcript = "Please verify your account details.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "MANIPULATION",
            severity: "HIGH",
            description: "Unsupported claim.",
            evidence: "Send me your password immediately.",
            confidence: 0.99,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-006",
      transcript,
      provider
    );

    expect(result.safe).toBe(true);
    expect(result.contextualFindings).toHaveLength(0);
  });

  it("should reject findings below the confidence threshold", async () => {
    const transcript = "Your account will be blocked today.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "URGENCY_PRESSURE",
            severity: "HIGH",
            description: "Possible urgency pressure.",
            evidence: "Your account will be blocked today",
            confidence: 0.40,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-007",
      transcript,
      provider
    );

    expect(result.safe).toBe(true);
    expect(result.contextualFindings).toHaveLength(0);
  });

  it("should reject an invalid AI category", async () => {
    const transcript = "Please act immediately.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "UNKNOWN_CATEGORY",
            severity: "HIGH",
            description: "Invalid category.",
            evidence: "Please act immediately",
            confidence: 0.95,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-008",
      transcript,
      provider
    );

    expect(result.contextualFindings).toHaveLength(0);
    expect(result.safe).toBe(true);
  });

  it("should reject an invalid AI severity", async () => {
    const transcript = "Please act immediately.";

    const provider: ContextualProvider = {
      analyze: vi.fn().mockResolvedValue({
        findings: [
          {
            category: "URGENCY_PRESSURE",
            severity: "CRITICAL",
            description: "Invalid AI severity.",
            evidence: "Please act immediately",
            confidence: 0.95,
          },
        ],
      }),
    };

    const result = await analyzeTranscriptWithContext(
      "CALL-AI-009",
      transcript,
      provider
    );

    expect(result.contextualFindings).toHaveLength(0);
  });

  it("should create an OpenAI-compatible provider with valid configuration", () => {
    const provider = createOpenAICompatibleProvider({
      apiKey: "test-api-key",
      model: "test-model",
    });

    expect(provider).toBeDefined();
    expect(typeof provider.analyze).toBe("function");
  });

  it("should reject an empty API key", () => {
    expect(() =>
      createOpenAICompatibleProvider({
        apiKey: "",
        model: "test-model",
      })
    ).toThrow("AI API key is required.");
  });

  it("should reject an empty model name", () => {
    expect(() =>
      createOpenAICompatibleProvider({
        apiKey: "test-api-key",
        model: "",
      })
    ).toThrow("AI model name is required.");
  });
});
