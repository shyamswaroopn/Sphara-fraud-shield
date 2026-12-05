/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Official Government of India Cybersecurity Helplines & Contact Details Directory.
 */

import React from 'react';
import {
  Building2,
  ExternalLink,
  Globe,
  Mail,
  PhoneCall,
} from 'lucide-react';
import { OFFICIAL_CYBER_CONTACTS } from '../utils/sampleGenerator';

export const OfficialDirectorySection = React.memo(
  function OfficialDirectorySection() {
    return (
      <section
        id="emergency-help"
        aria-labelledby="emergency-help-heading"
        className="bg-[#f5f5f5] py-20 px-6 border-b border-[#e7e5e4]"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-[12px] font-medium tracking-[0.4px] text-[#777169] uppercase mb-2">
                Official Government of India Cybersecurity Directory
              </p>
              <h2 id="emergency-help-heading" className="editorial-h2 mb-3">
                Official Cybersecurity Helplines &amp; Contact Details
              </h2>
              <p className="text-[15px] leading-[1.6] text-[#4e4e4e]">
                Save these verified government helpline numbers and portals. Never call phone numbers sent to you inside a suspicious SMS—only use official government contacts below.
              </p>
            </div>

            <div className="sphara-card p-5 bg-[#ffffff] flex items-center gap-5 shrink-0">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.4px] text-[#dc2626]">
                  24×7 Toll-Free National Cyber Helpline
                </p>
                <p className="text-[32px] font-semibold text-[#0c0a09] tabular-nums leading-tight">
                  1930
                </p>
                <p className="text-[12px] text-[#777169]">
                  Ministry of Home Affairs (I4C)
                </p>
              </div>
              <a
                href="tel:1930"
                aria-label="Call 1930 National Cybercrime Helpline now"
                className="sphara-btn-primary !bg-[#dc2626] hover:!bg-[#b91c1c]"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call 1930 Now</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {OFFICIAL_CYBER_CONTACTS.map((contact, idx) => (
              <div
                key={idx}
                className="sphara-card p-6 bg-[#ffffff] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold tracking-[0.4px] text-[#777169] uppercase">
                      {contact.badge}
                    </span>
                  </div>
                  <h3 className="editorial-h3 mb-2">{contact.organization}</h3>
                  <p className="text-[14px] leading-[1.6] text-[#4e4e4e] mb-4">
                    {contact.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#e7e5e4] flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 text-[13px]">
                    {contact.isPhone ? (
                      <div className="flex items-center gap-2 text-[#0c0a09] font-semibold tabular-nums">
                        <PhoneCall className="w-4 h-4 text-[#dc2626]" aria-hidden="true" />
                        <span>Helpline: {contact.numberOrContact}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-[#0c0a09] font-medium">
                        <Building2 className="w-4 h-4 text-[#0c0a09]" aria-hidden="true" />
                        <span>Portal: {contact.numberOrContact}</span>
                      </div>
                    )}

                    {contact.email && (
                      <div className="flex items-center gap-2 text-[#4e4e4e]">
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <a
                          href={`mailto:${contact.email}`}
                          className="hover:underline"
                        >
                          {contact.email}
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {contact.isPhone && (
                      <a
                        href={`tel:${contact.numberOrContact}`}
                        className="sphara-btn-primary !h-9 !px-4 !text-[13px]"
                      >
                        <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Call {contact.numberOrContact}</span>
                      </a>
                    )}
                    <a
                      href={contact.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sphara-btn-secondary !h-9 !px-4 !text-[13px]"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{contact.websiteLabel}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="sphara-card p-6">
              <p className="text-[12px] text-[#777169] mb-2">Rule 01 · Law Enforcement</p>
              <h3 className="editorial-h3 mb-2">
                &ldquo;Digital Arrest&rdquo; Does Not Exist in Indian Law
              </h3>
              <p className="text-[14px] leading-[1.6] text-[#4e4e4e]">
                Police, CBI, Customs, RBI, and Narcotics officers never interrogate citizens on WhatsApp or Skype video calls, never send warrants on chat, and never ask you to transfer money to an &ldquo;escrow verification account.&rdquo;
              </p>
            </div>

            <div className="sphara-card p-6">
              <p className="text-[12px] text-[#777169] mb-2">Rule 02 · Family Voices</p>
              <h3 className="editorial-h3 mb-2">
                Hang Up and Call Their Saved Number Directly
              </h3>
              <p className="text-[14px] leading-[1.6] text-[#4e4e4e]">
                AI tools can clone anyone’s voice from a 5-second Instagram or WhatsApp video. If a relative’s voice begs for urgent hospital or bail money from a strange number, hang up and call your relative directly.
              </p>
            </div>

            <div className="sphara-card p-6">
              <p className="text-[12px] text-[#777169] mb-2">Rule 03 · Golden Hour Action</p>
              <h3 className="editorial-h3 mb-2">
                Dial 1930 Within the Golden Hour If Money Was Sent
              </h3>
              <p className="text-[14px] leading-[1.6] text-[#4e4e4e]">
                If you or an elder family member accidentally transferred money or shared an OTP, dial{' '}
                <strong className="text-[#0c0a09] tabular-nums">1930</strong> immediately so the Citizen Financial Cyber Fraud Reporting system can freeze the fraudster’s bank account.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }
);
