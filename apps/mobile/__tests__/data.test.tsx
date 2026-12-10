import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useMarks } from '@postcards/app';
import { MARKS_STORAGE_KEY } from '@postcards/data';

/** The SQLite key–value store, in memory. */
const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));

// Imported after the mock so the repositories use the in-memory store.
import { stores } from '../src/repositories';

let marks: ReturnType<typeof useMarks> | undefined;

function Marks() {
  marks = useMarks(stores.marks, stores.trips, 'tr');
  return <Text>{marks.marks.map((m) => `${m.countryCode}:${m.status}`).join(',')}</Text>;
}

describe('Shared data on the phone (Phase 6 spec §8 step 2)', () => {
  it('runs the shared hooks with the phone React and stores marks under the web keys', async () => {
    mockItems.set(
      MARKS_STORAGE_KEY,
      JSON.stringify([
        { countryCode: 'JP', status: 'visited', createdAt: '2025-05-01T00:00:00.000Z' },
      ]),
    );
    await render(<Marks />);
    expect(await screen.findByText('JP:visited')).toBeOnTheScreen();

    await act(async () => {
      await marks?.setStatus('IT', 'wishlist');
    });
    expect(screen.getByText('JP:visited,IT:wishlist')).toBeOnTheScreen();
    expect(JSON.parse(mockItems.get(MARKS_STORAGE_KEY) ?? '[]')).toHaveLength(2);
    expect(stores.outbox.pending('country_marks').IT?.op).toBe('upsert');
  });

  it('adds the automatic trip in the phone language when a country is marked "Gittim"', async () => {
    await render(<Marks />);
    await screen.findByText(/JP:visited/);
    await act(async () => {
      await marks?.setStatus('FR', 'visited');
    });
    const trips = await stores.trips.list();
    expect(trips.map((t) => t.title)).toContain('Fransa');
  });
});
