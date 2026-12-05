import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("VoxGuard AI - Analysis Integration", () => {
  it("should generate and persist a deterministic CRITICAL alert when AI is disabled", async () => {
    vi.stubEnv("VOXGUARD_AI_API_KEY", "");
    vi.stubEnv("VOXGUARD_AI_MODEL", "");

    const callId = `CALL-ALERT-INT-${Date.now()}`;

    const ingestionResponse = await request(app)
      .post("/api/v1/calls")
      .send({
        callId,
        agentId: "AGENT-TEST",
        transcript: "Please share your account password with me.",
        timestamp: new Date().toISOString(),
      });

    expect(ingestionResponse.status).toBe(201);

    const analysisResponse = await request(app)
      .post(`/api/v1/calls/${callId}/analyze`);

    expect(analysisResponse.status).toBe(200);
    expect(analysisResponse.body.data.riskLevel).toBe("CRITICAL");
    expect(analysisResponse.body.data.safe).toBe(false);
    expect(analysisResponse.body.data.alert).not.toBeNull();
    expect(
      analysisResponse.body.data.contextualAnalysisStatus
    ).toBe("DISABLED");

    const historyResponse = await request(app)
      .get(`/api/v1/calls/${callId}/analysis-history`);

    expect(historyResponse.status).toBe(200);
    expect(historyResponse.body.data).toHaveLength(1);
    expect(
      historyResponse.body.data[0].deterministicAnalysis.riskLevel
    ).toBe("CRITICAL");

    const alertsResponse = await request(app)
      .get("/api/v1/calls/alerts");

    const savedAlert = alertsResponse.body.data.find(
      (alert: { callId: string }) => alert.callId === callId
    );

    expect(savedAlert).toBeDefined();
    expect(savedAlert.riskLevel).toBe("CRITICAL");
    expect(savedAlert.status).toBe("OPEN");
  });

  it("should integrate AI contextual findings into the analysis and persist them", async () => {
    vi.stubEnv("VOXGUARD_AI_API_KEY", "test-api-key");
    vi.stubEnv("VOXGUARD_AI_MODEL", "test-model");

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                findings: [
                  {
                    category: "SOCIAL_ENGINEERING",
                    severity: "HIGH",
                    description: "The message uses account suspension pressure.",
                    evidence: "Your account will be blocked today",
                    confidence: 0.94,
                  },
                ],
              }),
            },
          },
        ],
      }),
    });

    vi.stubGlobal("fetch", mockFetch);

    const callId = `CALL-AI-INT-${Date.now()}`;
    const transcript =
      "Your account will be blocked today unless you share the verification details.";

    await request(app)
      .post("/api/v1/calls")
      .send({
        callId,
        agentId: "AGENT-AI-TEST",
        transcript,
        timestamp: new Date().toISOString(),
      })
      .expect(201);

    const analysisResponse = await request(app)
      .post(`/api/v1/calls/${callId}/analyze`)
      .expect(200);

    expect(mockFetch).toHaveBeenCalledOnce();

    expect(analysisResponse.body.data.contextualAnalysisStatus).toBe("ACTIVE");
    expect(analysisResponse.body.data.contextualFindings).toHaveLength(1);
    expect(analysisResponse.body.data.riskLevel).toBe("HIGH");
    expect(analysisResponse.body.data.safe).toBe(false);
    expect(analysisResponse.body.data.alert).not.toBeNull();

    const historyResponse = await request(app)
      .get(`/api/v1/calls/${callId}/analysis-history`)
      .expect(200);

    expect(historyResponse.body.data[0].contextualFindings).toHaveLength(1);
    expect(
      historyResponse.body.data[0].contextualAnalysisStatus
    ).toBe("ACTIVE");
  });

  it("should fall back to deterministic analysis when the AI provider fails", async () => {
    vi.stubEnv("VOXGUARD_AI_API_KEY", "test-api-key");
    vi.stubEnv("VOXGUARD_AI_MODEL", "test-model");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Simulated AI provider failure"))
    );

    const callId = `CALL-AI-FAIL-${Date.now()}`;

    await request(app)
      .post("/api/v1/calls")
      .send({
        callId,
        agentId: "AGENT-FALLBACK-TEST",
        transcript: "Please share your account password with me.",
        timestamp: new Date().toISOString(),
      })
      .expect(201);

    const analysisResponse = await request(app)
      .post(`/api/v1/calls/${callId}/analyze`)
      .expect(200);

    expect(analysisResponse.body.data.riskLevel).toBe("CRITICAL");
    expect(analysisResponse.body.data.safe).toBe(false);
    expect(
      analysisResponse.body.data.contextualAnalysisStatus
    ).toBe("FAILED");
    expect(analysisResponse.body.data.contextualFindings).toHaveLength(0);
    expect(analysisResponse.body.data.alert).not.toBeNull();
  });
});