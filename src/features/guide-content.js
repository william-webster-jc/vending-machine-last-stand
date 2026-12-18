// =============================================================================
// guide-content.js — assembles every guide section, in reading order, and
// flattens them into the sheets the guide screen flips through.
// =============================================================================

import { layoutSection, cleanText } from './guide-text.js';
import { goalSection, weaponsSection, scalpersSection, bossSection } from './guide-content-a.js';
import { lootSection, abilitiesSection, perksSection } from './guide-content-b.js';
import { eventsSection, modesSection, moneySection, achievementsSection } from './guide-content-c.js';

export const SECTION_BUILDERS = [
  goalSection, weaponsSection, scalpersSection, bossSection, lootSection, abilitiesSection,
  perksSection, eventsSection, modesSection, moneySection, achievementsSection,
];

export function buildGuideSections() {
  return SECTION_BUILDERS.map((build) => build());
}

// One entry per screenful: { title, lines, partNumber, partCount, sectionIndex }.
export function buildGuideSheets() {
  const sheets = [];
  buildGuideSections().forEach((section, sectionIndex) => {
    const parts = layoutSection(section);
    parts.forEach((lines, partIndex) => {
      sheets.push({
        title: cleanText(section.title),
        lines,
        partNumber: partIndex + 1,
        partCount: parts.length,
        sectionIndex,
      });
    });
  });
  return sheets;
}
