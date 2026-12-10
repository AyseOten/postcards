import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll } from './helpers';

/**
 * The trip workspace end to end (Phase 3.5 spec §8 step 7): an upcoming trip with a flight to
 * Tokyo, two days ahead so the forecast covers it. The weather route is answered here, so the
 * test never calls MET Norway.
 */
const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

async function openTrip(page: Page) {
  // A forecast in MET's shape after /api/weather trimmed it: rain on the first trip day.
  await page.route('**/api/weather**', (route) =>
    route.fulfill({
      json: {
        lat: 35.77,
        lon: 140.39,
        steps: [
          { time: `${day(2)}T03:00:00Z`, temp: 11, symbol: 'lightrain', mm: 2.5 },
          { time: `${day(2)}T09:00:00Z`, temp: 7, symbol: 'lightrain', mm: 0 },
        ],
      },
    }),
  );
  await page.goto('/tr/trips');
  const at = new Date().toISOString();
  await page.evaluate(
    ([start, end, now]) =>
      localStorage.setItem(
        'postcards.trips.v1',
        JSON.stringify([
          {
            id: 'ws',
            title: 'Japonya',
            start,
            end,
            stops: [{ id: 's', countryCode: 'JP', place: 'Tokyo' }],
            flights: [{ id: 'f', from: 'IST', to: 'NRT', date: start }],
            expenses: [],
            createdAt: now,
            updatedAt: now,
          },
        ]),
      ),
    [day(2), day(6), at] as const,
  );
  await page.goto('/tr/trips/ws');
}

test.describe('Trip workspace (Phase 3.5)', () => {
  test('weather and time, the checklist, a reservation and flight details stay after a reload', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await openTrip(page);

    // Hava ve saat: the time in Tokyo and the rainy first day, with the credit.
    const weather = page.getByRole('region', { name: 'Hava ve saat' });
    await expect(weather.getByText(/^Tokyo \d{2}:\d{2} · /)).toBeVisible();
    await expect(weather.getByRole('img', { name: 'Yağmurlu' })).toBeVisible();
    await expect(weather.getByText('11°/7°')).toBeVisible();
    await expect(weather.getByRole('link', { name: 'Hava: MET Norway' })).toBeVisible();

    // Hazırlık: the suggested list, one item ticked.
    const prep = page.getByRole('region', { name: 'Hazırlık' });
    await prep.getByRole('button', { name: 'Önerilen listeyi ekle' }).click();
    await prep.getByRole('checkbox', { name: 'Pasaport (en az 6 ay geçerli)' }).check();
    await expect(prep.getByText('1/10 hazır')).toBeVisible();

    // Rezervasyonlar: a hotel with a check-in time and a confirmation code.
    const bookings = page.getByRole('region', { name: 'Rezervasyonlar' });
    await bookings.getByRole('button', { name: '+ Rezervasyon ekle' }).click();
    const form = bookings.getByRole('form', { name: 'Rezervasyon ekle' });
    await form.getByRole('textbox', { name: 'Ad', exact: true }).fill('Park Hotel Tokyo');
    await form.getByLabel('Giriş', { exact: true }).fill(day(2));
    await form.getByLabel('Saat').first().fill('15:00');
    await form.getByRole('textbox', { name: 'Onay kodu' }).fill('JP-849201');
    await form.getByRole('button', { name: 'Kaydet' }).click();
    await expect(bookings.getByText('Park Hotel Tokyo')).toBeVisible();

    // The flight's details: the airline on its row.
    const route = page.getByRole('region', { name: 'Rota' });
    await route.getByRole('button', { name: /IST → NRT için seçenekler/ }).click();
    await page.getByRole('button', { name: 'Ayrıntılar' }).click();
    const details = page.getByRole('form', { name: 'IST → NRT ayrıntıları' });
    await details.getByLabel('Havayolu').fill('Türk Hava Yolları');
    await details.getByRole('button', { name: 'Kaydet' }).click();
    await expect(route.getByText(/Türk Hava Yolları/)).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole('region', { name: 'Hazırlık' }).getByText('1/10 hazır'),
    ).toBeVisible();
    const after = page.getByRole('region', { name: 'Rezervasyonlar' });
    await expect(after.getByText('Park Hotel Tokyo')).toBeVisible();
    await expect(after.getByText(/Giriş: .* 15:00/)).toBeVisible();
    await expect(
      after.getByRole('button', { name: 'Onay kodunu kopyala: JP-849201' }),
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Rota' }).getByText(/Türk Hava Yolları/),
    ).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test('a trip too far ahead says when the forecast comes, and asks for nothing', async ({
    page,
  }) => {
    let asked = false;
    await page.route('**/api/weather**', (route) => {
      asked = true;
      return route.abort();
    });
    await page.goto('/tr/trips');
    const at = new Date().toISOString();
    await page.evaluate(
      ([start, now]) =>
        localStorage.setItem(
          'postcards.trips.v1',
          JSON.stringify([
            {
              id: 'far',
              title: 'Uzak',
              start,
              stops: [{ id: 's', countryCode: 'IT' }],
              flights: [],
              expenses: [],
              createdAt: now,
              updatedAt: now,
            },
          ]),
        ),
      [day(30), at] as const,
    );
    await page.goto('/tr/trips/far');
    const weather = page.getByRole('region', { name: 'Hava ve saat' });
    await expect(weather.getByText('Hava tahmini seyahatten 9 gün önce görünür.')).toBeVisible();
    await expect(weather.getByText(/^Roma \d{2}:\d{2}/)).toBeVisible();
    expect(asked).toBe(false);
  });
});
