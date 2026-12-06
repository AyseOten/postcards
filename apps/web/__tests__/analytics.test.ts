import { setAnalyticsSink, track } from '../lib/analytics';

describe('track (SPEC.md §5.9)', () => {
  afterEach(() => setAnalyticsSink(undefined));

  it('sends nothing anywhere until a provider is connected', () => {
    expect(() => track({ name: 'compare_created' })).not.toThrow();
  });

  it('passes events to the connected provider', () => {
    const sink = jest.fn();
    setAnalyticsSink(sink);
    track({ name: 'compare_opened', hasMarks: true });
    expect(sink).toHaveBeenCalledWith({ name: 'compare_opened', hasMarks: true });
  });

  it('never breaks the app when the provider fails', () => {
    setAnalyticsSink(() => {
      throw new Error('offline');
    });
    expect(() => track({ name: 'compare_answered' })).not.toThrow();
  });
});
