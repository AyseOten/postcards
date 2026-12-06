import { track as vercelTrack } from '@vercel/analytics';
import { withoutQuery } from '../components/VercelAnalytics';
import { setAnalyticsSink, track } from '../lib/analytics';

jest.mock('@vercel/analytics', () => ({ track: jest.fn() }));
jest.mock('@vercel/analytics/next', () => ({ Analytics: () => null }));

describe('Vercel Web Analytics (SPEC.md §5.9)', () => {
  afterAll(() => setAnalyticsSink(undefined));

  it('sends our events as Vercel custom events', () => {
    track({ name: 'compare_opened', hasMarks: false });
    expect(vercelTrack).toHaveBeenCalledWith('compare_opened', { hasMarks: false });
  });

  it('never sends the nickname or country codes of a compare link', () => {
    const event = {
      type: 'pageview' as const,
      url: 'https://site.example/tr/friends/compare?v=1&n=Can&c=JP,TR#x',
    };
    expect(withoutQuery(event).url).toBe('https://site.example/tr/friends/compare');
  });
});
