import { isMarkable } from './index';
import { isSchengen, SCHENGEN_MEMBERS } from './schengen';

describe('Schengen members', () => {
  it('has the 29 members, all markable countries', () => {
    expect(SCHENGEN_MEMBERS).toHaveLength(29);
    expect(new Set(SCHENGEN_MEMBERS).size).toBe(29);
    for (const code of SCHENGEN_MEMBERS) expect(isMarkable(code)).toBe(true);
  });

  it('includes the newest members and the non-EU members', () => {
    for (const code of ['BG', 'RO', 'HR', 'IS', 'LI', 'NO', 'CH'])
      expect(isSchengen(code)).toBe(true);
  });

  it('leaves out EU countries outside the area and open-border microstates', () => {
    for (const code of ['CY', 'IE', 'MC', 'SM', 'VA', 'TR', 'GB'])
      expect(isSchengen(code)).toBe(false);
  });
});
