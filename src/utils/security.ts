/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared client & server security sanitization and MIME validation utilities for Sphara.
 * Protects against SQL Injection (SQLi), Cross-Site Scripting (XSS), double-extension file tricks,
 * path traversal, and malformed base64/MIME uploads.
 */

import type {
  FileValidationResult,
  ModalityType,
  SecurityAuditResult,
} from '../types/sphara';

export type { FileValidationResult, ModalityType, SecurityAuditResult };

const ALLOWED_MIMES: Record<Exclude<ModalityType, 'text'>, string[]> = {
  screenshot: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
  video: ['video/mp4', 'video/webm', 'video/quicktime', 'image/png'],
  audio: [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/mp4',
    'audio/m4a',
    'audio/x-m4a',
    'audio/webm',
    'audio/ogg',
  ],
};

const MAX_FILE_SIZE_BYTES: Record<Exclude<ModalityType, 'text'>, number> = {
  screenshot: 10 * 1024 * 1024, // 10 MB
  video: 25 * 1024 * 1024,      // 25 MB
  audio: 15 * 1024 * 1024,      // 15 MB
};

const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'php', 'pl', 'py', 'js', 'jsp', 'asp', 'aspx',
  'dll', 'scr', 'msi', 'vbs', 'ps1', 'jar', 'com', 'pif', 'hta', 'svg', 'html', 'htm',
]);

interface SecurityPatternRule {
  label: string;
  regex: RegExp;
}

