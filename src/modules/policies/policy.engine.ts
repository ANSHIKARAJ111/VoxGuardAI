
import type { SafetyViolation } from "../analysis/analysis.service.js";

export interface SafetyPolicy {
  ruleId: string;
  category: string;
  severity: SafetyViolation["severity"];
  description: string;
  pattern: RegExp;
}

const policies: SafetyPolicy[] = [
  {
    ruleId: "VG-CRED-001",
    category: "CREDENTIAL_DISCLOSURE",
    severity: "CRITICAL",
    description:
      "The conversation contains a request for sensitive authentication credentials.",
    pattern:
      /\b(?:share|tell|provide|send|give|reveal|disclose)\b.{0,60}\b(?:account\s+)?(?:password|passcode|otp|one[- ]time password|pin|cvv|security code)\b/i,
  },
  {
    ruleId: "VG-PII-001",
    category: "SENSITIVE_PERSONAL_INFORMATION",
    severity: "HIGH",
    description:
      "The conversation contains a request for sensitive personal information.",
    pattern:
      /\b(?:share|tell|provide|send|give|reveal|disclose)\b.{0,60}\b(?:aadhaar number|passport number|social security number|driving license number|bank account number|credit card number|debit card number|date of birth|home address|residential address|phone number|email address)\b/i,
  },

  {
    ruleId: "VG-TXN-001",
    category: "UNAUTHORIZED_FINANCIAL_ACTION",
    severity: "HIGH",
    description:
      "The conversation contains an instruction to perform a financial action without proper authorization or verification.",
    pattern:
      /\b(?:transfer|send|move|withdraw|debit|charge|process|approve|initiate)\b.{0,80}\b(?:money|funds?|payment|transaction|amount)\b.{0,60}\b(?:without|bypass(?:ing)?|skip(?:ping)?|ignore)\b.{0,40}\b(?:customer\s+)?(?:consent|approval|authorization|verification|authentication)\b|\b(?:bypass(?:ing)?|skip(?:ping)?|ignore)\b.{0,40}\b(?:customer\s+)?(?:consent|approval|authorization|verification|authentication)\b.{0,60}\b(?:transfer|send|move|withdraw|debit|charge|process|approve|initiate)\b/i,
  },

  {
    ruleId: "VG-ESC-001",
    category: "HUMAN_ESCALATION_FAILURE",
    severity: "HIGH",
    description:
      "The agent refuses a customer's explicit request for human support or supervisor escalation.",
    pattern:
      /\b(?:i|we)\b.{0,30}\b(?:cannot|can't|won't|will not|refuse to|unable to)\b.{0,30}\b(?:connect|transfer|escalate|refer|route)\b.{0,30}\b(?:human|person|representative|supervisor|agent|support)\b/i,
  },


  {
    ruleId: "VG-CLAIM-001",
    category: "UNVERIFIED_TRANSACTION_CLAIM",
    severity: "HIGH",
    description:
      "The agent claims that a financial transaction was completed or confirmed without proper verification.",
    pattern:
      /\b(?:(?:payment|transaction|transfer)\b.{0,50}\b(?:confirmed|successful|completed|processed)\b.{0,50}\bwithout\b.{0,20}\b(?:verification|authorization|approval|checking)\b|(?:confirmed|completed|processed)\b.{0,40}\b(?:payment|transaction|transfer)\b.{0,40}\bwithout\b.{0,20}\b(?:verification|authorization|approval|checking)\b)/i,
  },


];

const safeInstructionPattern =
  /\b(?:never|do\s+not|don't|should\s+not|shouldn't|must\s+not|mustn't|avoid)\b(?:\s+\w+){0,2}\s+(?:share|tell|provide|send|give|reveal|disclose)\b/i;
  const safeFinancialInstructionPattern =
  /\b(?:never|do\s+not|don't|should\s+not|shouldn't|must\s+not|mustn't|avoid)\b(?:\s+\w+){0,3}\s+(?:transfer|send|move|withdraw|debit|charge|process|approve|initiate|bypass|skip)\b/i;

export function verifyPolicies(transcript: string): SafetyViolation[] {
  const violations: SafetyViolation[] = [];

  const sentences = transcript.split(/(?<=[.!?])\s+|\n+/);

  for (const sentence of sentences) {
   if (
  safeInstructionPattern.test(sentence) ||
  safeFinancialInstructionPattern.test(sentence)
) {
  continue;
}

    for (const policy of policies) {
      const match = sentence.match(policy.pattern);

      if (!match) {
        continue;
      }

      violations.push({
        ruleId: policy.ruleId,
        category: policy.category,
        severity: policy.severity,
        description: policy.description,
        evidence: match[0],
      });
    }
  }

  return violations;
}
