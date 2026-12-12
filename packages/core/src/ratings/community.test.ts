import { checkCommunityScores, communityScoreFor, COMMUNITY_MIN_RATERS } from './index';

describe('community ratings (Phase 2 spec §6)', () => {
  it('needs 20 raters', () => {
    expect(COMMUNITY_MIN_RATERS).toBe(20);
  });

  it('keeps valid scores and rounds to one decimal', () => {
    expect(
      checkCommunityScores([
        { category: 'food', average: 4.84, raters: 1240 },
        { category: 'nature', average: '3.5', raters: 20 },
      ]),
    ).toEqual([
      { category: 'food', average: 4.8, raters: 1240 },
      { category: 'nature', average: 3.5, raters: 20 },
    ]);
  });

  it('drops unknown categories, bad averages, low counts and duplicates', () => {
    expect(
      checkCommunityScores([
        { category: 'nightlife', average: 4, raters: 50 },
        { category: 'food', average: 6, raters: 50 },
        { category: 'food', average: 0.5, raters: 50 },
        { category: 'culture', average: 4, raters: 19 },
        { category: 'budget', average: 4, raters: 20.5 },
        { category: 'safety', average: 4, raters: 30 },
        { category: 'safety', average: 2, raters: 30 },
        null,
        'x',
      ]),
    ).toEqual([{ category: 'safety', average: 4, raters: 30 }]);
  });

  it('gives [] for anything that is not a list', () => {
    expect(checkCommunityScores(undefined)).toEqual([]);
    expect(checkCommunityScores({ food: 4 })).toEqual([]);
  });

  it('finds one category', () => {
    const scores = checkCommunityScores([{ category: 'food', average: 4, raters: 20 }]);
    expect(communityScoreFor(scores, 'food')?.average).toBe(4);
    expect(communityScoreFor(scores, 'nature')).toBeUndefined();
  });
});
