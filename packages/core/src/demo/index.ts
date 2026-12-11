import type { Postcard } from '../postcards';
import type { TravelList } from '../lists';
import { localDay, type Trip } from '../trips';

/** Ids of the demo trip's records, so it can be found and removed again. */
export const DEMO_TRIP_ID = 'demo-japan';

/**
 * The demo trip (owner, 2026-12-11): the owner's Stitch "Sakura Zamanı Japonya" design as data,
 * starting tomorrow, so every trip card can be seen filled in (in development, and later as the
 * "Örnek gezi" with its tour). Made-up bookings; nothing here is real.
 */
export function demoJapanTrip(now: Date): { trip: Trip; memories: Postcard[] } {
  const day = (offset: number) => localDay(new Date(now.getTime() + offset * 86_400_000));
  const at = now.toISOString();
  const trip: Trip = {
    id: DEMO_TRIP_ID,
    title: 'Sakura Zamanı Japonya',
    start: day(1),
    end: day(8),
    stops: [
      {
        id: 'demo-tokyo',
        countryCode: 'JP',
        place: 'Tokyo',
        arrival: day(1),
        departure: day(3),
        transport: 'flight',
      },
      {
        id: 'demo-kyoto',
        countryCode: 'JP',
        place: 'Kyoto',
        arrival: day(3),
        departure: day(5),
        transport: 'train',
      },
      {
        id: 'demo-osaka',
        countryCode: 'JP',
        place: 'Osaka',
        arrival: day(6),
        departure: day(8),
        transport: 'train',
      },
    ],
    flights: [
      {
        id: 'demo-out',
        from: 'IST',
        to: 'NRT',
        date: day(1),
        flightNumber: 'TK293',
        airline: 'Turkish Airlines',
        departTime: '01:55',
        arriveTime: '19:20',
        terminal: 'Dış',
        seat: '14C',
        pnr: 'XK7P2Q',
      },
      { id: 'demo-back', from: 'NRT', to: 'IST', date: day(8), flightNumber: 'TK4848' },
    ],
    expenses: [
      {
        id: 'demo-e1',
        amount: 96000,
        currency: 'JPY',
        category: 'stay',
        note: 'Park Hotel Tokyo',
        date: day(1),
      },
      {
        id: 'demo-e2',
        amount: 28400,
        currency: 'JPY',
        category: 'transport',
        note: 'Shinkansen (Tokyo → Kyoto)',
        date: day(3),
      },
      {
        id: 'demo-e3',
        amount: 15000,
        currency: 'JPY',
        category: 'transport',
        note: 'Suica dijital kart yükleme',
        date: day(1),
      },
      {
        id: 'demo-e4',
        amount: 18600,
        currency: 'JPY',
        category: 'food',
        note: 'Shinjuku akşam yemeği',
        date: day(1),
      },
      {
        id: 'demo-e5',
        amount: 12000,
        currency: 'JPY',
        category: 'activity',
        note: 'Shibuya Sky giriş bileti',
        date: day(2),
      },
    ],
    checklist: [
      { id: 'demo-c1', text: 'Pasaport (6+ ay)', done: true, category: 'documents' },
      { id: 'demo-c2', text: 'Visit Japan Web QR', done: true, category: 'documents' },
      { id: 'demo-c3', text: 'Seyahat sigortası', done: true, category: 'documents' },
      { id: 'demo-c4', text: 'Suica dijital kart', done: true, category: 'transport' },
      { id: 'demo-c5', text: 'HND tren bileti', done: false, category: 'transport' },
      { id: 'demo-c6', text: 'Japonya eSIM', done: true, category: 'money' },
      { id: 'demo-c7', text: 'Nakit Japon Yeni', done: true, category: 'money' },
      { id: 'demo-c8', text: 'Yurt dışı kart limiti', done: false, category: 'money' },
      { id: 'demo-c9', text: 'Tip A priz adaptörü', done: true, category: 'other' },
      { id: 'demo-c10', text: 'Termal içlik', done: false, category: 'other' },
    ],
    reservations: [
      {
        id: 'demo-hotel',
        kind: 'hotel',
        name: 'Park Hotel Tokyo',
        stopId: 'demo-tokyo',
        address: '1-7-1 Higashi-Shimbashi, Minato-ku, Tokyo',
        checkIn: day(1),
        checkInTime: '15:00',
        checkOut: day(3),
        checkOutTime: '11:00',
        confirmation: 'JP-849201',
        cancelBy: day(2),
      },
      {
        id: 'demo-train',
        kind: 'rail',
        name: 'Shinkansen · Tokyo → Kyoto',
        stopId: 'demo-kyoto',
        checkIn: day(3),
        checkInTime: '09:30',
        confirmation: 'JR-40918',
        note: 'Nozomi 21 · Vagon 7',
      },
    ],
    createdAt: at,
    updatedAt: at,
  };
  const memories: Postcard[] = [
    {
      id: 'demo-m1',
      countryCode: 'JP',
      text: "İlk akşam Shinjuku Omoide Yokocho'da ramen molası ve Shibuya Sky gün batımı.",
      places: 'Tokyo',
      companions: ['Elif', 'Can'],
      tripId: DEMO_TRIP_ID,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: 'demo-m2',
      countryCode: 'JP',
      text: "Arashiyama bambu ormanına sabah 07:00'de varmak için tren saati not edildi.",
      places: 'Kyoto',
      tripId: DEMO_TRIP_ID,
      createdAt: at,
      updatedAt: at,
    },
  ];
  return { trip, memories };
}

/** The demo's Japan lists (the design's three items), shared with the Japan page in Keşfet. */
export function demoJapanLists(now: Date): TravelList[] {
  const at = now.toISOString();
  return [
    {
      id: 'demo-jp-see',
      countryCode: 'JP',
      kind: 'see',
      items: [
        { id: 'demo-l1', name: 'Sensō-ji Tapınağı', note: 'Tokyo', done: true },
        { id: 'demo-l2', name: 'Fushimi Inari Taisha', note: 'Kyoto', done: false },
      ],
      createdAt: at,
      updatedAt: at,
    },
    {
      id: 'demo-jp-buy',
      countryCode: 'JP',
      kind: 'buy',
      items: [{ id: 'demo-l3', name: 'Uji matcha ve seramik fincan', note: 'Kyoto', done: false }],
      createdAt: at,
      updatedAt: at,
    },
  ];
}
