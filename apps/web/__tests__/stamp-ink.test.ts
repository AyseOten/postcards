import { listMarkable } from '@postcards/core';
import { STAMP_INKS } from '@postcards/tokens';
import { stampInk } from '../components/passport/PassportView';

describe('passport stamp inks (2026-12-07: pastel, not one strong color)', () => {
  it('gives the same country the same ink every time', () => {
    expect(stampInk('JP')).toBe(stampInk('JP'));
  });

  it('uses every pastel ink, roughly evenly, across the world', () => {
    const counts = new Map<string, number>();
    for (const { code } of listMarkable()) {
      counts.set(stampInk(code), (counts.get(stampInk(code)) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual([...STAMP_INKS].sort());
    const total = listMarkable().length;
    for (const count of counts.values())
      expect(count).toBeGreaterThan(total / STAMP_INKS.length / 2);
  });
});
