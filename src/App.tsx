/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sphara — Stage 1 AI Fraud & Deepfake Shield (Main Application Component).
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  ShieldCheck,
  Upload,
  Video,
  Mic,
  FileText,
  AlertTriangle,
  PhoneCall,
  ExternalLink,
  Lock,
  Sparkles,
  Trash2,
  Square,
  FileWarning,
  ArrowRight,
  RefreshCw,
  HeartHandshake,
  Type as TypeIcon,
  Volume2,
} from 'lucide-react';
import type {
  ForensicVerdict,
  ModalityType,
  SecurityAuditResult,
  UploadedFileState,
} from './types/sphara';
import {
  sanitizeTextInput,
  validateMediaFile,
} from './utils/security';
import {
  SAMPLE_TEXT_MESSAGES,
  blobToBase64,
  generateSampleDeepfakeVideo,
  generateSampleScreenshot,
  generateSampleVoiceAudio,
  optimizeImagePayload,
} from './utils/sampleGenerator';
import { DoNotPanicSection } from './components/DoNotPanicSection';
import { ScamScenariosSection } from './components/ScamScenariosSection';
import { OfficialDirectorySection } from './components/OfficialDirectorySection';
import { VerdictReportCard } from './components/VerdictReportCard';

const TAB_ORDER: ModalityType[] = ['screenshot', 'video', 'audio', 'text'];

