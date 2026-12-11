/**
 * Common airlines with their official sites (owner, 2026-12-11: "Turkish Airlines ya da Singapore
 * Airlines seçtirelim, sitesine gitsin"). A short hand-made list: no paid API and no live data.
 * The airline is found from the flight number's IATA prefix ("TK 1846") or from its name.
 */
export interface Airline {
  /** IATA designator, two characters ("TK", "U2"). */
  code: string;
  name: string;
  /** The airline's own site, https only. */
  url: string;
  /** Other names people type ("THY", "Türk Hava Yolları"). */
  aliases?: readonly string[];
}

export const AIRLINES: readonly Airline[] = [
  {
    code: 'TK',
    name: 'Turkish Airlines',
    url: 'https://www.turkishairlines.com',
    aliases: ['Türk Hava Yolları', 'THY'],
  },
  { code: 'PC', name: 'Pegasus', url: 'https://www.flypgs.com' },
  { code: 'VF', name: 'AJet', url: 'https://ajet.com' },
  { code: 'XQ', name: 'SunExpress', url: 'https://www.sunexpress.com' },
  { code: 'SQ', name: 'Singapore Airlines', url: 'https://www.singaporeair.com' },
  { code: 'EK', name: 'Emirates', url: 'https://www.emirates.com' },
  { code: 'QR', name: 'Qatar Airways', url: 'https://www.qatarairways.com' },
  { code: 'EY', name: 'Etihad Airways', url: 'https://www.etihad.com' },
  { code: 'LH', name: 'Lufthansa', url: 'https://www.lufthansa.com' },
  { code: 'LX', name: 'SWISS', url: 'https://www.swiss.com' },
  { code: 'OS', name: 'Austrian Airlines', url: 'https://www.austrian.com' },
  { code: 'BA', name: 'British Airways', url: 'https://www.britishairways.com' },
  { code: 'AF', name: 'Air France', url: 'https://www.airfrance.com' },
  { code: 'KL', name: 'KLM', url: 'https://www.klm.com' },
  { code: 'AZ', name: 'ITA Airways', url: 'https://www.ita-airways.com' },
  { code: 'IB', name: 'Iberia', url: 'https://www.iberia.com' },
  { code: 'TP', name: 'TAP Air Portugal', url: 'https://www.flytap.com' },
  { code: 'LO', name: 'LOT Polish Airlines', url: 'https://www.lot.com' },
  { code: 'A3', name: 'Aegean Airlines', url: 'https://www.aegeanair.com' },
  { code: 'FR', name: 'Ryanair', url: 'https://www.ryanair.com' },
  { code: 'U2', name: 'easyJet', url: 'https://www.easyjet.com' },
  { code: 'W6', name: 'Wizz Air', url: 'https://wizzair.com' },
  { code: 'NH', name: 'ANA', url: 'https://www.ana.co.jp' },
  { code: 'JL', name: 'Japan Airlines', url: 'https://www.jal.com' },
  { code: 'KE', name: 'Korean Air', url: 'https://www.koreanair.com' },
  { code: 'CX', name: 'Cathay Pacific', url: 'https://www.cathaypacific.com' },
  { code: 'SV', name: 'Saudia', url: 'https://www.saudia.com' },
  { code: 'MS', name: 'EgyptAir', url: 'https://www.egyptair.com' },
  { code: 'QF', name: 'Qantas', url: 'https://www.qantas.com' },
  { code: 'AA', name: 'American Airlines', url: 'https://www.aa.com' },
  { code: 'DL', name: 'Delta Air Lines', url: 'https://www.delta.com' },
  { code: 'UA', name: 'United Airlines', url: 'https://www.united.com' },
];

/** Every name an airline goes by, folded for matching. */
const namesOf = (a: Airline) => [a.name, ...(a.aliases ?? [])].map(fold);

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** The airline with this IATA code. */
export function getAirline(code: string): Airline | undefined {
  const upper = code.trim().toUpperCase();
  return AIRLINES.find((a) => a.code === upper);
}

/** The airline of a flight number such as "TK1846" or "u2 8123". */
export function airlineOfFlightNumber(flightNumber: string): Airline | undefined {
  const match = /^\s*([A-Z0-9]{2})\s*\d/i.exec(flightNumber);
  return match?.[1] ? getAirline(match[1]) : undefined;
}

/** Airlines whose name or code starts with (or whose name contains) what was typed. */
export function searchAirlines(query: string, limit = 4): Airline[] {
  const q = fold(query);
  if (!q) return [];
  const starts = AIRLINES.filter(
    (a) => namesOf(a).some((n) => n.startsWith(q)) || a.code.toLowerCase() === q,
  );
  const contains = AIRLINES.filter(
    (a) => !starts.includes(a) && namesOf(a).some((n) => n.includes(q)),
  );
  return [...starts, ...contains].slice(0, limit);
}

/**
 * A flight's airline: the typed name when it is one we know, otherwise the flight number's
 * prefix. Unknown airlines give undefined (the typed name still shows, without a link).
 */
export function airlineOf(flight: {
  airline?: string;
  flightNumber?: string;
}): Airline | undefined {
  if (flight.airline) {
    const name = fold(flight.airline);
    const byName = AIRLINES.find((a) => namesOf(a).includes(name));
    if (byName) return byName;
  }
  return flight.flightNumber ? airlineOfFlightNumber(flight.flightNumber) : undefined;
}
