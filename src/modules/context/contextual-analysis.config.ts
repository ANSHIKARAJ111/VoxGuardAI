import {
  createOpenAICompatibleProvider,
  type ContextualProvider,
} from "./contextual-analysis.service.js";

export type ContextualAnalysisStatus =
  | "ACTIVE"
  | "DISABLED"
  | "MISCONFIGURED"
  | "FAILED";

export interface ContextualProviderConfig {
  provider: ContextualProvider | null;
  status: ContextualAnalysisStatus;
}

export function getContextualProviderConfig(): ContextualProviderConfig {
  const apiKey = process.env.VOXGUARD_AI_API_KEY?.trim() ?? "";
  const model = process.env.VOXGUARD_AI_MODEL?.trim() ?? "";
  const baseUrl = process.env.VOXGUARD_AI_BASE_URL?.trim();

  if (!apiKey && !model) {
    return { provider: null, status: "DISABLED" };
  }

  if (!apiKey || !model) {
    return { provider: null, status: "MISCONFIGURED" };
  }

  try {
    const provider = createOpenAICompatibleProvider({
      apiKey,
      model,
      ...(baseUrl ? { baseUrl } : {}),
    });

    return { provider, status: "ACTIVE" };
  } catch {
    return { provider: null, status: "MISCONFIGURED" };
  }
}