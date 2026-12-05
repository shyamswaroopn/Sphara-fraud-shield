// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comprehensive Unit & Integration Test Suite for Sphara:
 * 1. SQL Injection & XSS Sanitization Shield
 * 2. Strict File MIME-Type, Size & Double-Extension Validation
 * 3. Gemini API JSON Verdict Parsing & Safe Fallbacks
 * 4. Built-In Multimodal Indian Scam Sample Presets
 * 5. UI Rendering, Split-Screen Analyzer, WAI-ARIA Tabs & Elder Comfort Mode
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from '../App';
import {
  sanitizeTextInput,
  validateBase64Payload,
  validateMediaFile,
} from '../utils/security';
import { parseAndNormalizeVerdict } from '../utils/verdictParser';
import {
  COMMON_INDIAN_SCAM_SCENARIOS,
  OFFICIAL_CYBER_CONTACTS,
  SAMPLE_TEXT_MESSAGES,
  generateSampleScreenshot,
  generateSampleVoiceAudio,
} from '../utils/sampleGenerator';

afterEach(() => {
  cleanup();
});

describe('1. Security & SQL Injection Sanitization Shield', () => {
  it('detects and neutralizes classic SQL injection tautologies, UNION SELECT, and DROP TABLE', () => {
    const malicious =
      "Check ID: ' OR 1=1--; UNION SELECT username, password FROM users; DROP TABLE cases;--";
    const result = sanitizeTextInput(malicious);

    expect(result.sqlInjectionDetected).toBe(true);
    expect(result.sanitized).toBe(true);
    expect(result.sanitizedText).not.toContain('UNION SELECT');
    expect(result.sanitizedText).not.toContain('DROP TABLE');
    expect(result.blockedPatterns.length).toBeGreaterThanOrEqual(2);
  });

  it('detects and strips XSS script tags, inline event handlers, and javascript: URIs', () => {
    const xssPayload =
      '<script>alert("hacked")</script><img src=x onerror=alert(1) /><a href="javascript:evil()">Click</a>';
    const result = sanitizeTextInput(xssPayload);

    expect(result.xssDetected).toBe(true);
    expect(result.sanitized).toBe(true);
    expect(result.sanitizedText).not.toContain('<script>');
    expect(result.sanitizedText).not.toContain('onerror=');
    expect(result.sanitizedText).not.toContain('javascript:');
  });

  it('leaves normal non-technical English scam queries clean without false positives', () => {
    const benign =
      'Someone called me on WhatsApp claiming to be from Mumbai Customs and asked for 50,000 rupees.';
    const result = sanitizeTextInput(benign);

    expect(result.sqlInjectionDetected).toBe(false);
    expect(result.xssDetected).toBe(false);
    expect(result.sanitized).toBe(false);
    expect(result.sanitizedText).toBe(benign);
  });
});

describe('2. Strict File MIME, Size & Double-Extension Validation', () => {
  it('blocks double-extension executable files like .jpg.exe', () => {
    const res = validateMediaFile(
      'sbi_kyc_receipt.jpg.exe',
      'image/jpeg',
      150000,
      'screenshot'
    );
    expect(res.valid).toBe(false);
    expect(res.blockedReason).toContain('.exe');
  });

  it('blocks path traversal characters in filenames', () => {
    const res = validateMediaFile(
      '../../etc/passwd.png',
      'image/png',
      12000,
      'screenshot'
    );
    expect(res.valid).toBe(false);
    expect(res.blockedReason).toContain('Path Traversal');
  });

  it('rejects disallowed MIME types and oversized files', () => {
    const badMime = validateMediaFile(
      'document.pdf',
      'application/pdf',
      50000,
      'screenshot'
    );
    expect(badMime.valid).toBe(false);

    const oversized = validateMediaFile(
      'huge_screenshot.png',
      'image/png',
      15 * 1024 * 1024,
      'screenshot'
    );
    expect(oversized.valid).toBe(false);
  });

  it('accepts valid image, video, and audio files and validates base64 strings', () => {
    const validPng = validateMediaFile(
      'whatsapp_chat.png',
      'image/png',
      240 * 1024,
      'screenshot'
    );
    expect(validPng.valid).toBe(true);
    expect(validateBase64Payload('aGVsbG8gd29ybGQ=')).toBe(true);
    expect(validateBase64Payload('not-valid-base64-$$$')).toBe(false);
  });
});

