import { replayScript, type Trip } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { replayLineText } from '../lib/replay/text';

const at = '2026-01-01T00:00:00.000Z';
const trips: Trip[] = [
  {
    id: 'jp',
    title: 'x',
    start: '2026-04-04',
    end: '2026-04-15',
    stops: [{ id: 'a', countryCode: 'JP' }],
    flights: [{ id: 'f', from: 'IST', to: 'HND', date: '2026-04-04' }],
    expenses: [],
    createdAt: at,
    updatedAt: at,
  },
];

describe('Replay lines from templates (Replay spec §5.3)', () => {
  const script = replayScript(2026, trips, [], '2026-12-09');
  const lines = (locale: 'tr' | 'en') =>
    script?.lines.map((l) => replayLineText(l, getMessages(locale), locale)) ?? [];

  it('writes Turkish lines with country names in Turkish', () => {
    expect(lines('tr')).toEqual([
      '2026 seyahatlerim',
      '1 ülke, 1 kıta.',
      'İlk kez Japonya.',
      'En uzun uçuş: Türkiye → Japonya, 8.960 km.',
      '12 gün yolda.',
      'Dünyam, anılarım. Postcards ile.',
    ]);
  });

  it('writes English lines with singular and plural right', () => {
    expect(lines('en')).toEqual([
      'My 2026 in travel',
      '1 country, 1 continent.',
      'First time in Japan.',
      'Longest flight: Türkiye → Japan, 8,960 km.',
      '12 days on the road.',
      'My world, my memories. Made with Postcards.',
    ]);
  });
});
