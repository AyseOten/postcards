import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { getMessages } from '@postcards/i18n';
import { MARKS_STORAGE_KEY } from '@postcards/data';
import MapTab from '../app/(tabs)/index';
import { I18nProvider } from '../src/i18n';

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

/** The stored first-visit year of one country. */
const year = (code: string) =>
  (
    JSON.parse(mockItems.get(MARKS_STORAGE_KEY) ?? '[]') as {
      countryCode: string;
      firstVisitYear?: number;
    }[]
  ).find((mark) => mark.countryCode === code)?.firstVisitYear;

async function show() {
  await render(
    <GestureHandlerRootView>
      <I18nProvider locale="tr">
        <MapTab />
      </I18nProvider>
    </GestureHandlerRootView>,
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
    // One thin row: an icon and a number each, named for screen readers (2026-12-10).
    expect(await screen.findByLabelText('Ülke 2')).toBeOnTheScreen();
    expect(screen.getByLabelText('Kıta 1/7')).toBeOnTheScreen();
    expect(screen.queryByText(/Gittim 1 · Yaşadım 1/)).toBeNull();
  });

  it('asks first: a tap selects a country and a status marks it', async () => {
    await show();
    expect(screen.getByText(m.map.hintTouch)).toBeOnTheScreen();
    await tapCountry('FR');
    expect(screen.getByRole('header', { name: /Fransa$/ })).toBeOnTheScreen();
    // As in the web's country detail: the continent and Schengen.
    // (Avrupa is also a row of the list below.)
    expect(screen.getAllByText(m.continents.EU).length).toBeGreaterThan(1);
    expect(screen.getByText(m.detail.schengen)).toBeOnTheScreen();
    expect(stored('FR')).toBeUndefined();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: m.status.visited }));
    });
    expect(stored('FR')).toBe('visited');

    // Been there: the first-visit year can be chosen right here.
    await act(async () => fireEvent.press(screen.getByRole('button', { name: '2024' })));
    expect(year('FR')).toBe(2024);
    // No "Geri al" bar on the map (owner, 2026-12-11).
    expect(screen.queryByRole('button', { name: m.map.undo })).toBeNull();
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
      expect(screen.queryByText('Japonya kaldırıldı')).toBeNull();
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.queryByRole('button', { name: m.map.closeCard })).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('says a picked year is saved and closes the country card (2026-12-11)', async () => {
    jest.useFakeTimers();
    try {
      await show();
      await tapCountry('IS');
      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: m.status.visited }));
      });
      const year = new Date().getFullYear() - 2;
      const [pick] = screen.getAllByRole('button', { name: String(year) });
      if (!pick) throw new Error('no year button');
      await act(async () => fireEvent.press(pick));
      expect(screen.getByText(`✓ ${year} kaydedildi`)).toBeOnTheScreen();
      await act(async () => {
        jest.advanceTimersByTime(1500);
      });
      expect(screen.queryByRole('button', { name: m.map.closeCard })).toBeNull();
    } finally {
      jest.useRealTimers();
    }
    // Fake timers and the whole map: slow when every suite runs at once.
  }, 15_000);

  it('closes the card soon after İstiyorum, with no "Geri al" bar (2026-12-11)', async () => {
    jest.useFakeTimers();
    try {
      await show();
      await tapCountry('CD');
      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: m.status.wishlistShort }));
      });
      expect(stored('CD')).toBe('wishlist');
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.queryByRole('button', { name: m.map.closeCard })).toBeNull();
      expect(screen.queryByRole('button', { name: m.map.undo })).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('closes the card after Gittim without waiting for a year (2026-12-11)', async () => {
    jest.useFakeTimers();
    try {
      await show();
      await tapCountry('NO');
      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: m.status.visited }));
      });
      expect(stored('NO')).toBe('visited');
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.queryByRole('button', { name: m.map.closeCard })).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('closes the country card with ✕', async () => {
    await show();
    await tapCountry('NO');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.map.closeCard })));
    expect(screen.queryByRole('button', { name: m.map.closeCard })).toBeNull();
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
    expect(screen.getByRole('button', { name: /Peru$/ })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Peru: Gittim' }));
    });
    expect(stored('PE')).toBe('visited');
  });

  it('opens a continent to its countries, and leaves out continents with no marks', async () => {
    await show();
    expect(screen.queryByText(m.list.unmarked)).toBeNull();
    expect(screen.queryByRole('button', { name: /Antarktika 0\/1/ })).toBeNull();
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

  it('keeps the zoom when one finger lifts after a pinch, and drags on from there', async () => {
    await show();
    // The drawn width in map units (react-native-svg splits the viewBox into these props).
    const width = () => Number(screen.getByLabelText(m.map.label).props.vbWidth);
    const before = width();
    const pinch = createGestureController('map-pinch');
    const pan = createGestureController('map-pan');
    await act(async () => {
      pinch.begin({ focalX: 180, focalY: 150, scale: 1 });
      pinch.activate({ focalX: 180, focalY: 150, scale: 1 });
      pan.begin({ translationX: 0, translationY: 0 });
      pan.activate({ translationX: 0, translationY: 0 });
      pinch.update({ focalX: 180, focalY: 150, scale: 2 });
      pan.update({ translationX: 2, translationY: 0 });
      // One finger lifts: the pinch ends, the other finger keeps dragging.
      pinch.end({ focalX: 180, focalY: 150, scale: 2 });
      pan.update({ translationX: 10, translationY: 0 });
      pan.update({ translationX: 30, translationY: 0 });
      pan.end({ translationX: 30, translationY: 0 });
    });
    // Drawn once, at twice the zoom: the visible width is half of what it was (2026-12-10 bug:
    // it went back to the start).
    expect(width() / before).toBeCloseTo(0.5, 1);
  });

  it('does not select the country under a finger during or right after a pinch', async () => {
    await show();
    const pinch = createGestureController('map-pinch');
    await act(async () => {
      pinch.begin({ focalX: 100, focalY: 100, scale: 1 });
      pinch.activate({ focalX: 100, focalY: 100, scale: 1 });
      pinch.update({ focalX: 100, focalY: 100, scale: 1.5 });
    });
    await tapCountry('BR');
    await act(async () => pinch.end({ focalX: 100, focalY: 100, scale: 1.5 }));
    await tapCountry('BR');
    expect(screen.queryByRole('header', { name: 'Brezilya' })).toBeNull();
  });

  it('colours only the countries of the list filter on the map', async () => {
    mockItems.set(
      MARKS_STORAGE_KEY,
      JSON.stringify([
        { countryCode: 'IT', status: 'visited', createdAt: '2025-01-01T00:00:00.000Z' },
        { countryCode: 'DE', status: 'lived', createdAt: '2025-01-01T00:00:00.000Z' },
      ]),
    );
    await show();
    const fill = (code: string) => screen.getByTestId(`country-${code}`).props.fill;
    // A country no other test marks (FR stays marked now that there is no "Geri al").
    const land = fill('ES');
    const lived = await screen.findByRole('button', {
      name: new RegExp(`^${m.status.lived} [1-9]`),
    });
    expect(fill('IT')).not.toEqual(land);
    // "Yaşadım" in the list: Italy (Gittim) goes back to plain land, Germany stays coloured.
    await act(async () => fireEvent.press(lived));
    expect(fill('IT')).toEqual(land);
    expect(fill('DE')).not.toEqual(land);
  });

  it('switches "Sadece gezdiklerim" from the small chip on the map', async () => {
    await show();
    const chip = screen.getByRole('switch', { name: m.map.beenOnly });
    expect(screen.getByText(m.status.wishlistShort)).toBeOnTheScreen();
    await act(async () => fireEvent.press(chip));
    expect(chip.props.accessibilityState).toEqual({ checked: true });
    // The legend drops "İstiyorum" while only been-there countries are coloured.
    expect(screen.queryByText(m.status.wishlistShort)).toBeNull();
  });

  it('measures the fingers on a box that is never flattened away', async () => {
    await show();
    // Without this, React Native may drop the box and measure on the moving picture instead.
    expect(screen.getByTestId('world-map').props.collapsable).toBe(false);
  });
});