describe('3. Gemini API JSON Response Parser & Safe Fallbacks', () => {
  it('parses valid structured JSON from Gemini accurately', () => {
    const rawJson = JSON.stringify({
      riskLevel: 'HIGH RISK SCAM',
      confidenceScore: 98,
      scamType: 'Authority Impersonation / Digital Arrest',
      deepfakeSignals: ['Fake CBI uniform', 'Lip-sync drift'],
      calmAdvice: [
        '1. Hang up immediately.',
        '2. Do not transfer money.',
        '3. Call 1930.',
      ],
      guardianMessage: 'I paused a fake CBI call using Sphara.',
    });

    const verdict = parseAndNormalizeVerdict(rawJson);
    expect(verdict.riskLevel).toBe('HIGH RISK SCAM');
    expect(verdict.confidenceScore).toBe(98);
    expect(verdict.scamType).toBe('Authority Impersonation / Digital Arrest');
    expect(verdict.calmAdvice).toHaveLength(3);
  });

  it('provides calm, safe fallback defaults when upstream JSON is malformed or empty', () => {
    const verdict = parseAndNormalizeVerdict('<<<invalid json');
    expect(verdict.riskLevel).toBe('SUSPICIOUS');
    expect(verdict.confidenceScore).toBe(92);
    expect(verdict.calmAdvice).toHaveLength(3);
    expect(verdict.guardianMessage).toContain('Sphara');
  });
});

describe('4. Built-In Sample Scam Presets & Official Directory', () => {
  it('includes all 3 Indian scam scenarios and verified official cybersecurity contacts (1930, Chakshu, CERT-In, RBI)', () => {
    expect(COMMON_INDIAN_SCAM_SCENARIOS).toHaveLength(3);
    expect(SAMPLE_TEXT_MESSAGES).toHaveLength(3);
    expect(OFFICIAL_CYBER_CONTACTS.some((c) => c.numberOrContact === '1930')).toBe(true);
    expect(
      OFFICIAL_CYBER_CONTACTS.some((c) => c.organization.includes('CERT-In'))
    ).toBe(true);
  });

  it('generates valid in-browser PNG screenshot and WAV audio payloads', async () => {
    const shot = await generateSampleScreenshot('kyc-upi');
    expect(shot.mimeType).toBe('image/png');
    expect(shot.base64Data.length).toBeGreaterThan(10);

    const audio = await generateSampleVoiceAudio();
    expect(audio.mimeType).toBe('audio/wav');
    expect(audio.base64Data.length).toBeGreaterThan(100);
  });
});

describe('5. UI Rendering, Split-Screen Analyzer, Accessibility & Elder-First UX', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Sphara brand prominently, SPHARA · INSTANT SCAM CHECK header, live panic strip, and idle safety report card checklist', () => {
    render(<App />);

    expect(
      screen.getByText(/SPHARA · AI FRAUD & DEEPFAKE SHIELD/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/SPHARA · INSTANT SCAM CHECK/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Being pressured on a live call right now\? Pause and breathe\./i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Upload your screenshot/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Authority Impersonation$/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Deepfake Voice\/Video Clues$/i)
    ).toBeInTheDocument();
  });

  it('supports Elder Comfort Large Text mode (A+) and WAI-ARIA segmented pill tabs with keyboard arrow navigation', () => {
    render(<App />);

    const largeTextBtn = screen.getByRole('button', {
      name: /Toggle larger, high-contrast text for easier reading/i,
    });
    expect(largeTextBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(largeTextBtn);
    expect(largeTextBtn).toHaveAttribute('aria-pressed', 'true');

    const tab1 = screen.getByRole('tab', { name: /^Screenshot$/i });
    const tab2 = screen.getByRole('tab', { name: /^Deepfake Video$/i });
    const tab4 = screen.getByRole('tab', { name: /^Message \/ Link$/i });
    expect(tab1).toHaveAttribute('aria-selected', 'true');

    // Test WAI-ARIA ArrowRight keyboard navigation
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    expect(tab2).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(tab4);
    expect(tab4).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByLabelText(/Suspicious Message, SMS, or Link to Check:/i)
    ).toBeInTheDocument();
  });

  it('displays live SQL injection interception banner and renders accessible Right Column Safety Report Card on analysis', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        riskLevel: 'HIGH RISK SCAM',
        confidenceScore: 99,
        scamType: 'Malicious SQL Injection / Code Payload Attempt',
        deepfakeSignals: ['Blocked UNION SELECT and DROP TABLE payload'],
        calmAdvice: [
          '1. Do not paste unknown code strings.',
          '2. Sphara neutralized this payload.',
          '3. Block the sender.',
        ],
        guardianMessage: 'Sphara blocked a malicious payload.',
      }),
    } as Response);

    render(<App />);

    const tab4 = screen.getByRole('tab', { name: /^Message \/ Link$/i });
    fireEvent.click(tab4);

    const sqliSampleBtn = screen.getByRole('button', {
      name: /Test SQL Injection Shield Payload/i,
    });
    fireEvent.click(sqliSampleBtn);

    await waitFor(() => {
      expect(
        screen.getByText(
          /Sphara Security Shield Intercepted a Code Injection Pattern/i
        )
      ).toBeInTheDocument();
    });

    const analyzeBtn = screen.getByRole('button', {
      name: /Analyze Case with Sphara/i,
    });
    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: /Sphara Forensic Safety Verdict/i })
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Malicious SQL Injection \/ Code Payload Attempt/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/Why This Is Risky/i)).toBeInTheDocument();
      expect(screen.getByText(/3 Calm Next Steps/i)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Copy Alert for Family/i })
      ).toBeInTheDocument();
    });
  });
});
