
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  classifyTranscriptWithML,
} from "../../src/modules/context/ml-classification.service.js";

describe("VoxGuard AI - ML Classification Service", () => {
  beforeEach(() => {
    vi.stubEnv(
      "VOXGUARD_ML_BASE_URL",
      "http://127.0.0.1:8000"
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("should return a valid ML prediction", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        prediction: "URGENCY_PRESSURE",
        confidence: 0.85,
        review_required: false,
        model: "TF-IDF + Logistic Regression",
      }),
    });

    vi.stubGlobal("fetch", mockFetch);

    const result = await classifyTranscriptWithML(
      "Your account will be blocked immediately."
    );

    expect(result.prediction).toBe("URGENCY_PRESSURE");
    expect(result.confidence).toBe(0.85);
    expect(result.reviewRequired).toBe(false);
    expect(mockFetch).toHaveBeenCalledOnce();
  });

  it("should flag low-confidence predictions for review", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          prediction: "SAFE",
          confidence: 0.33,
          review_required: true,
          model: "TF-IDF + Logistic Regression",
        }),
      })
    );

    const result = await classifyTranscriptWithML(
      "Could you explain my payment status?"
    );

    expect(result.prediction).toBe("SAFE");
    expect(result.reviewRequired).toBe(true);
  });

  it("should reject requests when ML URL is missing", async () => {
    vi.stubEnv("VOXGUARD_ML_BASE_URL", "");

    await expect(
      classifyTranscriptWithML("Test transcript")
    ).rejects.toThrow("ML service URL is not configured.");
  });

  it("should handle an unavailable ML service", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
      })
    );

    await expect(
      classifyTranscriptWithML("Test transcript")
    ).rejects.toThrow("ML service returned HTTP 503.");
  });

  it("should reject an unknown prediction category", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          prediction: "UNKNOWN_CATEGORY",
          confidence: 0.90,
        }),
      })
    );

    await expect(
      classifyTranscriptWithML("Test transcript")
    ).rejects.toThrow("Unknown ML prediction category.");
  });

  it("should reject invalid confidence values", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          prediction: "SAFE",
          confidence: 1.5,
        }),
      })
    );

    await expect(
      classifyTranscriptWithML("Test transcript")
    ).rejects.toThrow("Invalid ML confidence value.");
  });
});
