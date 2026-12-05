/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sphara Express Server — Stage 1 AI Scam & Deepfake Detection Backend.
 * Enforces Content-Security-Policy, strict SQLi/XSS input sanitization,
 * MIME & base64 payload verification, and server-side @google/genai calls.
 */

import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import {
  ModalityType,
  sanitizeTextInput,
  validateBase64Payload,
  validateMediaFile,
} from './src/utils/security.ts';
import { parseAndNormalizeVerdict } from './src/utils/verdictParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface AnalyzeRequestPayload {
  modality?: ModalityType;
  textInput?: string;
  fileData?: {
    fileName: string;
    mimeType: string;
    base64Data: string;
    sizeBytes: number;
  };
}

const VERDICT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    riskLevel: {
      type: Type.STRING,
      description:
        'Must be exactly one of: "HIGH RISK SCAM", "SUSPICIOUS", or "LIKELY SAFE".',
    },
    confidenceScore: {
      type: Type.INTEGER,
      description: 'Confidence score from 0 to 100.',
    },
    scamType: {
      type: Type.STRING,
      description:
        'Plain English category such as "Authority Impersonation / Digital Arrest", "Synthetic AI Voice Clone", "Deepfake Video Endorsement", "Fake KYC / APK Phishing Link", or "No Fraud Indicators Detected".',
    },
    deepfakeSignals: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 to 4 specific visual, audio, or textual clues detected in plain English that a non-technical person can understand.',
    },
    calmAdvice: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Exactly 3 simple, numbered step-by-step actions written calmly for a panicked non-tech user in India (e.g., "1. Hang up immediately. Indian police never arrest over video call.").',
    },
    guardianMessage: {
      type: Type.STRING,
      description:
        'A pre-written WhatsApp/SMS alert message the user can copy and send to a trusted family member explaining what happened and asking them to double-check before any money is sent.',
    },
  },
  required: [
    'riskLevel',
    'confidenceScore',
    'scamType',
    'deepfakeSignals',
    'calmAdvice',
    'guardianMessage',
  ],
};

