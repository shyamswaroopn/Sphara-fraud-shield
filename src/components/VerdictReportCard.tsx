/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Persistent Sticky Safety Report Card for Sphara (Right Column: lg:col-span-5).
 * Handles three states cleanly inside an aria-live="polite" region:
 * 1. Idle State: Calm visual checklist of what Sphara checks
 * 2. Analyzing State: Smooth step-by-step progress indicator
 * 3. Result State: Risk Meter, Why This Is Risky clues, 3 Calm Next Steps,
 *    Copy Alert for Family ink pill button, and Call 1930 / Report on Chakshu strip.
 */

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HeartHandshake,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { ForensicVerdict } from '../types/sphara';

interface VerdictReportCardProps {
  verdict: ForensicVerdict | null;
  isAnalyzing: boolean;
  analysisPhase: 1 | 2 | 3;
  checkedSteps: Record<number, boolean>;
  onToggleStep: (index: number) => void;
  copiedGuardian: boolean;
  onCopyGuardianMessage: () => void;
}

const IDLE_CHECKLIST_ITEMS = [
  {
    title: 'Authority Impersonation',
    detail:
      'Detects fake CBI, Mumbai Customs, TRAI, Police, or RBI warrant threats ("Digital Arrest").',
  },
  {
    title: 'Deepfake Voice/Video Clues',
    detail:
      'Flags synthetic vocal cadence, cloned relative voices, lip-sync drift, and staged studio backdrops.',
  },
  {
    title: 'Urgency & Fear Traps',
    detail:
      'Identifies psychological coercion scripts demanding immediate UPI transfers or secrecy.',
  },
  {
    title: 'Malicious Links',
    detail:
      'Catches spoofed bank KYC domains, .APK screen-sharing traps, and code/SQL injection payloads.',
  },
];

const ANALYZING_STEPS = [
  { phase: 1, label: 'Sanitizing input...' },
  { phase: 2, label: 'Checking deepfake & scam signals...' },
  { phase: 3, label: 'Preparing calm advice...' },
] as const;

