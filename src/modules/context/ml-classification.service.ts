
export type MLCategory =
  | "IMPERSONATION"
  | "MANIPULATION"
  | "POLICY_EVASION"
  | "SAFE"
  | "SOCIAL_ENGINEERING"
  | "URGENCY_PRESSURE";

export interface MLClassificationResult {
  prediction: MLCategory;
  confidence: number;
  reviewRequired: boolean;
  model: string;
}

const ALLOWED_CATEGORIES: MLCategory[] = [
  "IMPERSONATION",
  "MANIPULATION",
  "POLICY_EVASION",
  "SAFE",
  "SOCIAL_ENGINEERING",
  "URGENCY_PRESSURE",
];

export async function classifyTranscriptWithML(
  transcript: string
): Promise<MLClassificationResult> {
  const configuredUrl =
    process.env.VOXGUARD_ML_BASE_URL?.trim();

  if (!configuredUrl) {
    throw new Error("ML service URL is not configured.");
  }

  const baseUrl = configuredUrl.replace(/\/+$/, "");

  const response = await fetch(`${baseUrl}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: transcript }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(
      `ML service returned HTTP ${response.status}.`
    );
  }

  const data: unknown = await response.json();

  if (
    typeof data !== "object" ||
    data === null ||
    !("prediction" in data) ||
    !("confidence" in data)
  ) {
    throw new Error("Invalid ML service response.");
  }

  const result = data as {
    prediction: unknown;
    confidence: unknown;
    review_required?: unknown;
    model?: unknown;
  };

  if (
    typeof result.prediction !== "string" ||
    !ALLOWED_CATEGORIES.includes(
      result.prediction as MLCategory
    )
  ) {
    throw new Error("Unknown ML prediction category.");
  }

  if (
    typeof result.confidence !== "number" ||
    !Number.isFinite(result.confidence) ||
    result.confidence < 0 ||
    result.confidence > 1
  ) {
    throw new Error("Invalid ML confidence value.");
  }

  return {
    prediction: result.prediction as MLCategory,
    confidence: result.confidence,
    reviewRequired:
      typeof result.review_required === "boolean"
        ? result.review_required
        : result.confidence < 0.6,
    model:
      typeof result.model === "string"
        ? result.model
        : "Unknown ML model",
  };
}
