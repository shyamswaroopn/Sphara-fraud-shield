# Sphara — Stage 1 AI Fraud & Deepfake Shield

**Sphara** is a calm, elder-friendly, multimodal AI scam detection and digital safety web application focused on **Stage 1 (Prevention & Early Detection)**—helping non-tech-savvy, panicked users in India verify suspicious calls, deepfake video calls, voice notes, screenshots, and messages *before* money, OTPs, or credentials are lost.

---

## Core Capabilities

1. **Stage 1 Panic De-Escalation & Immediate Triage**
   - Persistent top helpline bar (`1930` National Cybercrime Helpline & `cybercrime.gov.in`).
   - **Elder Comfort Mode (`A+`)** toggle for larger, high-contrast typography and 48px+ touch targets.
   - **1-Tap Panic Quick-Triage** cards for the 3 most common high-stress Indian scam vectors:
     1. *Digital Arrest & Fake Police / CBI / Customs Video Calls*
     2. *AI Voice Cloning & Family Hospital/Accident Emergency Calls*
     3. *Fake Bank KYC Freeze SMS, `.APK` Phishing Links & Tampered UPI Receipts*
   - Clear, plain-English **"What You Must NOT Do Right At This Moment"** safeguard checklist.

2. **4-Tab Multimodal "Check Your Case" Forensic Analyzer (Powered by Gemini API)**
   - **Tab 1: Upload Screenshot** — Drag-and-drop or file picker with automatic client-side image payload optimization (`optimizeImageFile`) and synthetic sample generator.
   - **Tab 2: Deepfake Video Check** — Inspects `.mp4` / `.webm` clips for lip-sync mismatches, facial boundary artifacts, and staged authority backdrops.
   - **Tab 3: AI Voice / Call Audio Check** — Supports `.mp3`, `.wav`, `.m4a` uploads, live `MediaRecorder` microphone capture, and synthesized `.wav` sample testing.
   - **Tab 4: Paste Message or Link** — Debounced input sanitization, Web Speech API voice dictation (*"Tap & Speak What Happened"*), and one-click sample messages.

3. **Layered Security & SQL Injection Shield**
   - Client-side and server-side input sanitization (`sanitizeTextInput`) strips and flags SQL injection payloads (`' OR 1=1--`, `UNION SELECT`, `; DROP TABLE`, `--`, `/* */`, hex tokens) and XSS vectors (`<script>`, inline event handlers, `javascript:` URIs).
   - Strict file validation (`validateMediaFile` & `validateBase64Payload`) enforces MIME allowlists, file size caps, and blocks double-extension executables (`.jpg.exe`) and path traversal (`../`).
   - Hardened Express HTTP headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) and sanitized error responses that never leak server stack traces.
   - Server-only `@google/genai` (`gemini-4-hydrogen`) integration keeps `GEMINI_API_KEY` strictly on the backend.

4. **WCAG 2.1 AA/AAA Accessibility**
   - Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), skip-to-content keyboard link, WAI-ARIA `tablist`/`tab`/`tabpanel` with arrow-key navigation, `aria-live="polite"` verdict announcements, and high-contrast focus-visible rings.

---

## Project Architecture

- `server.ts` — Express server with security headers, `/api/analyze` multimodal Gemini proxy, and `/api/security-status`.
- `src/types/sphara.ts` — Shared TypeScript interfaces for forensic verdicts, security audits, and directory contacts.
- `src/utils/security.ts` — SQL injection / XSS sanitizer, MIME allowlist & double-extension validator, and base64 payload guard.
- `src/utils/verdictParser.ts` — Pure, deterministic parser and fallback normalizer for Gemini JSON responses.
- `src/utils/sampleGenerator.ts` — Self-contained in-browser generators for PNG screenshots, WebM video clips, PCM WAV audio, and client-side image compression.
- `src/components/` — Modular, memoized UI sections (`DoNotPanicSection`, `ScamScenariosSection`, `VerdictReportCard`, `OfficialDirectorySection`).
- `src/__tests__/sphara.test.tsx` — Unit and integration test suite powered by Vitest and React Testing Library.

---

## Scripts

- `npm run dev` — Starts the full-stack Express + Vite server on port `3000`.
- `npm run build` — Builds the production client bundle into `dist/`.
- `npm run lint` — Runs strict TypeScript typechecking (`tsc --noEmit`).
- `npm test` — Runs the Vitest unit and integration test suite.
