import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getMessages } from '@postcards/i18n';
import { MARKS_STORAGE_KEY } from '@postcards/data';
import MapTab from '../app/(tabs)/index';
import { I18nProvider } from '../src/i18n';
import { UNDO_MS } from '../src/map/UndoToast';

const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));

const m = getMessages('tr');
/** The stored status of one country, or undefined. */
const stored = (code: string) =>
  (
    JSON.parse(mockItems.get(MARKS_STORAGE_KEY) ?? '[]') as {
      countryCode: string;
      status: string;
    }[]
  ).find((mark) => mark.countryCode === code)?.status;

async function show() {
  await render(
    <I18nProvider locale="tr">
      <MapTab />
    </I18nProvider>,
  );
}

async function tapCountry(code: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(`country-${code}`));
  });
}

describe('Harita tab on the phone (Phase 6 spec §8 step 3)', () => {
  beforeEach(() => mockItems.clear());

  // First: the repositories keep what they read, so the stored marks must be there before.
  it('counts marked countries in the summary', async () => {
    mockItems.set(
      MARKS_STORAGE_KEY,
      JSON.stringify([
        { countryCode: 'IT', status: 'visited', createdAt: '2025-01-01T00:00:00.000Z' },
        { countryCode: 'DE', status: 'lived', createdAt: '2025-01-01T00:00:00.000Z' },
      ]),
    );
    await show();
    expect(await screen.findByText('Gittim 1 · Yaşadım 1')).toBeOnTheScreen();
    expect(screen.getByText('1/7')).toBeOnTheScreen();
  });

  it('asks first: a tap selects a country, a status marks it, "Geri al" undoes it', async () => {
    await show();
    expect(screen.getByText(m.map.hintTouch)).toBeOnTheScreen();
    await tapCountry('FR');
    expect(screen.getByRole('header', { name: 'Fransa' })).toBeOnTheScreen();
    expect(stored('FR')).toBeUndefined();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: m.status.visited }));
    });
    expect(stored('FR')).toBe('visited');
    expect(screen.getByText('Fransa · Gittim')).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(stored('FR')).toBeUndefined();
  });

  it('removes the mark when the chosen status is tapped again, and the bar goes away', async () => {
    jest.useFakeTimers();
    try {
      await show();
      await tapCountry('JP');
      const lived = () => screen.getByRole('button', { name: m.status.lived });
      await act(async () => fireEvent.press(lived()));
      expect(stored('JP')).toBe('lived');
      await act(async () => fireEvent.press(lived()));
      expect(stored('JP')).toBeUndefined();
      expect(screen.getByText('Japonya kaldırıldı')).toBeOnTheScreen();
      await act(async () => {
        jest.advanceTimersByTime(UNDO_MS);
      });
      expect(screen.queryByText('Japonya kaldırıldı')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('says a territory cannot be marked', async () => {
    await show();
    await tapCountry('GL');
    expect(screen.getByText('Grönland · Danimarka toprağı · işaretlenemez')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: m.status.visited })).toBeNull();
  });

  it('finds a country in the list and marks it from its row', async () => {
    await show();
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(m.list.search), 'Per');
    });
    expect(screen.getByRole('button', { name: 'Peru' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Peru: Gittim' }));
    });
    expect(stored('PE')).toBe('visited');
    expect(screen.getByText('Peru · Gittim')).toBeOnTheScreen();
  });

  it('opens a continent to its countries, and keeps unmarked continents in one box', async () => {
    await show();
    expect(screen.getByText(m.list.unmarked)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Antarktika 0\/1$/ })).toBeOnTheScreen();
    const europe = screen.getByRole('button', { name: /^\d+ Avrupa \d+\/\d+/ });
    await act(async () => fireEvent.press(europe));
    expect(screen.getByRole('button', { name: 'Fransa: Gittim' })).toBeOnTheScreen();
  });

  // Uses Peru, marked this year without a year in the test before.
  it("counts this year's new countries and sets a year from 'Yıl seç'", async () => {
    await show();
    const year = new Date().getFullYear();
    expect(screen.getByText(m.year.title)).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: /^Yıl seç/ })));
    const [pick] = screen.getAllByRole('button', { name: String(year - 3) });
    if (!pick) throw new Error('no year button');
    await act(async () => fireEvent.press(pick));
    const marks = JSON.parse(mockItems.get(MARKS_STORAGE_KEY) ?? '[]') as {
      firstVisitYear?: number;
    }[];
    expect(marks.some((mark) => mark.firstVisitYear === year - 3)).toBe(true);
  });
});
