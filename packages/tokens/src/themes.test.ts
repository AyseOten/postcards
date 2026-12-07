import { relativeLuminance } from './color';
import { palette } from './palette';
import { colorDifference, VISION_TYPES } from './vision';
import { COMPARE_KEYS, STATUS_KEYS, THEMES, themes } from './themes';

const HEX = /^#[0-9A-F]{6}$/;

describe('palette', () => {
  it('uses uppercase #RRGGBB values', () => {
    for (const value of Object.values(palette)) expect(value).toMatch(HEX);
  });
});

describe('themes', () => {
  it('defines the same keys in every theme', () => {
    const shape = (name: (typeof THEMES)[number]) => ({
      colors: Object.keys(themes[name].colors).sort(),
      status: STATUS_KEYS.map((s) => Object.keys(themes[name].status[s]).sort()),
      compare: COMPARE_KEYS.map((k) => Object.keys(themes[name].compare[k]).sort()),
      elevation: Object.keys(themes[name].elevation).sort(),
    });
    expect(shape('dark')).toEqual(shape('light'));
  });

  it.each(THEMES)('%s uses valid hex colors', (name) => {
    const { colors, status } = themes[name];
    for (const value of Object.values(colors)) expect(value).toMatch(HEX);
    for (const key of STATUS_KEYS) {
      for (const value of Object.values(status[key])) expect(value).toMatch(HEX);
    }
  });

  it.each(THEMES)('%s gives each status its own fill and stroke', (name) => {
    const fills = STATUS_KEYS.map((s) => themes[name].status[s].mapFill);
    const strokes = STATUS_KEYS.map((s) => themes[name].status[s].mapStroke);
    expect(new Set(fills).size).toBe(STATUS_KEYS.length);
    expect(new Set(strokes).size).toBe(STATUS_KEYS.length);
  });

  it('gives each status its own hue; wishlist is the lightest (ADR 0018, ADR 0024)', () => {
    for (const name of THEMES) {
      const { visited, lived } = themes[name].status;
      expect(visited.mapFill).toBe(palette.postRed);
      expect(lived.mapFill).toBe(palette.airmailBlue);
    }
    expect(relativeLuminance(themes.light.status.wishlist.mapFill)).toBeGreaterThan(
      relativeLuminance(themes.light.status.visited.mapFill),
    );
  });

  it.each(THEMES)(
    '%s keeps the three status fills apart for common color blindness (ADR 0018)',
    (name) => {
      const { status, colors } = themes[name];
      for (const vision of VISION_TYPES) {
        for (const [a, b] of [
          ['visited', 'lived'],
          ['visited', 'wishlist'],
          ['lived', 'wishlist'],
        ] as const) {
          expect(colorDifference(status[a].mapFill, status[b].mapFill, vision)).toBeGreaterThan(12);
        }
        for (const key of STATUS_KEYS) {
          expect(colorDifference(status[key].mapFill, colors.mapLand, vision)).toBeGreaterThan(10);
        }
      }
    },
  );

  it.each(THEMES)(
    '%s keeps the four compare groups apart for common color blindness (SPEC.md §5.12)',
    (name) => {
      const { compare, colors } = themes[name];
      for (const vision of VISION_TYPES) {
        COMPARE_KEYS.forEach((a, i) => {
          for (const b of COMPARE_KEYS.slice(i + 1)) {
            expect(colorDifference(compare[a].mapFill, compare[b].mapFill, vision)).toBeGreaterThan(
              12,
            );
          }
          expect(colorDifference(compare[a].mapFill, colors.mapLand, vision)).toBeGreaterThan(10);
        });
      }
    },
  );

  it('uses stamp-ink blue for buttons and post-box red for accents (ADR 0024)', () => {
    expect(themes.light.colors.primary).toBe(palette.inkBlue);
    expect(themes.dark.colors.primary).toBe(palette.airmailMid);
    for (const name of THEMES) expect(themes[name].colors.secondary).toBe(palette.postRedDeep);
  });
});
