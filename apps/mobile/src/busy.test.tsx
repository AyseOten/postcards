import { act, renderHook } from '@testing-library/react-native';
import { useBusy } from '@postcards/app';

describe('useBusy (2026-12-10: no double saves)', () => {
  it('is busy while the work runs and ignores a second call meanwhile', async () => {
    const { result } = await renderHook(() => useBusy());
    let finish: (value: string) => void = () => undefined;
    const work = jest.fn(() => new Promise<string>((resolve) => (finish = resolve)));

    let first: Promise<string | undefined> = Promise.resolve(undefined);
    await act(async () => {
      first = result.current.run(work);
    });
    expect(result.current.busy).toBe(true);
    let second: string | undefined = 'not called';
    await act(async () => {
      second = await result.current.run(work);
    });
    expect(second).toBeUndefined();
    expect(work).toHaveBeenCalledTimes(1);

    await act(async () => finish('saved'));
    expect(await first).toBe('saved');
    expect(result.current.busy).toBe(false);
  });

  it('is free again after a failure', async () => {
    const { result } = await renderHook(() => useBusy());
    await act(async () => {
      await expect(result.current.run(() => Promise.reject(new Error('offline')))).rejects.toThrow(
        'offline',
      );
    });
    expect(result.current.busy).toBe(false);
    let value: number | undefined;
    await act(async () => {
      value = await result.current.run(() => 7);
    });
    expect(value).toBe(7);
  });
});
