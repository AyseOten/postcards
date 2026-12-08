import type { CountryCode } from '../types';
import { isSchengen } from './schengen';

/**
 * Short-stay Schengen visas applied for at each member's consulates in Türkiye (2026-12-08, for the
 * "Kısaca" card). Source: European Commission, DG Migration and Home Affairs, "Visa statistics
 * for consulates 2024" (the latest published year), rows where the consulate is in Türkiye.
 * Reused under the Commission's reuse policy (Decision 2011/833/EU, CC BY 4.0).
 * Iceland and Liechtenstein have no consulate there. Bulgaria and Romania joined on 31 March 2024,
 * so their numbers cover April–December. Update the year, the numbers and `checked` together.
 */
export const SCHENGEN_VISA_STATS_SOURCE = {
  year: 2024,
  checked: '2026-12',
  url: 'https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/short-stay-visas-issued-schengen-countries_en',
} as const;

interface RawStats {
  applied: number;
  /** Uniform visas issued, multiple-entry ones included. */
  issued: number;
  multipleEntry: number;
  /** Visas with limited territorial validity. */
  limited: number;
  notIssued: number;
}

const STATS: Partial<Record<CountryCode, RawStats>> = {
  AT: { applied: 23171, issued: 18390, multipleEntry: 8811, limited: 3, notIssued: 4778 },
  BE: { applied: 10237, issued: 8307, multipleEntry: 5788, limited: 10, notIssued: 1753 },
  BG: { applied: 48902, issued: 39928, multipleEntry: 22908, limited: 5663, notIssued: 5250 },
  CH: { applied: 23034, issued: 20406, multipleEntry: 14569, limited: 89, notIssued: 2539 },
  CZ: { applied: 21118, issued: 16026, multipleEntry: 6584, limited: 6, notIssued: 5086 },
  DE: { applied: 215506, issued: 170260, multipleEntry: 160274, limited: 46, notIssued: 44771 },
  DK: { applied: 10561, issued: 6947, multipleEntry: 1763, limited: 3, notIssued: 3664 },
  EE: { applied: 2006, issued: 1404, multipleEntry: 537, limited: 0, notIssued: 600 },
  ES: { applied: 44418, issued: 39011, multipleEntry: 9301, limited: 141, notIssued: 2854 },
  FI: { applied: 4827, issued: 3716, multipleEntry: 1216, limited: 6, notIssued: 1041 },
  FR: { applied: 151640, issued: 129947, multipleEntry: 47901, limited: 26, notIssued: 21390 },
  GR: { applied: 296377, issued: 264312, multipleEntry: 195937, limited: 11, notIssued: 31472 },
  HR: { applied: 4655, issued: 3240, multipleEntry: 1984, limited: 6, notIssued: 1315 },
  HU: { applied: 30302, issued: 24550, multipleEntry: 17181, limited: 2, notIssued: 5752 },
  IT: { applied: 117432, issued: 106193, multipleEntry: 71799, limited: 86, notIssued: 11153 },
  LT: { applied: 3044, issued: 2063, multipleEntry: 1244, limited: 7, notIssued: 960 },
  LU: { applied: 2923, issued: 2388, multipleEntry: 2191, limited: 0, notIssued: 466 },
  LV: { applied: 1303, issued: 995, multipleEntry: 490, limited: 6, notIssued: 296 },
  MT: { applied: 6403, issued: 4528, multipleEntry: 2270, limited: 3, notIssued: 1751 },
  NL: { applied: 97006, issued: 84240, multipleEntry: 44110, limited: 41, notIssued: 11792 },
  NO: { applied: 6439, issued: 4807, multipleEntry: 2334, limited: 0, notIssued: 1632 },
  PL: { applied: 8875, issued: 6742, multipleEntry: 3804, limited: 3, notIssued: 2128 },
  PT: { applied: 2163, issued: 1975, multipleEntry: 1206, limited: 1, notIssued: 58 },
  RO: { applied: 15458, issued: 14764, multipleEntry: 9537, limited: 7, notIssued: 605 },
  SE: { applied: 18160, issued: 12370, multipleEntry: 5956, limited: 2, notIssued: 5422 },
  SI: { applied: 5016, issued: 3622, multipleEntry: 3614, limited: 13, notIssued: 1403 },
  SK: { applied: 2941, issued: 2744, multipleEntry: 2274, limited: 6, notIssued: 198 },
};

export interface SchengenVisaStats {
  year: number;
  applied: number;
  /** Multiple-entry visas among the visas issued, 0–1. */
  multipleEntryShare: number;
  /** Applications not granted a visa, 0–1, as the Commission counts it. */
  refusalRate: number;
}

/** The numbers for a Schengen member's consulates in Türkiye, or undefined for anyone else. */
export function getSchengenVisaStats(code: CountryCode): SchengenVisaStats | undefined {
  const raw = STATS[code];
  if (!raw || !isSchengen(code) || raw.issued === 0) return undefined;
  return {
    year: SCHENGEN_VISA_STATS_SOURCE.year,
    applied: raw.applied,
    multipleEntryShare: raw.multipleEntry / raw.issued,
    refusalRate: raw.notIssued / (raw.issued + raw.limited + raw.notIssued),
  };
}
