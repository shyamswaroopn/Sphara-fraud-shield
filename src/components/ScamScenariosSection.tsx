/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 3-Up Interactive "Common Scams in India" Educational Cards for Sphara.
 */

import React from 'react';
import { COMMON_INDIAN_SCAM_SCENARIOS } from '../utils/sampleGenerator';
import type { ScamScenarioCardItem } from '../types/sphara';

interface ScamScenariosSectionProps {
  onTestScenario: (
    scenarioId: ScamScenarioCardItem['id'],
    autoRun?: boolean
  ) => void;
}

export const ScamScenariosSection = React.memo(function ScamScenariosSection({
  onTestScenario,
}: ScamScenariosSectionProps) {
  return (
    <section
      id="common-scams"
      aria-labelledby="common-scams-heading"
      className="bg-[#fafafa] py-20 px-6 border-b border-[#e7e5e4]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-[12px] font-medium tracking-[0.4px] text-[#777169] uppercase mb-2">
            Stage 1 Awareness · Know the Pattern
          </p>
          <h2 id="common-scams-heading" className="editorial-h2 mb-3">
            Common Scams in India Right Now
          </h2>
          <p className="text-[15px] leading-[1.6] text-[#4e4e4e]">
            Scammers rely on panic, fake authority, and cloned voices so you do not stop to think. Click{' '}
            <span className="text-[#0c0a09] font-semibold">Test This Scenario</span> on any card below to load a realistic sample directly into the Sphara analyzer.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {COMMON_INDIAN_SCAM_SCENARIOS.map((item) => (
            <article
              key={item.id}
              className="sphara-card p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-[12px] text-[#777169] mb-4">
                  <span>
                    {item.number}. {item.category}
                  </span>
                </div>

                <h3 className="editorial-h3 mb-3">{item.title}</h3>

                <p className="text-[14px] leading-[1.6] text-[#4e4e4e] mb-5">
                  {item.description}
                </p>

                <div className="border-t border-[#e7e5e4] pt-4 mb-6">
                  <p className="text-[12px] font-medium text-[#0c0a09] mb-2.5">
                    How to spot it immediately:
                  </p>
                  <ul className="space-y-2 text-[13px] leading-[1.5] text-[#4e4e4e]">
                    {item.warningSigns.map((sign, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#0c0a09] select-none" aria-hidden="true">
                          •
                        </span>
                        <span>{sign}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#e7e5e4]">
                <span className="text-[12px] text-[#777169]">
                  {item.modalityLabel}
                </span>
                <button
                  type="button"
                  onClick={() => onTestScenario(item.id, true)}
                  aria-label={`Test scenario: ${item.title}`}
                  className="sphara-btn-secondary !h-9 !px-4 !py-1.5 !text-[13px]"
                >
                  Test This Scenario
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
});
