/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared TypeScript types and interfaces for Sphara.
 */

export type ModalityType = 'screenshot' | 'video' | 'audio' | 'text';

export type RiskLevelType = 'HIGH RISK SCAM' | 'SUSPICIOUS' | 'LIKELY SAFE';

export interface SecurityAuditResult {
  originalLength: number;
  sanitizedText: string;
  sanitized: boolean;
  sqlInjectionDetected: boolean;
  xssDetected: boolean;
  blockedPatterns: string[];
  sanitizationNote: string;
}

export interface FileValidationResult {
  valid: boolean;
  sanitizedFileName: string;
  error?: string;
  blockedReason?: string;
}

export interface ForensicVerdict {
  riskLevel: RiskLevelType;
  confidenceScore: number;
  scamType: string;
  deepfakeSignals: string[];
  calmAdvice: string[];
  guardianMessage: string;
  securityAudit?: SecurityAuditResult;
}

export interface UploadedFileState {
  fileName: string;
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  sizeBytes: number;
}

export interface GeneratedSampleMedia extends UploadedFileState {
  contextText: string;
}

export interface ScamScenarioCardItem {
  id: 'digital-arrest-cbi' | 'ai-voice-clone-family' | 'fake-kyc-celebrity-deepfake';
  number: string;
  title: string;
  category: string;
  modality: ModalityType;
  modalityLabel: string;
  description: string;
  warningSigns: string[];
}

export interface OfficialCyberContact {
  badge: string;
  organization: string;
  numberOrContact: string;
  isPhone: boolean;
  email?: string;
  websiteUrl: string;
  websiteLabel: string;
  description: string;
}