export default function App() {
  // Elder Comfort Large Text Mode (A+)
  const [elderComfortMode, setElderComfortMode] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<ModalityType>('screenshot');
  const [textInput, setTextInput] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<UploadedFileState | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisPhase, setAnalysisPhase] = useState<1 | 2 | 3>(1);
  const [verdict, setVerdict] = useState<ForensicVerdict | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Interactive visual checklist state for panicked users
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copiedGuardian, setCopiedGuardian] = useState<boolean>(false);

  // Security & Input Shield toggle drawer
  const [shieldInspectorOpen, setShieldInspectorOpen] = useState<boolean>(false);
  const [lastSecurityAudit, setLastSecurityAudit] = useState<SecurityAuditResult>({
    originalLength: 0,
    sanitizedText: '',
    sanitized: false,
    sqlInjectionDetected: false,
    xssDetected: false,
    blockedPatterns: [],
    sanitizationNote:
      'Active: SQL injection payloads, XSS scripts, and double-extension executables (.jpg.exe) are neutralized before processing.',
  });

  // Live Microphone Recording state for Tab 3
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingTimerRef = useRef<number | null>(null);

  // Separate file input refs for each modality
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Tab button refs for WAI-ARIA arrow-key keyboard navigation
  const tabButtonRefs = useRef<Record<ModalityType, HTMLButtonElement | null>>({
    screenshot: null,
    video: null,
    audio: null,
    text: null,
  });

  // Voice dictation helper for elders
  const [isDictatingSpeech, setIsDictatingSpeech] = useState<boolean>(false);

  // Debounced input sanitization audit to prevent unnecessary re-renders on every keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (textInput.trim().length > 0) {
        setLastSecurityAudit(sanitizeTextInput(textInput));
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [textInput]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const scrollToAnalyzer = useCallback(() => {
    scrollToSection('check-media');
  }, [scrollToSection]);

  const stopMicrophoneRecording = useCallback(() => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingMic(false);
  }, []);

  const handleTabSwitch = useCallback(
    (tab: ModalityType) => {
      setActiveTab(tab);
      setFileError(null);
      setApiError(null);
      if (isRecordingMic) {
        stopMicrophoneRecording();
      }
    },
    [isRecordingMic, stopMicrophoneRecording]
  );

  // WAI-ARIA Left/Right Arrow Key Navigation for Tabs
  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentTab: ModalityType) => {
      const idx = TAB_ORDER.indexOf(currentTab);
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextTab = TAB_ORDER[(idx + 1) % TAB_ORDER.length];
        handleTabSwitch(nextTab);
        tabButtonRefs.current[nextTab]?.focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevTab = TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length];
        handleTabSwitch(prevTab);
        tabButtonRefs.current[prevTab]?.focus();
      }
    },
    [handleTabSwitch]
  );

  const clearEphemeralSession = useCallback(() => {
    if (uploadedFile?.previewUrl && uploadedFile.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(uploadedFile.previewUrl);
    }
    setUploadedFile(null);
    setTextInput('');
    setVerdict(null);
    setFileError(null);
    setApiError(null);
    setCheckedSteps({});
    setCopiedGuardian(false);
    if (screenshotInputRef.current) screenshotInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
    if (audioInputRef.current) audioInputRef.current.value = '';
  }, [uploadedFile]);

  const handleFileSelection = useCallback(
    async (file: File, targetModality?: Exclude<ModalityType, 'text'>) => {
      const modalityToUse =
        targetModality || (activeTab === 'text' ? 'screenshot' : activeTab);

      setFileError(null);
      setApiError(null);

      const validation = validateMediaFile(
        file.name,
        file.type,
        file.size,
        modalityToUse
      );

      if (!validation.valid) {
        setUploadedFile(null);
        setFileError(validation.error || 'Invalid file blocked by Security Shield.');
        setLastSecurityAudit({
          originalLength: file.name.length,
          sanitizedText: validation.sanitizedFileName,
          sanitized: true,
          sqlInjectionDetected: false,
          xssDetected: false,
          blockedPatterns: [validation.blockedReason || 'Blocked File Format'],
          sanitizationNote: validation.error || 'Blocked invalid file upload.',
        });
        return;
      }

      try {
        const previewUrl =
          typeof URL.createObjectURL === 'function'
            ? URL.createObjectURL(file)
            : '';

        if (modalityToUse === 'screenshot') {
          const optimized = await optimizeImagePayload(file);
          setUploadedFile({
            fileName: validation.sanitizedFileName,
            mimeType: optimized.mimeType,
            base64Data: optimized.base64Data,
            previewUrl,
            sizeBytes: optimized.sizeBytes,
          });
        } else {
          const base64Data = await blobToBase64(file);
          setUploadedFile({
            fileName: validation.sanitizedFileName,
            mimeType: file.type.toLowerCase().split(';')[0].trim(),
            base64Data,
            previewUrl,
            sizeBytes: file.size,
          });
        }
      } catch {
        setFileError('Could not read the selected file. Please try another file.');
      }
    },
    [activeTab]
  );

  const handleDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (activeTab === 'text') return;
      const droppedFile = e.dataTransfer.files?.[0];
      if (droppedFile) {
        await handleFileSelection(droppedFile, activeTab);
      }
    },
    [activeTab, handleFileSelection]
  );

  const startMicrophoneRecording = useCallback(async () => {
    setFileError(null);
    setApiError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType =
        typeof MediaRecorder !== 'undefined' &&
        typeof MediaRecorder.isTypeSupported === 'function' &&
        MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(chunks, { type: mimeType });
        if (audioBlob.size > 0) {
          const base64Data = await blobToBase64(audioBlob);
          const previewUrl =
            typeof URL.createObjectURL === 'function'
              ? URL.createObjectURL(audioBlob)
              : '';
          setUploadedFile({
            fileName: `live_call_voice_check.${mimeType.includes('webm') ? 'webm' : 'm4a'}`,
            mimeType,
            base64Data,
            previewUrl,
            sizeBytes: audioBlob.size,
          });
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingMic(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setFileError(
        'Microphone access was unavailable. You can tap "Choose Audio File to Upload" or click "Cloned Relative Voice" below.'
      );
    }
  }, []);

  const startVoiceDictationToText = useCallback(() => {
    const SpeechRecognitionCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setActiveTab('audio');
      scrollToSection('check-media');
      startMicrophoneRecording();
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (event: {
          results: ArrayLike<ArrayLike<{ transcript: string }>>;
        }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsDictatingSpeech(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setTextInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setIsDictatingSpeech(false);
      recognition.onend = () => setIsDictatingSpeech(false);
      recognition.start();
    } catch {
      setIsDictatingSpeech(false);
    }
  }, [scrollToSection, startMicrophoneRecording]);

  const runAnalysis = useCallback(
    async (overridePayload?: {
      modality: ModalityType;
      textInput: string;
      fileData: UploadedFileState | null;
    }) => {
      const modality = overridePayload ? overridePayload.modality : activeTab;
      const rawText = overridePayload ? overridePayload.textInput : textInput;
      const currentFile = overridePayload ? overridePayload.fileData : uploadedFile;

      setFileError(null);
      setApiError(null);

      const clientAudit = sanitizeTextInput(rawText);
      setLastSecurityAudit(clientAudit);

      if (!rawText.trim() && !currentFile) {
        setApiError(
          modality === 'text'
            ? 'Please paste or type the suspicious message or link first, or tap one of the 1-Click Demo buttons.'
            : 'Please choose a file from your device, record audio, or tap one of the 1-Click Demo buttons below.'
        );
        return;
      }

      setIsAnalyzing(true);
      setAnalysisPhase(1);
      setVerdict(null);
      setCheckedSteps({});
      setCopiedGuardian(false);

      const stepTimer1 = window.setTimeout(() => {
        setAnalysisPhase(2);
      }, 380);
      const stepTimer2 = window.setTimeout(() => {
        setAnalysisPhase(3);
      }, 820);

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            modality,
            textInput: rawText,
            fileData:
              currentFile && modality !== 'text'
                ? {
                    fileName: currentFile.fileName,
                    mimeType: currentFile.mimeType,
                    base64Data: currentFile.base64Data,
                    sizeBytes: currentFile.sizeBytes,
                  }
                : undefined,
          }),
        });

        const data = await response.json();
        window.clearTimeout(stepTimer1);
        window.clearTimeout(stepTimer2);

        if (!response.ok) {
          if (data.securityAudit) {
            setLastSecurityAudit(data.securityAudit);
          }
          setApiError(data.error || 'Unable to analyze this case right now.');
          setIsAnalyzing(false);
          return;
        }

        if (data.securityAudit) {
          setLastSecurityAudit(data.securityAudit);
        }

        setVerdict({
          riskLevel: data.riskLevel,
          confidenceScore: data.confidenceScore,
          scamType: data.scamType,
          deepfakeSignals: data.deepfakeSignals || [],
          calmAdvice: data.calmAdvice || [],
          guardianMessage: data.guardianMessage || '',
          securityAudit: data.securityAudit,
        });
      } catch (err: unknown) {
        window.clearTimeout(stepTimer1);
        window.clearTimeout(stepTimer2);
        const message = err instanceof Error ? err.message : 'Network error';
        setApiError(`Connection issue while analyzing: ${message}`);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [activeTab, textInput, uploadedFile]
  );

  const loadBuiltInScenario = useCallback(
    async (
      scenarioType:
        | 'digital-arrest-cbi'
        | 'ai-voice-clone-family'
        | 'fake-kyc-celebrity-deepfake'
        | 'sample-text-kyc'
        | 'sample-sql-injection',
      autoRun = true
    ) => {
      setFileError(null);
      setApiError(null);
      scrollToSection('check-media');

      if (scenarioType === 'digital-arrest-cbi') {
        setActiveTab('video');
        const sampleVideo = await generateSampleDeepfakeVideo();
        const fileState: UploadedFileState = {
          fileName: sampleVideo.fileName,
          mimeType: sampleVideo.mimeType,
          base64Data: sampleVideo.base64Data,
          previewUrl: sampleVideo.previewUrl,
          sizeBytes: sampleVideo.sizeBytes,
        };
        setUploadedFile(fileState);
        setTextInput(sampleVideo.contextText);
        if (autoRun) {
          await runAnalysis({
            modality: 'video',
            textInput: sampleVideo.contextText,
            fileData: fileState,
          });
        }
      } else if (scenarioType === 'ai-voice-clone-family') {
        setActiveTab('audio');
        const sampleAudio = await generateSampleVoiceAudio();
        const fileState: UploadedFileState = {
          fileName: sampleAudio.fileName,
          mimeType: sampleAudio.mimeType,
          base64Data: sampleAudio.base64Data,
          previewUrl: sampleAudio.previewUrl,
          sizeBytes: sampleAudio.sizeBytes,
        };
        setUploadedFile(fileState);
        setTextInput(sampleAudio.contextText);
        if (autoRun) {
          await runAnalysis({
            modality: 'audio',
            textInput: sampleAudio.contextText,
            fileData: fileState,
          });
        }
      } else if (scenarioType === 'fake-kyc-celebrity-deepfake') {
        setActiveTab('screenshot');
        const sampleShot = await generateSampleScreenshot('kyc-upi');
        const fileState: UploadedFileState = {
          fileName: sampleShot.fileName,
          mimeType: sampleShot.mimeType,
          base64Data: sampleShot.base64Data,
          previewUrl: sampleShot.previewUrl,
          sizeBytes: sampleShot.sizeBytes,
        };
        setUploadedFile(fileState);
        setTextInput(sampleShot.contextText);
        if (autoRun) {
          await runAnalysis({
            modality: 'screenshot',
            textInput: sampleShot.contextText,
            fileData: fileState,
          });
        }
      } else if (scenarioType === 'sample-text-kyc') {
        setActiveTab('text');
        setUploadedFile(null);
        const sampleMsg = SAMPLE_TEXT_MESSAGES[0].text;
        setTextInput(sampleMsg);
        if (autoRun) {
          await runAnalysis({
            modality: 'text',
            textInput: sampleMsg,
            fileData: null,
          });
        }
      } else if (scenarioType === 'sample-sql-injection') {
        setActiveTab('text');
        setUploadedFile(null);
        const sqlPayload = SAMPLE_TEXT_MESSAGES[2].text;
        setTextInput(sqlPayload);
        if (autoRun) {
          await runAnalysis({
            modality: 'text',
            textInput: sqlPayload,
            fileData: null,
          });
        }
      }
    },
    [runAnalysis, scrollToSection]
  );

  const testBlockedExecutableUpload = useCallback(() => {
    setFileError(null);
    setApiError(null);
    const result = validateMediaFile(
      'sbi_kyc_receipt.jpg.exe',
      'application/x-msdownload',
      204800,
      'screenshot'
    );
    if (!result.valid) {
      setFileError(result.error || 'Double extension file blocked.');
      setLastSecurityAudit({
        originalLength: 'sbi_kyc_receipt.jpg.exe'.length,
        sanitizedText: result.sanitizedFileName,
        sanitized: true,
        sqlInjectionDetected: false,
        xssDetected: false,
        blockedPatterns: [result.blockedReason || 'Double Extension (.exe)'],
        sanitizationNote: result.error || 'Blocked executable masquerading as image.',
      });
    }
  }, []);

  const handleCopyGuardianMessage = useCallback(async () => {
    if (!verdict?.guardianMessage) return;
    try {
      await navigator.clipboard.writeText(verdict.guardianMessage);
      setCopiedGuardian(true);
      window.setTimeout(() => setCopiedGuardian(false), 3000);
    } catch {
      setCopiedGuardian(true);
    }
  }, [verdict?.guardianMessage]);

  const toggleChecklistStep = useCallback((idx: number) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  }, []);

  return (
    <div
      className={`min-h-screen bg-[#f5f5f5] text-[#4e4e4e] flex flex-col selection:bg-[#292524] selection:text-white ${
        elderComfortMode ? 'elder-comfort-mode' : ''
      }`}
    >
      {/* WCAG 2.1 Keyboard Skip Link */}
      <a
        href="#check-media"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0c0a09] focus:text-[#ffffff] focus:rounded-full focus:text-sm focus-visible:ring-2 focus-visible:ring-[#292524]"
      >
        Skip directly to Sphara Case Analyzer
      </a>

      {/* PERSISTENT NATIONAL CYBERCRIME HELPLINE & REASSURANCE TOP RIBBON */}
      <div
        role="region"
        aria-label="National Cybercrime Helpline and Calm Reassurance Banner"
        className="bg-[#ffffff] border-b border-[#e7e5e4] px-4 py-2.5"
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex items-center gap-2 text-[#0c0a09]">
            <HeartHandshake className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
            <span className="font-medium">
              Please do not panic. Take a deep breath—no genuine police or bank officer will ever arrest you on a video call.
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href="tel:1930"
              className="inline-flex items-center gap-1.5 font-semibold text-[#dc2626] hover:underline tabular-nums focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
            >
              <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
              <span>National Cyber Helpline: 1930 (Toll-Free)</span>
            </a>
            <span aria-hidden="true" className="text-[#d6d3d1]">
              |
            </span>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0c0a09] font-medium hover:underline inline-flex items-center gap-1 focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* 1. TOP NAVIGATION (64px height on #f5f5f5) */}
      <header className="sticky top-0 z-40 h-16 bg-[#f5f5f5]/95 backdrop-blur-sm border-b border-[#e7e5e4]">
        <div className="max-w-6xl mx-auto h-full px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#top"
              aria-label="Sphara Home"
              className="font-editorial text-[28px] tracking-[-0.8px] text-[#0c0a09] leading-none whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
            >
              Sphara
            </a>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-[0.4px] text-[#4e4e4e] bg-[#ffffff] border border-[#e7e5e4] whitespace-nowrap">
              STAGE 1 SHIELD
            </span>
          </div>

          <div className="flex items-center gap-4 md:gap-6">
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-6 text-[14px] font-normal text-[#4e4e4e]"
            >
              <a
                href="#do-not-panic"
                className="hover:text-[#0c0a09] transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
              >
                What Not To Do
              </a>
              <a
                href="#check-media"
                className="hover:text-[#0c0a09] transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
              >
                Check Media
              </a>
              <a
                href="#common-scams"
                className="hover:text-[#0c0a09] transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
              >
                Common Scams
              </a>
              <a
                href="#emergency-help"
                className="hover:text-[#0c0a09] transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
              >
                Emergency Help (1930)
              </a>
            </nav>

            <button
              type="button"
              onClick={() => setElderComfortMode((prev) => !prev)}
              aria-pressed={elderComfortMode}
              aria-label="Toggle larger, high-contrast text for easier reading"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] ${
                elderComfortMode
                  ? 'bg-[#0c0a09] text-[#ffffff] border-[#0c0a09]'
                  : 'bg-[#ffffff] text-[#0c0a09] border-[#d6d3d1] hover:border-[#0c0a09]'
              }`}
            >
              <TypeIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{elderComfortMode ? 'Large Text: ON (A+)' : 'Larger Text (A+)'}</span>
            </button>

            <button
              type="button"
              onClick={scrollToAnalyzer}
              className="sphara-btn-primary focus-visible:ring-2 focus-visible:ring-[#292524]"
            >
              Check Now
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 2. HERO SECTION (96px vertical padding with Atmospheric Gradient Orbs) */}
        <section
          aria-labelledby="hero-headline"
          className="relative overflow-hidden py-20 md:py-24 px-6 border-b border-[#e7e5e4]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div
              className="absolute -top-16 left-1/2 -translate-x-[360px] w-[380px] h-[380px] rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(circle, #a7e5d3 0%, #a8c8e8 60%, transparent 100%)',
              }}
            />
            <div
              className="absolute top-6 left-1/2 -translate-x-[40px] w-[420px] h-[420px] rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(circle, #f4c5a8 0%, #e8b8c4 65%, transparent 100%)',
              }}
            />
            <div
              className="absolute top-20 left-1/2 translate-x-[120px] w-[360px] h-[360px] rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(circle, #c8b8e0 0%, #a8c8e8 70%, transparent 100%)',
              }}
            />
          </div>

          <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ffffff] border border-[#e7e5e4] text-[12px] font-medium tracking-[0.48px] text-[#0c0a09] mb-6">
              <span>SPHARA · AI FRAUD &amp; DEEPFAKE SHIELD</span>
            </div>

            <h1 id="hero-headline" className="editorial-h1 max-w-3xl mx-auto mb-6">
              Pause before you pay. Verify any call, video, or message with Sphara.
            </h1>

            <p className="text-[17px] md:text-[18px] leading-[1.65] text-[#4e4e4e] max-w-2xl mx-auto mb-8 font-normal">
              <strong>Do not panic—you are safe right now.</strong> Scammers create fake urgency so you feel scared and act quickly. You do not need any technical knowledge: upload a screenshot, video, voice recording, or message below, and{' '}
              <span className="text-[#0c0a09] font-semibold">Sphara</span> will clearly tell you if it is a scam before you lose a single rupee.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 mb-10">
              <button
                type="button"
                onClick={scrollToAnalyzer}
                className="sphara-btn-primary focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <span>Analyze a Suspicious Case</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => loadBuiltInScenario('fake-kyc-celebrity-deepfake', true)}
                className="sphara-btn-secondary focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <span>Try Sample Scam</span>
              </button>

              <a
                href="tel:1930"
                className="sphara-btn-secondary !bg-[#ffffff] !border-[#fecaca] !text-[#dc2626] hover:!border-[#dc2626] focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call 1930 National Cyber Helpline</span>
              </a>
            </div>

            {/* ELDER-FRIENDLY 1-TAP PANIC QUICK-TRIAGE BAR */}
            <div className="w-full max-w-4xl sphara-card p-5 text-left bg-[#ffffff]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 mb-4 border-b border-[#e7e5e4]">
                <div>
                  <p className="text-[14px] font-semibold text-[#0c0a09]">
                    Need Instant Help Right Now? Tap What Is Happening to You:
                  </p>
                  <p className="text-[13px] text-[#777169]">
                    If you cannot find a file to upload, tap one of these 3 common emergency situations for immediate guidance:
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => loadBuiltInScenario('digital-arrest-cbi', true)}
                  className="p-3.5 rounded-xl border border-[#e7e5e4] bg-[#fafafa] hover:bg-[#ffffff] hover:border-[#0c0a09] text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 focus-visible:ring-2 focus-visible:ring-[#292524]"
                >
                  <span className="text-[14px] font-semibold text-[#0c0a09]">
                    1. &ldquo;Someone on call says they are Police, CBI, Customs, or TRAI&rdquo;
                  </span>
                  <span className="text-[12px] text-[#dc2626] font-medium inline-flex items-center gap-1">
                    <span>Tap to check Digital Arrest threat</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => loadBuiltInScenario('ai-voice-clone-family', true)}
                  className="p-3.5 rounded-xl border border-[#e7e5e4] bg-[#fafafa] hover:bg-[#ffffff] hover:border-[#0c0a09] text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 focus-visible:ring-2 focus-visible:ring-[#292524]"
                >
                  <span className="text-[14px] font-semibold text-[#0c0a09]">
                    2. &ldquo;A crying relative’s voice is asking for urgent hospital / police money&rdquo;
                  </span>
                  <span className="text-[12px] text-[#dc2626] font-medium inline-flex items-center gap-1">
                    <span>Tap to check AI Voice Cloning</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => loadBuiltInScenario('fake-kyc-celebrity-deepfake', true)}
                  className="p-3.5 rounded-xl border border-[#e7e5e4] bg-[#fafafa] hover:bg-[#ffffff] hover:border-[#0c0a09] text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 focus-visible:ring-2 focus-visible:ring-[#292524]"
                >
                  <span className="text-[14px] font-semibold text-[#0c0a09]">
                    3. &ldquo;I got a Bank KYC freeze message, APK link, or UPI receipt&rdquo;
                  </span>
                  <span className="text-[12px] text-[#dc2626] font-medium inline-flex items-center gap-1">
                    <span>Tap to check Fake KYC / UPI Scam</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2B. CALM REASSURANCE & "THINGS YOU SHOULD NOT DO RIGHT AT THIS MOMENT" SECTION */}
        <DoNotPanicSection onScrollToAnalyzer={scrollToAnalyzer} />

        {/* 3. MULTIMODAL "CHECK YOUR CASE" ANALYZER — 2-COLUMN SPLIT-SCREEN WORKSPACE */}
        <section
          id="check-media"
          aria-labelledby="check-media-heading"
          className="relative py-20 px-6 border-b border-[#e7e5e4] overflow-hidden bg-[#f5f5f5]"
        >
          {/* Soft pastel radial atmospheric orbs at 0.35 opacity */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div
              className="absolute top-24 left-1/2 -translate-x-[420px] w-[400px] h-[400px] rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(circle, #a7e5d3 0%, #c8b8e0 70%, transparent 100%)',
              }}
            />
            <div
              className="absolute bottom-12 left-1/2 translate-x-[80px] w-[420px] h-[420px] rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(circle, #f4c5a8 0%, #a8c8e8 70%, transparent 100%)',
              }}
            />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto">
            {/* Calm, Human-First Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
              <div>
                <p className="text-[12px] font-medium tracking-[0.48px] text-[#777169] uppercase mb-2">
                  SPHARA · INSTANT SCAM CHECK
                </p>
                <h2 id="check-media-heading" className="editorial-h2">
                  Check Your Case Before You Act
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  aria-expanded={shieldInspectorOpen}
                  aria-controls="security-shield-panel"
                  onClick={() => setShieldInspectorOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ffffff] border border-[#e7e5e4] text-[12px] font-medium text-[#0c0a09] hover:border-[#0c0a09] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-[#292524]"
                >
                  <Lock className="w-3.5 h-3.5 text-[#16a34a] shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Security &amp; Input Shield Active</span>
                </button>

                {(uploadedFile || textInput || verdict) && (
                  <button
                    type="button"
                    onClick={clearEphemeralSession}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ffffff] border border-[#e7e5e4] text-[12px] text-[#777169] hover:text-[#0c0a09] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-[#292524]"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">Clear Session</span>
                  </button>
                )}
              </div>
            </div>

            {/* Subtle Reassuring Live Panic Strip Above Workspace */}
            <div className="mb-6 p-4 rounded-xl bg-[#ffffff] border border-[#e7e5e4] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-start sm:items-center gap-3 text-[14px] text-[#0c0a09]">
                <HeartHandshake
                  className="w-5 h-5 text-[#16a34a] shrink-0 mt-0.5 sm:mt-0"
                  aria-hidden="true"
                />
                <p className="leading-[1.55]">
                  Being pressured on a live call right now? Pause and breathe. Indian police, CBI, and banks never ask for money or conduct arrests on video calls.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('emergency-help')}
                className="sphara-btn-secondary !h-9 !px-4 !py-1.5 !text-[13px] shrink-0 focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#dc2626]" aria-hidden="true" />
                <span>1930 Helpline Details</span>
              </button>
            </div>

            {/* Toggleable Security & Input Shield Inspector Panel */}
            {shieldInspectorOpen && (
              <div
                id="security-shield-panel"
                role="region"
                aria-label="Sphara Input Sanitization and SQL Injection Shield Details"
                className="sphara-card p-5 mb-6 bg-[#ffffff]"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#e7e5e4]">
                  <div>
                    <p className="text-[14px] font-medium text-[#0c0a09]">
                      Sphara Input Sanitization &amp; SQL Injection Protection Shield
                    </p>
                    <p className="text-[13px] text-[#777169]">
                      All text inputs, file names, and query parameters are sanitized client-side and server-side before processing.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadBuiltInScenario('sample-sql-injection', true)}
                      className="sphara-btn-secondary !h-8 !px-3.5 !py-1 !text-[12px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                    >
                      Test SQL Injection Payload
                    </button>
                    <button
                      type="button"
                      onClick={testBlockedExecutableUpload}
                      className="sphara-btn-secondary !h-8 !px-3.5 !py-1 !text-[12px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                    >
                      Test .jpg.exe File Block
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-[13px]">
                  <div>
                    <p className="font-medium text-[#0c0a09] mb-1">
                      SQLi &amp; Parameterized Guard
                    </p>
                    <p className="text-[#777169]">
                      Neutralizes <code className="text-[#0c0a09]">&apos; OR 1=1--</code>,{' '}
                      <code className="text-[#0c0a09]">UNION SELECT</code>,{' '}
                      <code className="text-[#0c0a09]">; DROP TABLE</code>, comment blocks, and hex tokens.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-[#0c0a09] mb-1">
                      Strict MIME &amp; Extension Guard
                    </p>
                    <p className="text-[#777169]">
                      Enforces safe image, video, and audio MIME allowlists and blocks double extensions like{' '}
                      <code className="text-[#0c0a09]">.jpg.exe</code>.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-[#0c0a09] mb-1">
                      Latest Input Audit Status
                    </p>
                    <p className="text-[#4e4e4e]">{lastSecurityAudit.sanitizationNote}</p>
                  </div>
                </div>
              </div>
            )}

            {/* 2-COLUMN SPLIT-SCREEN WORKSPACE (Desktop lg:grid-cols-12, Stacked on Mobile) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN (lg:col-span-7 — Evidence Input) */}
              <div className="lg:col-span-7 sphara-card p-6 bg-[#ffffff]">
                {/* Crisp Horizontal Segmented Pill Bar (grid-cols-2 sm:grid-cols-4) */}
                <div
                  role="tablist"
                  aria-label="Choose what you want Sphara to verify"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-[#f5f5f5] rounded-full border border-[#e7e5e4] mb-6"
                >
                  <button
                    ref={(el) => {
                      tabButtonRefs.current.screenshot = el;
                    }}
                    id="tab-screenshot"
                    type="button"
                    role="tab"
                    tabIndex={activeTab === 'screenshot' ? 0 : -1}
                    aria-selected={activeTab === 'screenshot'}
                    aria-controls="tabpanel-analyzer"
                    onClick={() => handleTabSwitch('screenshot')}
                    onKeyDown={(e) => handleTabKeyDown(e, 'screenshot')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] ${
                      activeTab === 'screenshot'
                        ? 'bg-[#292524] text-[#ffffff] shadow-xs'
                        : 'text-[#4e4e4e] hover:text-[#0c0a09]'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Screenshot</span>
                  </button>

                  <button
                    ref={(el) => {
                      tabButtonRefs.current.video = el;
                    }}
                    id="tab-video"
                    type="button"
                    role="tab"
                    tabIndex={activeTab === 'video' ? 0 : -1}
                    aria-selected={activeTab === 'video'}
                    aria-controls="tabpanel-analyzer"
                    onClick={() => handleTabSwitch('video')}
                    onKeyDown={(e) => handleTabKeyDown(e, 'video')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] ${
                      activeTab === 'video'
                        ? 'bg-[#292524] text-[#ffffff] shadow-xs'
                        : 'text-[#4e4e4e] hover:text-[#0c0a09]'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Deepfake Video</span>
                  </button>

                  <button
                    ref={(el) => {
                      tabButtonRefs.current.audio = el;
                    }}
                    id="tab-audio"
                    type="button"
                    role="tab"
                    tabIndex={activeTab === 'audio' ? 0 : -1}
                    aria-selected={activeTab === 'audio'}
                    aria-controls="tabpanel-analyzer"
                    onClick={() => handleTabSwitch('audio')}
                    onKeyDown={(e) => handleTabKeyDown(e, 'audio')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] ${
                      activeTab === 'audio'
                        ? 'bg-[#292524] text-[#ffffff] shadow-xs'
                        : 'text-[#4e4e4e] hover:text-[#0c0a09]'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Voice / Call</span>
                  </button>

                  <button
                    ref={(el) => {
                      tabButtonRefs.current.text = el;
                    }}
                    id="tab-text"
                    type="button"
                    role="tab"
                    tabIndex={activeTab === 'text' ? 0 : -1}
                    aria-selected={activeTab === 'text'}
                    aria-controls="tabpanel-analyzer"
                    onClick={() => handleTabSwitch('text')}
                    onKeyDown={(e) => handleTabKeyDown(e, 'text')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] ${
                      activeTab === 'text'
                        ? 'bg-[#292524] text-[#ffffff] shadow-xs'
                        : 'text-[#4e4e4e] hover:text-[#0c0a09]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Message / Link</span>
                  </button>
                </div>

                {/* Active Tab Panel Workspace */}
                <div
                  id="tabpanel-analyzer"
                  role="tabpanel"
                  aria-labelledby={`tab-${activeTab}`}
                  className="space-y-5"
                >
                  {/* TAB 1: SCREENSHOT */}
                  {activeTab === 'screenshot' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="editorial-h3">Upload your screenshot</h3>
                        <p className="text-[14px] text-[#777169]">
                          Select a WhatsApp chat, fake police notice, bank SMS, or UPI receipt (.png, .jpg, .webp).
                        </p>
                      </div>

                      <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        className="border-2 border-dashed border-[#d6d3d1] rounded-xl p-6 text-center bg-[#fafafa] hover:bg-[#f5f5f5] transition-colors"
                      >
                        <input
                          ref={screenshotInputRef}
                          type="file"
                          aria-label="Choose screenshot image file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileSelection(f, 'screenshot');
                          }}
                          className="hidden"
                          id="screenshot-upload-input"
                        />

                        {uploadedFile && uploadedFile.mimeType.startsWith('image/') ? (
                          <div className="space-y-4">
                            <img
                              src={uploadedFile.previewUrl}
                              alt={`Selected screenshot file ${uploadedFile.fileName} ready for Sphara verification`}
                              referrerPolicy="no-referrer"
                              className="max-h-56 mx-auto rounded-lg border border-[#e7e5e4] object-contain bg-white"
                            />
                            <div className="flex flex-wrap items-center justify-center gap-3 text-[13px] text-[#0c0a09]">
                              <span className="font-semibold text-[#16a34a]">
                                ✓ {uploadedFile.fileName}
                              </span>
                              <span className="text-[#777169] tabular-nums">
                                ({Math.max(1, Math.round(uploadedFile.sizeBytes / 1024))} KB)
                              </span>
                              <button
                                type="button"
                                onClick={() => screenshotInputRef.current?.click()}
                                className="sphara-btn-secondary !h-8 !px-3.5 !text-[12px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                              >
                                Replace Screenshot
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center py-2">
                            <div
                              aria-hidden="true"
                              className="w-11 h-11 rounded-full bg-[#ffffff] border border-[#e7e5e4] flex items-center justify-center mb-3"
                            >
                              <Upload className="w-5 h-5 text-[#0c0a09]" />
                            </div>
                            <p className="text-[15px] font-medium text-[#0c0a09] mb-1">
                              Drag and drop a screenshot here, or choose from your device
                            </p>
                            <p className="text-[13px] text-[#777169] mb-4">
                              PNG, JPG, or WebP up to 10MB · Automatically compressed &amp; sanitized
                            </p>
                            <button
                              type="button"
                              onClick={() => screenshotInputRef.current?.click()}
                              className="sphara-btn-primary focus-visible:ring-2 focus-visible:ring-[#292524]"
                            >
                              <Upload className="w-4 h-4" aria-hidden="true" />
                              <span>Choose Screenshot File</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: DEEPFAKE VIDEO */}
                  {activeTab === 'video' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="editorial-h3">Upload your video clip</h3>
                        <p className="text-[14px] text-[#777169]">
                          Check a video call recording or celebrity investment ad (.mp4, .webm) for lip-sync drift and fake uniforms.
                        </p>
                      </div>

                      <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        className="border-2 border-dashed border-[#d6d3d1] rounded-xl p-6 text-center bg-[#fafafa] hover:bg-[#f5f5f5] transition-colors"
                      >
                        <input
                          ref={videoInputRef}
                          type="file"
                          aria-label="Choose video clip file"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileSelection(f, 'video');
                          }}
                          className="hidden"
                          id="video-upload-input"
                        />

                        {uploadedFile ? (
                          <div className="space-y-4">
                            {uploadedFile.mimeType.startsWith('video/') ? (
                              <video
                                src={uploadedFile.previewUrl}
                                controls
                                aria-label={`Uploaded video clip ${uploadedFile.fileName}`}
                                className="max-h-56 mx-auto rounded-lg border border-[#e7e5e4] bg-black"
                              />
                            ) : (
                              <img
                                src={uploadedFile.previewUrl}
                                alt={`Video call frame preview for ${uploadedFile.fileName}`}
                                referrerPolicy="no-referrer"
                                className="max-h-56 mx-auto rounded-lg border border-[#e7e5e4] object-contain"
                              />
                            )}
                            <div className="flex flex-wrap items-center justify-center gap-3 text-[13px] text-[#0c0a09]">
                              <span className="font-semibold text-[#16a34a]">
                                ✓ {uploadedFile.fileName}
                              </span>
                              <span className="text-[#777169] tabular-nums">
                                ({Math.max(1, Math.round(uploadedFile.sizeBytes / 1024))} KB)
                              </span>
                              <button
                                type="button"
                                onClick={() => videoInputRef.current?.click()}
                                className="sphara-btn-secondary !h-8 !px-3.5 !text-[12px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                              >
                                Replace Video
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center py-2">
                            <div
                              aria-hidden="true"
                              className="w-11 h-11 rounded-full bg-[#ffffff] border border-[#e7e5e4] flex items-center justify-center mb-3"
                            >
                              <Video className="w-5 h-5 text-[#0c0a09]" />
                            </div>
                            <p className="text-[15px] font-medium text-[#0c0a09] mb-1">
                              Drag and drop a video clip here, or choose from your device
                            </p>
                            <p className="text-[13px] text-[#777169] mb-4">
                              MP4 or WebM up to 25MB · Detects deepfake faces &amp; staged backdrops
                            </p>
                            <button
                              type="button"
                              onClick={() => videoInputRef.current?.click()}
                              className="sphara-btn-primary focus-visible:ring-2 focus-visible:ring-[#292524]"
                            >
                              <Video className="w-4 h-4" aria-hidden="true" />
                              <span>Choose Video File</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: VOICE / CALL */}
                  {activeTab === 'audio' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="editorial-h3">Upload or record call audio</h3>
                        <p className="text-[14px] text-[#777169]">
                          Upload a call recording (.mp3, .wav, .m4a) or capture the caller live on speakerphone.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={handleDrop}
                          className="border-2 border-dashed border-[#d6d3d1] rounded-xl p-5 text-center bg-[#fafafa] flex flex-col items-center justify-center"
                        >
                          <input
                            ref={audioInputRef}
                            type="file"
                            aria-label="Choose audio recording file"
                            accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/webm,audio/ogg"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleFileSelection(f, 'audio');
                            }}
                            className="hidden"
                            id="audio-upload-input"
                          />
                          <div
                            aria-hidden="true"
                            className="w-10 h-10 rounded-full bg-[#ffffff] border border-[#e7e5e4] flex items-center justify-center mb-2"
                          >
                            <Upload className="w-4 h-4 text-[#0c0a09]" />
                          </div>
                          <p className="text-[14px] font-medium text-[#0c0a09] mb-1">
                            Upload Audio File
                          </p>
                          <p className="text-[12px] text-[#777169] mb-3">
                            .MP3, .WAV, or .M4A up to 15MB
                          </p>
                          <button
                            type="button"
                            onClick={() => audioInputRef.current?.click()}
                            className="sphara-btn-primary !h-9 !px-4 !text-[13px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                          >
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Choose Audio File</span>
                          </button>
                        </div>

                        <div className="border border-[#e7e5e4] rounded-xl p-5 text-center bg-[#fafafa] flex flex-col items-center justify-center">
                          <div
                            aria-hidden="true"
                            className="w-10 h-10 rounded-full bg-[#ffffff] border border-[#e7e5e4] flex items-center justify-center mb-2"
                          >
                            <Mic
                              className={`w-4 h-4 ${
                                isRecordingMic ? 'text-[#dc2626]' : 'text-[#0c0a09]'
                              }`}
                            />
                          </div>
                          <p className="text-[14px] font-medium text-[#0c0a09] mb-1">
                            {isRecordingMic
                              ? `Recording... (${recordingSeconds}s)`
                              : 'Record via Microphone'}
                          </p>
                          <p className="text-[12px] text-[#777169] mb-3">
                            Put call on speakerphone &amp; record
                          </p>
                          {!isRecordingMic ? (
                            <button
                              type="button"
                              onClick={startMicrophoneRecording}
                              className="sphara-btn-secondary !bg-[#ffffff] !h-9 !px-4 !text-[13px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                            >
                              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Start Recording</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={stopMicrophoneRecording}
                              className="sphara-btn-primary !bg-[#dc2626] !h-9 !px-4 !text-[13px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                            >
                              <Square className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Stop Recording</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {uploadedFile && uploadedFile.mimeType.startsWith('audio/') && (
                        <div className="p-3.5 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] flex flex-col sm:flex-row items-center justify-between gap-3">
                          <div className="text-[13px] text-[#0c0a09]">
                            <span className="font-semibold text-[#16a34a]">✓ Ready: </span>
                            <span className="font-medium">{uploadedFile.fileName}</span>
                          </div>
                          <audio
                            src={uploadedFile.previewUrl}
                            controls
                            aria-label={`Audio playback for ${uploadedFile.fileName}`}
                            className="h-8 max-w-[220px]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: MESSAGE / LINK */}
                  {activeTab === 'text' && (
                    <div className="space-y-3">
                      <div>
                        <h3 className="editorial-h3">Paste message or link</h3>
                        <p className="text-[14px] text-[#777169]">
                          Paste a suspicious SMS, WhatsApp forward, or link below, or use voice dictation.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] text-[#777169]">Quick presets:</span>
                        {SAMPLE_TEXT_MESSAGES.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setTextInput(preset.text);
                              setLastSecurityAudit(sanitizeTextInput(preset.text));
                              setFileError(null);
                              setApiError(null);
                            }}
                            className="sphara-btn-secondary !h-8 !px-3 !py-1 !text-[12px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* "Try a Real Indian Scam (1-Click Demo)" Row Directly Below Dropzone */}
                  <div className="p-3.5 rounded-xl bg-[#fafafa] border border-[#e7e5e4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold text-[#0c0a09] whitespace-nowrap">
                      Try a Real Indian Scam (1-Click Demo):
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadBuiltInScenario('digital-arrest-cbi', true)}
                        className="sphara-btn-secondary !h-8 !px-3.5 !py-1 !text-[12px] !bg-[#ffffff] focus-visible:ring-2 focus-visible:ring-[#292524]"
                      >
                        Fake CBI Notice
                      </button>
                      <button
                        type="button"
                        onClick={() => loadBuiltInScenario('ai-voice-clone-family', true)}
                        className="sphara-btn-secondary !h-8 !px-3.5 !py-1 !text-[12px] !bg-[#ffffff] focus-visible:ring-2 focus-visible:ring-[#292524]"
                      >
                        Cloned Relative Voice
                      </button>
                      <button
                        type="button"
                        onClick={() => loadBuiltInScenario('sample-text-kyc', true)}
                        className="sphara-btn-secondary !h-8 !px-3.5 !py-1 !text-[12px] !bg-[#ffffff] focus-visible:ring-2 focus-visible:ring-[#292524]"
                      >
                        Fake Bank KYC SMS
                      </button>
                    </div>
                  </div>

                  {/* Shared Accessible Textarea + Voice Dictation Helper */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="sphara-context-textarea"
                        className="block text-[13px] font-semibold text-[#0c0a09]"
                      >
                        {activeTab === 'text'
                          ? 'Suspicious Message, SMS, or Link to Check:'
                          : 'Optional context note (what did the caller or message demand?):'}
                      </label>

                      <button
                        type="button"
                        onClick={startVoiceDictationToText}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fafafa] border border-[#d6d3d1] hover:border-[#0c0a09] text-[12px] font-medium text-[#0c0a09] cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524]"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#0c0a09]" aria-hidden="true" />
                        <span>
                          {isDictatingSpeech
                            ? 'Listening... Speak now'
                            : 'Tap & Speak What Happened'}
                        </span>
                      </button>
                    </div>

                    <textarea
                      id="sphara-context-textarea"
                      rows={activeTab === 'text' ? 4 : 2}
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder={
                        activeTab === 'text'
                          ? 'Paste the SMS, WhatsApp message, UPI request, or suspicious website link here...'
                          : 'Example: "They claimed to be from Mumbai Customs / CBI and asked me to stay on video call..."'
                      }
                      className="w-full rounded-xl bg-[#fafafa] border border-[#d6d3d1] focus:border-[#0c0a09] focus:bg-[#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#292524] p-3.5 text-[14px] text-[#0c0a09] placeholder:text-[#777169] leading-[1.6] transition-colors"
                    />
                  </div>

                  {/* Live Security Warning Banner if SQL Injection or XSS is typed/pasted */}
                  {(lastSecurityAudit.sqlInjectionDetected ||
                    lastSecurityAudit.xssDetected) && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="p-3.5 rounded-xl bg-[#fffbeb] border border-[#fde68a] flex items-start gap-3"
                    >
                      <ShieldCheck
                        className="w-5 h-5 text-[#d97706] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-[13px] leading-[1.5]">
                        <p className="font-medium text-[#0c0a09]">
                          Sphara Security Shield Intercepted a Code Injection Pattern
                        </p>
                        <p className="text-[#4e4e4e]">
                          Detected: {lastSecurityAudit.blockedPatterns.join(', ')}. Payload safely neutralized.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* File Validation Error Alert */}
                  {fileError && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] flex items-start gap-3"
                    >
                      <FileWarning
                        className="w-5 h-5 text-[#dc2626] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-[13px] text-[#0c0a09]">
                        <p className="font-medium text-[#dc2626] mb-0.5">
                          File Blocked by Security &amp; MIME Shield
                        </p>
                        <p className="text-[#4e4e4e]">{fileError}</p>
                      </div>
                    </div>
                  )}

                  {/* API Error Alert */}
                  {apiError && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] flex items-start gap-3"
                    >
                      <AlertTriangle
                        className="w-5 h-5 text-[#dc2626] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-[13px] text-[#0c0a09]">
                        <p className="font-medium text-[#dc2626] mb-0.5">
                          Verification Notice
                        </p>
                        <p className="text-[#4e4e4e]">{apiError}</p>
                      </div>
                    </div>
                  )}

                  {/* Submit Action Bar inside Left Column */}
                  <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#e7e5e4]">
                    <div className="flex items-center gap-2 text-[12px] text-[#777169]">
                      <ShieldCheck
                        className="w-4 h-4 text-[#16a34a] shrink-0"
                        aria-hidden="true"
                      />
                      <span>Private ephemeral check · Zero data retained</span>
                    </div>

                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => runAnalysis()}
                      className="sphara-btn-primary !min-h-[44px] !px-6 !text-[14px] focus-visible:ring-2 focus-visible:ring-[#292524]"
                    >
                      {isAnalyzing ? (
                        <>
                          <RefreshCw
                            className="w-4 h-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Analyzing with Sphara...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          <span>Analyze Case with Sphara</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN (lg:col-span-5 — Live Verdict & Calm Action Center) */}
              <div className="lg:col-span-5">
                <VerdictReportCard
                  verdict={verdict}
                  isAnalyzing={isAnalyzing}
                  analysisPhase={analysisPhase}
                  checkedSteps={checkedSteps}
                  onToggleStep={toggleChecklistStep}
                  copiedGuardian={copiedGuardian}
                  onCopyGuardianMessage={handleCopyGuardianMessage}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE "COMMON SCAMS IN INDIA" EDUCATIONAL CARDS */}
        <ScamScenariosSection onTestScenario={loadBuiltInScenario} />

        {/* 5. OFFICIAL CYBERSECURITY CONTACT DETAILS & NATIONAL HELPLINE DIRECTORY */}
        <OfficialDirectorySection />
      </main>

      {/* 6. FOOTER WITH PROMINENT SPHARA WORDMARK, OFFICIAL HELPLINES & SECURITY SHIELD STATUS */}
      <footer className="bg-[#fafafa] py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-3">
              <span className="font-editorial text-[28px] tracking-[-0.8px] text-[#0c0a09] leading-none">
                Sphara
              </span>
              <span className="text-[12px] text-[#777169]">
                · Stage 1 AI Fraud &amp; Deepfake Shield
              </span>
            </div>
            <p className="text-[13px] leading-[1.6] text-[#4e4e4e]">
              Sphara is a Stage 1 digital safety companion built to help elders and non-tech-savvy users pause, stay calm, and verify suspicious calls, videos, screenshots, and messages before money or credentials are lost.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setShieldInspectorOpen(true);
                scrollToSection('check-media');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ffffff] border border-[#e7e5e4] text-[12px] font-medium text-[#0c0a09] hover:border-[#0c0a09] transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524]"
            >
              <Lock className="w-3.5 h-3.5 text-[#16a34a]" aria-hidden="true" />
              <span>Security &amp; Input Shield Active · Parameterized &amp; Sanitized</span>
            </button>

            <div className="text-[13px] text-[#0c0a09] tabular-nums flex items-center gap-3">
              <a
                href="tel:1930"
                className="font-semibold text-[#dc2626] hover:underline focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
              >
                National Cyber Helpline: 1930
              </a>
              <span aria-hidden="true" className="text-[#d6d3d1]">
                ·
              </span>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
              >
                cybercrime.gov.in
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