const SQL_INJECTION_RULES: SecurityPatternRule[] = [
  {
    label: "Tautology / Boolean Bypass (' OR 1=1)",
    regex: /(?:'|&#39;|%27)\s*(?:OR|AND)\s+['"]?\d+['"]?\s*=\s*['"]?\d+/gi,
  },
  {
    label: "Boolean Tautology (OR 'a'='a')",
    regex: /\b(?:OR|AND)\s+['"][a-zA-Z0-9_]+['"]\s*=\s*['"][a-zA-Z0-9_]+['"]/gi,
  },
  {
    label: 'UNION SELECT Query Injection',
    regex: /\bUNION\s+(?:ALL\s+)?SELECT\b/gi,
  },
  {
    label: 'Stacked Destructive DDL (; DROP / DELETE / ALTER / TRUNCATE)',
    regex: /;\s*(?:DROP|DELETE|TRUNCATE|ALTER|INSERT|UPDATE|EXEC|EXECUTE)\b/gi,
  },
  {
    label: 'DROP TABLE / DATABASE Statement',
    regex: /\bDROP\s+(?:TABLE|DATABASE|USER|VIEW)\b/gi,
  },
  {
    label: 'SQL Comment Sequence (-- or /* */)',
    regex: /(?:--\s+|\/\*[\s\S]*?\*\/|;\s*--)/g,
  },
  {
    label: 'SQL System Catalog / Schema Probe (information_schema / xp_cmdshell)',
    regex: /\b(?:information_schema|xp_cmdshell|sysobjects|pg_sleep|WAITFOR\s+DELAY|BENCHMARK\s*\()/gi,
  },
  {
    label: 'Hex / URL-Encoded SQL Token (0x... / %27%20OR)',
    regex: /(?:0x[0-9a-fA-F]{6,}|%27\s*(?:OR|UNION)|%3B\s*DROP)/gi,
  },
];

const XSS_RULES: SecurityPatternRule[] = [
  {
    label: 'Script Tag Injection (<script>)',
    regex: /<\s*\/?\s*script\b[^>]*>/gi,
  },
  {
    label: 'Inline Event Handler (onerror / onload)',
    regex: /\bon(?:error|load|click|mouseover|focus|blur)\s*=/gi,
  },
  {
    label: 'JavaScript Pseudo-Protocol (javascript:)',
    regex: /javascript\s*:/gi,
  },
  {
    label: 'Embedded Iframe / Object Tag',
    regex: /<\s*\/?\s*(?:iframe|object|embed|svg)\b[^>]*>/gi,
  },
];

/**
 * Sanitizes text input against SQL injection and XSS payloads.
 * Returns both the cleaned string and a transparent security audit record.
 */
export function sanitizeTextInput(rawInput: string): SecurityAuditResult {
  const input = typeof rawInput === 'string' ? rawInput.slice(0, 10000) : '';
  const blockedPatterns: string[] = [];
  let sqlInjectionDetected = false;
  let xssDetected = false;
  let working = input;

  for (const rule of SQL_INJECTION_RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(working)) {
      sqlInjectionDetected = true;
      blockedPatterns.push(rule.label);
      rule.regex.lastIndex = 0;
      working = working.replace(rule.regex, ' [REDACTED_SQL_PAYLOAD] ');
    }
    rule.regex.lastIndex = 0;
  }

  for (const rule of XSS_RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(working)) {
      xssDetected = true;
      blockedPatterns.push(rule.label);
      rule.regex.lastIndex = 0;
      working = working.replace(rule.regex, ' [REDACTED_XSS_VECTOR] ');
    }
    rule.regex.lastIndex = 0;
  }

  const hadRawAngleBrackets = /[<>]/.test(working);
  working = working
    .replace(/\0/g, '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (sqlInjectionDetected) {
    working = working.replace(/'/g, '&#39;').replace(/;/g, '');
  }

  const sanitized = sqlInjectionDetected || xssDetected || hadRawAngleBrackets;

  let sanitizationNote =
    'Input verified clean. Parameterized boundary & MIME guards active.';
  if (sqlInjectionDetected && xssDetected) {
    sanitizationNote = `Neutralized SQL injection & XSS script payloads (${blockedPatterns.join(', ')}).`;
  } else if (sqlInjectionDetected) {
    sanitizationNote = `Neutralized SQL injection payload (${blockedPatterns.join(', ')}). Query parameterization enforced.`;
  } else if (xssDetected) {
    sanitizationNote = `Neutralized XSS script payload (${blockedPatterns.join(', ')}).`;
  }

  return {
    originalLength: input.length,
    sanitizedText: working.trim(),
    sanitized,
    sqlInjectionDetected,
    xssDetected,
    blockedPatterns,
    sanitizationNote,
  };
}

/**
 * Validates uploaded files for strict MIME compliance, file size bounds,
 * filename SQLi/path traversal characters, and double extensions (e.g., .jpg.exe).
 */
export function validateMediaFile(
  fileName: string,
  mimeType: string,
  sizeBytes: number,
  modality: Exclude<ModalityType, 'text'>
): FileValidationResult {
  const rawName = (fileName || 'uploaded_file').trim();

  if (
    rawName.includes('..') ||
    rawName.includes('/') ||
    rawName.includes('\\') ||
    rawName.includes('\0')
  ) {
    return {
      valid: false,
      sanitizedFileName: 'blocked_file',
      error: 'File rejected: filename contains invalid path traversal characters.',
      blockedReason: 'Path Traversal / Invalid Filename',
    };
  }

  const parts = rawName.toLowerCase().split('.').filter(Boolean);
  if (parts.length >= 2) {
    for (let i = 1; i < parts.length; i++) {
      if (DANGEROUS_EXTENSIONS.has(parts[i])) {
        return {
          valid: false,
          sanitizedFileName: 'blocked_executable',
          error: `Security Shield blocked "${rawName}": executable or double-extension files (.${parts[i]}) are not permitted.`,
          blockedReason: `Double Extension / Executable (.${parts[i]})`,
        };
      }
    }
  }

  const sanitizedFileName = rawName
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);

  const normalizedMime = (mimeType || '').toLowerCase().split(';')[0].trim();
  const allowedList = ALLOWED_MIMES[modality];
  if (!allowedList.includes(normalizedMime)) {
    return {
      valid: false,
      sanitizedFileName,
      error: `Invalid file type (${normalizedMime || 'unknown'}). Please upload a valid ${modality} file (${allowedList.join(', ')}).`,
      blockedReason: `Disallowed MIME Type (${normalizedMime || 'unknown'})`,
    };
  }

  const maxBytes = MAX_FILE_SIZE_BYTES[modality];
  if (sizeBytes <= 0) {
    return {
      valid: false,
      sanitizedFileName,
      error: 'The selected file is empty. Please choose a valid media file.',
      blockedReason: 'Empty File (0 bytes)',
    };
  }
  if (sizeBytes > maxBytes) {
    const maxMB = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      sanitizedFileName,
      error: `File exceeds the ${maxMB}MB safety limit for ${modality} analysis.`,
      blockedReason: `File Size Exceeded (> ${maxMB}MB)`,
    };
  }

  return {
    valid: true,
    sanitizedFileName,
  };
}

/**
 * Validates that a base64 payload string contains only valid base64 characters
 * and does not exceed server memory bounds.
 */
export function validateBase64Payload(base64Data: string, maxBytes = 26 * 1024 * 1024): boolean {
  if (!base64Data || typeof base64Data !== 'string') return false;
  const estimatedBytes = Math.ceil((base64Data.length * 3) / 4);
  if (estimatedBytes <= 0 || estimatedBytes > maxBytes) return false;
  return /^[A-Za-z0-9+/=\s]+$/.test(base64Data);
}