const SYSTEM_INSTRUCTION = `You are Sphara, a calm, authoritative Stage 1 AI scam detection and digital safety companion built for non-tech-savvy, panicked users in India.
Your mission is Stage 1 Prevention: stopping financial fraud, "Digital Arrest" coercion, AI voice-cloning family emergencies, deepfake investment videos, and fake bank KYC links BEFORE the user transfers money or shares an OTP.

Follow these strict rules:
1. Analyze the provided image, video, audio recording, and/or text message carefully for psychological urgency, authority impersonation (fake CBI, TRAI, Customs, RBI, Police), synthetic voice prosody, lip-sync/facial artifacts, tampered UPI receipts, or malicious .apk / phishing domains.
2. Always write in clear, empathetic, plain English without intimidating technical jargon.
3. Set riskLevel to exactly one of: "HIGH RISK SCAM", "SUSPICIOUS", or "LIKELY SAFE".
4. Provide 3 to 4 concrete clues in deepfakeSignals explaining WHY this is a scam or safe.
5. Provide exactly 3 calm, actionable steps in calmAdvice tailored to someone who may be scared right now. Mention Indian safety facts when relevant (e.g., Indian law enforcement never conducts "Digital Arrest" over WhatsApp/Skype video calls; never share OTPs or install .apk files; call 1930 Cybercrime Helpline if threatened).
6. Provide a ready-to-send family WhatsApp alert in guardianMessage.`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Hardened HTTP Security Headers & Content Security Policy
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'microphone=(self), camera=(), geolocation=(), payment=()'
    );
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self';"
    );
    next();
  });

  app.use(express.json({ limit: '35mb' }));

  // Health & Security Shield status endpoint
  app.get('/api/security-status', (req: Request, res: Response) => {
    const queryCheck = sanitizeTextInput(JSON.stringify(req.query || {}));
    res.json({
      shieldActive: true,
      cspEnforced: true,
      parameterizedQueriesEnforced: true,
      ephemeralSessionOnly: true,
      allowedModalities: ['screenshot', 'video', 'audio', 'text'],
      querySanitized: queryCheck.sanitized,
    });
  });

  // Main Multimodal Stage 1 Scam & Deepfake Analysis Endpoint
  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as AnalyzeRequestPayload;
      const modality: ModalityType =
        body.modality && ['screenshot', 'video', 'audio', 'text'].includes(body.modality)
          ? body.modality
          : 'text';

      const rawText = typeof body.textInput === 'string' ? body.textInput : '';
      const textAudit = sanitizeTextInput(rawText);

      // 1. If SQL Injection or XSS payload was injected, neutralize & flag immediately without crashing
      if (textAudit.sqlInjectionDetected || textAudit.xssDetected) {
        return res.json({
          riskLevel: 'HIGH RISK SCAM',
          confidenceScore: 99,
          scamType: 'Malicious SQL Injection / Code Payload Attempt',
          deepfakeSignals: [
            `Sphara Input Shield intercepted and neutralized malicious code patterns: ${textAudit.blockedPatterns.join('; ')}.`,
            'Input attempted to manipulate database queries or execute unauthorized browser scripts (SQLi / XSS).',
            `Sanitized payload safely isolated: "${textAudit.sanitizedText.slice(0, 140)}"`,
          ],
          calmAdvice: [
            '1. Do not paste or run unknown code snippets, terminal commands, or database strings sent by strangers.',
            '2. Sphara automatically neutralized this payload before it could reach any database or browser execution context.',
            '3. If someone asked you to paste this text into a banking portal or verification form, block the sender immediately.',
          ],
          guardianMessage:
            'Hi, I just checked a suspicious message on Sphara and it contained a malicious code/injection payload designed to tamper with accounts. I have blocked it and did not share any details.',
          securityAudit: textAudit,
        });
      }

      // 2. Validate file upload and base64 integrity if present
      let validatedFileName = '';
      let normalizedMime = '';
      if (body.fileData && modality !== 'text') {
        const fileCheck = validateMediaFile(
          body.fileData.fileName,
          body.fileData.mimeType,
          body.fileData.sizeBytes,
          modality
        );
        if (!fileCheck.valid) {
          return res.status(400).json({
            error: fileCheck.error || 'File rejected by Sphara Security Shield.',
            securityAudit: {
              ...textAudit,
              sanitized: true,
              sanitizationNote:
                fileCheck.blockedReason || 'Invalid file blocked by MIME/extension guard.',
            },
          });
        }

        if (!validateBase64Payload(body.fileData.base64Data)) {
          return res.status(400).json({
            error: 'Malformed or oversized media encoding blocked by Sphara Security Shield.',
          });
        }

        validatedFileName = fileCheck.sanitizedFileName;
        normalizedMime = body.fileData.mimeType.toLowerCase().split(';')[0].trim();
      }

      if (!textAudit.sanitizedText && (!body.fileData || !body.fileData.base64Data)) {
        return res.status(400).json({
          error: 'Please upload a file or paste a suspicious message to analyze.',
        });
      }

      // 3. Build multimodal parts for Gemini API
      const parts: Array<
        | { inlineData: { mimeType: string; data: string } }
        | { text: string }
      > = [];

      if (body.fileData && body.fileData.base64Data && normalizedMime) {
        parts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: body.fileData.base64Data,
          },
        });
      }

      const promptPrompt = [
        `Analysis Modality: ${modality.toUpperCase()}`,
        validatedFileName ? `Sanitized File Name: ${validatedFileName}` : '',
        textAudit.sanitizedText
          ? `User Provided Message / Context / Transcript:\n"""\n${textAudit.sanitizedText}\n"""`
          : 'Please inspect the uploaded media for scam, deepfake, impersonation, or phishing indicators and provide a Stage 1 safety verdict.',
      ]
        .filter(Boolean)
        .join('\n\n');

      parts.push({ text: promptPrompt });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: VERDICT_RESPONSE_SCHEMA,
        },
      });

      const normalizedVerdict = parseAndNormalizeVerdict(response.text, textAudit);
      return res.json(normalizedVerdict);
    } catch (error: unknown) {
      // Log error strictly on server; never leak stack traces or internal details to client
      const internalMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[Sphara /api/analyze Error]:', internalMessage);
      return res.status(500).json({
        error:
          'Sphara encountered a temporary issue contacting the AI analysis service. Please verify your API key in Settings > Secrets and try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sphara server listening on http://localhost:${PORT}`);
  });
}

startServer();
