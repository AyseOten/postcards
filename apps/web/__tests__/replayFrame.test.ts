import { replayScript, type CountryMark, type Trip } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { drawReplayFrame, REPLAY_HEIGHT, SAFE_BOTTOM, SAFE_TOP } from '../lib/replay/frame';
import { replayLineText } from '../lib/replay/text';

/** A canvas context that records what was written, for the scenes' texts. */
function recordingContext() {
  const texts: { text: string; y: number }[] = [];
  // Follows translate, save and restore, so text inside a stamp gets its place on the frame.
  let dy = 0;
  const stack: number[] = [];
  const target: Record<string, unknown> = {
    fillText: (text: string, _x: number, y: number) => texts.push({ text, y: y + dy }),
    measureText: (text: string) => ({ width: text.length * 10 }),
    translate: (_x: number, y: number) => {
      dy += y;
    },
    save: () => stack.push(dy),
    restore: () => {
      dy = stack.pop() ?? 0;
    },
  };
  const ctx = new Proxy(target, {
    get: (obj, key: string) => (key in obj ? obj[key] : () => undefined),
    set: (obj, key: string, value) => ((obj[key] = value), true),
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts };
}

beforeAll(() => {
  // jsdom has no Path2D; the frame only hands it to the context.
  (globalThis as { Path2D?: unknown }).Path2D = function Path2D() {};
});

const m = getMessages('tr');
const at = '2026-01-01T00:00:00.000Z';
const trip = (id: string, start: string, end: string, extra: Partial<Trip>): Trip => ({
  id,
  title: 'x',
  start,
  end,
  stops: [],
  flights: [],
  expenses: [],
  createdAt: at,
  updatedAt: at,
  ...extra,
});
const script = replayScript(
  2026,
  [
    trip('a', '2026-04-04', '2026-04-15', {
      stops: [{ id: 's', countryCode: 'JP' }],
      flights: [{ id: 'f', from: 'IST', to: 'NRT' }],
    }),
    trip('b', '2026-07-01', '2026-07-08', { stops: [{ id: 't', countryCode: 'IT' }] }),
  ],
  [] as CountryMark[],
  '2026-12-10',
);
if (!script) throw new Error('no script');

const input = {
  script,
  line: (key: string) => {
    const line = script.lines.find((l) => l.key === key);
    return line ? replayLineText(line, m, 'tr') : undefined;
  },
  name: (code: string) => ({ JP: 'Japonya', IT: 'İtalya' })[code] ?? code,
  labels: m.replay.labels,
  brand: 'Postcards',
  domain: 'postcardsfrom.world',
  font: (weight: number, size: number) => `${weight} ${size}px sans-serif`,
  numberFormat: new Intl.NumberFormat('tr'),
};

const draw = (ms: number) => {
  const { ctx, texts } = recordingContext();
  drawReplayFrame(ctx, input as never, ms);
  return texts;
};

describe('Replay frames (spec §5.2)', () => {
  it('opens with the year and the brand', () => {
    expect(draw(1000).map((t) => t.text)).toEqual(['2026', '2026 seyahatlerim', 'Postcards']);
  });

  it('shows the countries line over the globe, then each trip with its countries', () => {
    expect(draw(4000).map((t) => t.text)).toEqual([expect.stringContaining('2 ülke')]);
    expect(draw(7000).map((t) => t.text)[0]).toBe('Japonya');
    expect(draw(9500).map((t) => t.text)[0]).toBe('İtalya');
  });

  it('counts the numbers up to their values', () => {
    const end = draw(12_900).map((t) => t.text);
    expect(end).toContain('2');
    expect(end).toContain(m.replay.labels.countries);
    expect(end).toContain(m.replay.labels.km);
    const start = draw(10_000).map((t) => t.text);
    expect(start.filter((t) => t === '0').length).toBeGreaterThan(0);
  });

  it('ends with the stamps, the closing line and the domain', () => {
    const texts = draw(14_900).map((t) => t.text);
    expect(texts).toContain(m.replay.lines.ending);
    expect(texts).toContain('postcardsfrom.world');
  });

  it('keeps every line inside Instagram’s safe area', () => {
    for (let ms = 0; ms < 15_000; ms += 250) {
      for (const { text, y } of draw(ms)) {
        expect([text, y >= SAFE_TOP && y <= SAFE_BOTTOM]).toEqual([text, true]);
      }
    }
    expect(SAFE_BOTTOM).toBe(REPLAY_HEIGHT - 340);
  });
});
