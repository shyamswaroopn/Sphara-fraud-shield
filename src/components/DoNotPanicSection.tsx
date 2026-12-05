/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Calm Reassurance & "What You Must NOT Do Right At This Moment" Section for Sphara.
 */

import React from 'react';
import { Ban, HeartHandshake, PhoneCall } from 'lucide-react';

const DO_NOT_DO_RIGHT_NOW_ITEMS = [
  {
    number: '01',
    title: 'DO NOT share any OTP, UPI PIN, or bank password',
    detail:
      'No genuine bank officer, government department, or courier company will ever ask you to read out a 4-digit or 6-digit OTP or enter your UPI PIN to "verify" or "unfreeze" an account.',
  },
  {
    number: '02',
    title: 'DO NOT transfer money to any "Verification" or "RBI" account',
    detail:
      'Police, CBI, Courts, and RBI never have "escrow verification accounts" where you deposit money to prove your innocence. Any demand for a refundable security deposit is 100% fraud.',
  },
  {
    number: '03',
    title: 'DO NOT stay on a video call with "Police", "CBI", or "Customs"',
    detail:
      '"Digital Arrest" does not exist in Indian law. Real officers never interrogate or arrest anyone on WhatsApp or Skype video calls. You are completely safe to hang up the call right now.',
  },
  {
    number: '04',
    title: 'DO NOT install .APK files or screen-sharing apps',
    detail:
      'Never tap links ending in .apk and never open apps like AnyDesk, TeamViewer, or RustDesk while talking to a stranger—they let scammers see your screen and bank OTPs.',
  },
];

interface DoNotPanicSectionProps {
  onScrollToAnalyzer: () => void;
}

export const DoNotPanicSection = React.memo(function DoNotPanicSection({
  onScrollToAnalyzer,
}: DoNotPanicSectionProps) {
  return (
    <section
      id="do-not-panic"
      aria-labelledby="do-not-panic-heading"
      className="bg-[#ffffff] py-14 px-6 border-b border-[#e7e5e4]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="p-6 md:p-8 rounded-2xl bg-[#fafafa] border border-[#e7e5e4]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 mb-6 border-b border-[#e7e5e4]">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a] text-[12px] font-semibold tracking-[0.3px]">
                <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                <span>FIRST STEP: DO NOT PANIC — TAKE A SLOW BREATH</span>
              </div>
              <h2 id="do-not-panic-heading" className="editorial-h2">
                You Are Safe. Here Is What You Must NOT Do Right At This Moment:
              </h2>
              <p className="text-[16px] leading-[1.6] text-[#4e4e4e]">
                Whether a caller is wearing a uniform on video, threatening your family, or warning that your bank account will close in 10 minutes—
                <strong>
                  nothing bad will happen to you if you simply pause and disconnect the call.
                </strong>
              </p>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <a
                href="tel:1930"
                aria-label="Dial 1930 National Cybercrime Emergency Helpline"
                className="sphara-btn-primary !bg-[#dc2626] hover:!bg-[#b91c1c] justify-center"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Emergency Helpline: Dial 1930</span>
              </a>
              <button
                type="button"
                onClick={onScrollToAnalyzer}
                className="sphara-btn-secondary !bg-[#ffffff] justify-center"
              >
                <span>Upload File or Message Below</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DO_NOT_DO_RIGHT_NOW_ITEMS.map((item) => (
              <div
                key={item.number}
                className="p-5 rounded-xl bg-[#ffffff] border border-[#e7e5e4] flex items-start gap-4"
              >
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-[#fef2f2] border border-[#fecaca] flex items-center justify-center shrink-0 mt-0.5"
                >
                  <Ban className="w-4 h-4 text-[#dc2626]" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#0c0a09] mb-1.5 font-sans">
                    {item.title}
                  </h3>
                  <p className="text-[14px] leading-[1.6] text-[#4e4e4e]">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});