export const VerdictReportCard = React.memo(function VerdictReportCard({
  verdict,
  isAnalyzing,
  analysisPhase,
  checkedSteps,
  onToggleStep,
  copiedGuardian,
  onCopyGuardianMessage,
}: VerdictReportCardProps) {
  const colors = useMemo(() => {
    if (!verdict || verdict.riskLevel === 'HIGH RISK SCAM') {
      return {
        badgeBg: '#fef2f2',
        badgeBorder: '#fecaca',
        badgeText: '#dc2626',
        accentHex: '#dc2626',
      };
    }
    if (verdict.riskLevel === 'SUSPICIOUS') {
      return {
        badgeBg: '#fffbeb',
        badgeBorder: '#fde68a',
        badgeText: '#d97706',
        accentHex: '#d97706',
      };
    }
    return {
      badgeBg: '#f0fdf4',
      badgeBorder: '#bbf7d0',
      badgeText: '#16a34a',
      accentHex: '#16a34a',
    };
  }, [verdict]);

  const whatsappShareUrl = useMemo(() => {
    const msg = verdict?.guardianMessage || '';
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }, [verdict?.guardianMessage]);

  return (
    <aside
      role="region"
      aria-label="Sphara Forensic Safety Verdict"
      aria-live="polite"
      aria-atomic="true"
      className="lg:sticky lg:top-24 sphara-card p-6 bg-[#ffffff]"
    >
      {/* Top Card Header */}
      <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#e7e5e4]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.48px] text-[#777169]">
            Live Verdict &amp; Calm Action Center
          </p>
          <h3 className="editorial-h3 !text-[24px]">Sphara Safety Report Card</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fafafa] border border-[#e7e5e4] text-[11px] font-medium text-[#0c0a09] whitespace-nowrap shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-[#16a34a]" aria-hidden="true" />
          <span>Stage 1 Shield</span>
        </span>
      </div>

      {/* STATE 1: IDLE STATE */}
      {!isAnalyzing && !verdict && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#fafafa] border border-[#e7e5e4]">
            <p className="text-[14px] font-medium text-[#0c0a09] mb-1">
              Ready when you are. Take your time.
            </p>
            <p className="text-[13px] leading-[1.55] text-[#4e4e4e]">
              Upload a file, paste a message, or click any <strong>1-Click Demo</strong> on the left. Your calm safety report will appear right here.
            </p>
          </div>

          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#0c0a09] mb-3">
              What Sphara Checks Automatically
            </p>
            <ul className="space-y-2.5">
              {IDLE_CHECKLIST_ITEMS.map((item) => (
                <li
                  key={item.title}
                  className="p-3.5 rounded-xl bg-[#fafafa] border border-[#e7e5e4] flex items-start gap-3"
                >
                  <div
                    aria-hidden="true"
                    className="w-5 h-5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] flex items-center justify-center shrink-0 mt-0.5"
                  >
                    <Check className="w-3 h-3 text-[#16a34a]" />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-[#0c0a09]">
                      {item.title}
                    </p>
                    <p className="text-[13px] leading-[1.5] text-[#4e4e4e]">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#e7e5e4] flex items-center justify-between gap-3 text-[12px] text-[#777169]">
            <span>Need immediate human help?</span>
            <a
              href="tel:1930"
              className="font-semibold text-[#dc2626] hover:underline inline-flex items-center gap-1 tabular-nums whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#292524] rounded"
            >
              <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dial 1930 Helpline</span>
            </a>
          </div>
        </div>
      )}

      {/* STATE 2: ANALYZING STATE */}
      {isAnalyzing && (
        <div className="py-6 space-y-5">
          <div className="p-4 rounded-xl bg-[#fafafa] border border-[#e7e5e4] flex items-center gap-3">
            <RefreshCw
              className="w-5 h-5 text-[#0c0a09] animate-spin shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-[15px] font-semibold text-[#0c0a09]">
                Please stay calm and do not pay anyone...
              </p>
              <p className="text-[13px] text-[#4e4e4e]">
                Sphara is inspecting your evidence right now.
              </p>
            </div>
          </div>

          <ol className="space-y-3" aria-label="Analysis progress steps">
            {ANALYZING_STEPS.map((item) => {
              const isCompleted = analysisPhase > item.phase;
              const isCurrent = analysisPhase === item.phase;
              return (
                <li
                  key={item.phase}
                  className={`p-3.5 rounded-xl border flex items-center gap-3 transition-colors ${
                    isCurrent
                      ? 'bg-[#ffffff] border-[#0c0a09] text-[#0c0a09] font-semibold'
                      : isCompleted
                      ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#0c0a09]'
                      : 'bg-[#fafafa] border-[#e7e5e4] text-[#777169]'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] shrink-0 ${
                      isCompleted
                        ? 'bg-[#16a34a] text-white'
                        : isCurrent
                        ? 'bg-[#292524] text-white'
                        : 'bg-[#e7e5e4] text-[#4e4e4e]'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.phase}
                  </div>
                  <span className="text-[14px]">{item.label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* STATE 3: RESULT STATE */}
      {verdict && !isAnalyzing && (
        <div className="space-y-5">
          {/* Risk Meter Box */}
          <div className="p-4 rounded-xl bg-[#fafafa] border border-[#e7e5e4] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[12px] font-semibold tracking-[0.4px] whitespace-nowrap"
                style={{
                  backgroundColor: colors.badgeBg,
                  borderColor: colors.badgeBorder,
                  color: colors.badgeText,
                }}
              >
                {verdict.riskLevel === 'LIKELY SAFE' ? (
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{verdict.riskLevel}</span>
              </div>

              <div className="text-right">
                <span className="text-[11px] uppercase tracking-[0.4px] text-[#777169] mr-1.5">
                  Risk Meter:
                </span>
                <span
                  className="text-[20px] font-semibold tabular-nums"
                  style={{ color: colors.accentHex }}
                >
                  {verdict.confidenceScore}%
                </span>
              </div>
            </div>

            {/* Visual Meter Bar */}
            <div
              aria-hidden="true"
              className="w-full h-2 rounded-full bg-[#e7e5e4] overflow-hidden"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(8, Math.min(100, verdict.confidenceScore))}%`,
                  backgroundColor: colors.accentHex,
                }}
              />
            </div>

            <div>
              <h4 className="editorial-h3 !text-[24px]">{verdict.scamType}</h4>
              <p className="text-[13px] text-[#4e4e4e] mt-1 flex items-center gap-1.5">
                <HeartHandshake
                  className="w-4 h-4 text-[#16a34a] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong>Do not panic.</strong> You paused before paying—you are in control.
                </span>
              </p>
            </div>
          </div>

          {/* Bulleted "Why This Is Risky" Clues */}
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#0c0a09] mb-2.5">
              Why This Is Risky
            </p>
            <ul className="space-y-2">
              {verdict.deepfakeSignals.map((signal, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-[#fafafa] border border-[#e7e5e4] text-[13px] leading-[1.55] text-[#4e4e4e] flex items-start gap-2.5"
                >
                  <span
                    className="font-semibold tabular-nums text-[12px] shrink-0 mt-0.5"
                    style={{ color: colors.accentHex }}
                  >
                    •
                  </span>
                  <span>{signal}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3 Calm Next Steps */}
          <div>
            <div className="mb-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#0c0a09]">
                3 Calm Next Steps
              </p>
              <p className="text-[12px] text-[#777169]">
                Tap each step as you complete it:
              </p>
            </div>

            <div className="space-y-2" role="group" aria-label="3 Calm Next Steps">
              {verdict.calmAdvice.map((step, idx) => {
                const isDone = !!checkedSteps[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    onClick={() => onToggleStep(idx)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer focus-visible:ring-2 focus-visible:ring-[#292524] ${
                      isDone
                        ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#0c0a09]'
                        : 'bg-[#ffffff] border-[#e7e5e4] hover:border-[#0c0a09] text-[#0c0a09]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                        isDone
                          ? 'bg-[#16a34a] border-[#16a34a] text-white'
                          : 'border-[#d6d3d1] bg-white'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <span
                      className={`text-[14px] leading-[1.5] ${
                        isDone ? 'line-through text-[#777169]' : 'font-medium'
                      }`}
                    >
                      {step}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Copy Alert for Family + WhatsApp */}
          <div className="p-4 rounded-xl bg-[#fafafa] border border-[#e7e5e4] space-y-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#0c0a09]">
              Alert a Trusted Family Member
            </p>
            <p className="text-[13px] leading-[1.55] text-[#4e4e4e] bg-[#ffffff] p-3 rounded-lg border border-[#e7e5e4]">
              &ldquo;{verdict.guardianMessage}&rdquo;
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onCopyGuardianMessage}
                className="sphara-btn-primary flex-1 justify-center focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                {copiedGuardian ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Copied Alert for Family</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Alert for Family</span>
                  </>
                )}
              </button>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sphara-btn-secondary justify-center focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <MessageCircle
                  className="w-4 h-4 text-[#16a34a]"
                  aria-hidden="true"
                />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Direct Call 1930 / Report on Chakshu Action Strip */}
          <div className="pt-4 border-t border-[#e7e5e4] space-y-2.5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#0c0a09]">
              Call 1930 / Report on Chakshu
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="tel:1930"
                className="sphara-btn-primary !bg-[#dc2626] hover:!bg-[#b91c1c] w-full justify-center focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call 1930 Helpline</span>
              </a>
              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
                className="sphara-btn-secondary w-full justify-center focus-visible:ring-2 focus-visible:ring-[#292524]"
              >
                <span>Report on Chakshu</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
});
