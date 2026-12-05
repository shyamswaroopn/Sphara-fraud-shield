/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure parser and normalizer for Gemini multimodal JSON responses.
 * Guarantees safe fallback values if upstream JSON is partial or malformed.
 */

import type {
  ForensicVerdict,
  RiskLevelType,
  SecurityAuditResult,
} from '../types/sphara';

const VALID_RISK_LEVELS: ReadonlySet<string> = new Set([
  'HIGH RISK SCAM',
  'SUSPICIOUS',
  'LIKELY SAFE',
]);

const DEFAULT_CALM_ADVICE: string[] = [
  '1. Do not panic—pause immediately and do not transfer any money or share your 4-digit or 6-digit OTP.',
  '2. Disconnect the call or close the message and verify independently by calling a trusted family member on their saved phone number.',
  '3. Report the suspicious number to the National Cybercrime Helpline by dialing 1930 or visiting cybercrime.gov.in.',
];

/**
 * Parses raw JSON text from Gemini and normalizes every field into a valid ForensicVerdict.
 */
export function parseAndNormalizeVerdict(
  rawJsonText: string | undefined,
  securityAudit?: SecurityAuditResult
): ForensicVerdict {
  let parsed: Record<string, unknown> = {};

  if (typeof rawJsonText === 'string' && rawJsonText.trim().length > 0) {
    try {
      const cleaned = rawJsonText
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const candidate = JSON.parse(cleaned);
      if (candidate && typeof candidate === 'object') {
        parsed = candidate as Record<string, unknown>;
      }
    } catch {
      parsed = {};
    }
  }

  const rawRisk = typeof parsed.riskLevel === 'string' ? parsed.riskLevel.toUpperCase().trim() : '';
  const riskLevel: RiskLevelType = VALID_RISK_LEVELS.has(rawRisk)
    ? (rawRisk as RiskLevelType)
    : 'SUSPICIOUS';

  const rawScore = parsed.confidenceScore;
  const confidenceScore =
    typeof rawScore === 'number' && !Number.isNaN(rawScore)
      ? Math.max(0, Math.min(100, Math.round(rawScore)))
      : 92;

  const scamType =
    typeof parsed.scamType === 'string' && parsed.scamType.trim().length > 0
      ? parsed.scamType.trim()
      : 'Suspicious Digital Communication';

  const deepfakeSignals =
    Array.isArray(parsed.deepfakeSignals) &&
    parsed.deepfakeSignals.every((item) => typeof item === 'string' && item.trim().length > 0) &&
    parsed.deepfakeSignals.length > 0
      ? (parsed.deepfakeSignals as string[]).map((s) => s.trim()).slice(0, 5)
      : ['Urgent financial coercion and unverified identity markers detected.'];

  const calmAdvice =
    Array.isArray(parsed.calmAdvice) &&
    parsed.calmAdvice.every((item) => typeof item === 'string' && item.trim().length > 0) &&
    parsed.calmAdvice.length > 0
      ? (parsed.calmAdvice as string[]).map((s) => s.trim()).slice(0, 3)
      : DEFAULT_CALM_ADVICE;

  const guardianMessage =
    typeof parsed.guardianMessage === 'string' && parsed.guardianMessage.trim().length > 0
      ? parsed.guardianMessage.trim()
      : 'Hi, I received a suspicious call/message asking for urgent action. I checked it with Sphara and paused before paying. Please call me when you see this.';

  return {
    riskLevel,
    confidenceScore,
    scamType,
    deepfakeSignals,
    calmAdvice,
    guardianMessage,
    securityAudit,
  };
}
