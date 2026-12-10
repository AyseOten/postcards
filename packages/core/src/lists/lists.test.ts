import {
  tripPlaces,
  addItem,
  checkItemInput,
  checkList,
  cleanText,
  findList,
  isSameItemName,
  itemLimit,
  itemsFromText,
  listsForCountry,
  mergeItems,
  moveItem,
  newList,
  removeItem,
  restoreItem,
  routeDays,
  toggleDone,
  updateItem,
  type ListItem,
  type TravelList,
} from './index';

const now = new Date('2026-12-06T12:00:00.000Z');
const later = new Date('2026-12-06T13:00:00.000Z');
const item = (id: string, name: string, extra: Partial<ListItem> = {}): ListItem => ({
  id,
  name,
  done: false,
  ...extra,
});
const buy: TravelList = {
  id: 'l1',
  countryCode: 'JP',
  kind: 'buy',
  items: [
    item('a', 'Shiseido güneş kremi', { note: "Don Quijote'de daha ucuz" }),
    item('b', 'Onitsuka Tiger'),
  ],
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};
const route: TravelList = {
  id: 'r1',
  countryCode: 'ES',
  kind: 'route',
  title: 'Endülüs',
  items: [
    item('m', 'Madrid', { days: 2 }),
    item('g', 'Granada', { days: 2, note: 'Elhamra biletini önceden al' }),
    item('c', 'Córdoba', { days: 1 }),
    item('s', 'Sevilla', { days: 2 }),
  ],
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
};
let counter = 0;
const newId = () => `n${(counter += 1)}`;
beforeEach(() => {
  counter = 0;
});

describe('checkList (Phase 2 spec §5.3)', () => {
  it('accepts a valid list and a valid route', () => {
    expect(checkList(buy)).toEqual({ ok: true, list: buy });
    expect(checkList(route)).toEqual({ ok: true, list: route });
  });

  it('keeps only known fields and treats a missing tick as not done', () => {
    const raw = { ...buy, shareId: 'x', items: [{ id: 'a', name: ' Matcha ', extra: 1 }] };
    expect(checkList(raw)).toEqual({ ok: true, list: { ...buy, items: [item('a', 'Matcha')] } });
  });

  it('a route needs a title of 1–60 characters', () => {
    expect(checkList({ ...route, title: '  ' })).toMatchObject({ errors: ['invalid-title'] });
    expect(checkList({ ...route, title: 'x'.repeat(61) })).toMatchObject({
      errors: ['invalid-title'],
    });
  });

  it('other kinds never keep a title', () => {
    expect(checkList({ ...buy, title: 'Alışveriş' })).toEqual({ ok: true, list: buy });
  });

  it('only route stops have days', () => {
    expect(checkList({ ...buy, items: [item('a', 'Matcha', { days: 2 })] })).toMatchObject({
      errors: ['invalid-item'],
    });
  });

  it('rejects too many items: 50 in a list, 15 stops in a route', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => item(`i${i}`, `Madde ${i}`));
    expect(checkList({ ...buy, items: many(50) }).ok).toBe(true);
    expect(checkList({ ...buy, items: many(51) })).toMatchObject({ errors: ['too-many-items'] });
    expect(checkList({ ...route, items: many(16) })).toMatchObject({
      errors: ['too-many-items'],
    });
  });

  it('rejects repeated item ids', () => {
    expect(checkList({ ...buy, items: [item('a', 'X'), item('a', 'Y')] })).toMatchObject({
      errors: ['duplicate-item-id'],
    });
  });

  it('lists every reason for a broken list', () => {
    expect(
      checkList({ id: '', countryCode: 'GL', kind: 'do', items: {}, createdAt: 1, updatedAt: 'x' }),
    ).toEqual({
      ok: false,
      errors: [
        'invalid-id',
        'unknown-country',
        'invalid-kind',
        'invalid-created-at',
        'invalid-updated-at',
        'invalid-items',
      ],
    });
  });
});

describe('checkItemInput', () => {
  it('cleans spaces and control characters', () => {
    expect(cleanText('  Shiseido\t\n güneş   kremi ')).toBe('Shiseido güneş kremi');
    expect(checkItemInput({ name: ' Matcha ', note: '  ' }, 'buy')).toEqual({
      ok: true,
      item: { name: 'Matcha' },
    });
  });

  it('limits a name to 80 and a note to 140 characters, counting an emoji as one', () => {
    expect(checkItemInput({ name: '🍣'.repeat(80) }, 'eat').ok).toBe(true);
    expect(checkItemInput({ name: 'x'.repeat(81), note: 'y'.repeat(141) }, 'eat')).toEqual({
      ok: false,
      errors: ['name-too-long', 'note-too-long'],
    });
  });

  it('needs a name', () => {
    expect(checkItemInput({ name: ' ' }, 'see')).toEqual({ ok: false, errors: ['empty-name'] });
  });

  it.each([0, 31, 1.5])('rejects %p days for a stop', (days) => {
    expect(checkItemInput({ name: 'Granada', days }, 'route')).toEqual({
      ok: false,
      errors: ['invalid-days'],
    });
  });
});

describe('editing a list', () => {
  it('adds an item at the end, not done, and updates the time', () => {
    const result = addItem(buy, { name: 'Matcha' }, 'c', later);
    expect(result).toEqual({
      ok: true,
      list: { ...buy, items: [...buy.items, item('c', 'Matcha')], updatedAt: later.toISOString() },
    });
  });

  it('stops at the limit and says why', () => {
    const full = { ...route, items: Array.from({ length: 15 }, (_, i) => item(`${i}`, `D${i}`)) };
    expect(addItem(full, { name: 'Málaga' }, 'x', later)).toEqual({
      ok: false,
      errors: ['list-full'],
    });
    expect(itemLimit('route')).toBe(15);
    expect(itemLimit('buy')).toBe(50);
  });

  it('edits an item in place and keeps its tick', () => {
    const ticked = toggleDone(buy, 'b', now);
    const result = updateItem(ticked, 'b', { name: 'Onitsuka Mexico 66' }, later);
    expect(result.ok && result.list.items[1]).toEqual(
      item('b', 'Onitsuka Mexico 66', { done: true }),
    );
  });

  it('cannot edit an item that is not there', () => {
    expect(updateItem(buy, 'zz', { name: 'X' }, later)).toEqual({
      ok: false,
      errors: ['unknown-item'],
    });
  });

  it('removes an item and undo puts it back in the same place', () => {
    const { list, removed } = removeItem(route, 'g', later);
    expect(list.items.map((i) => i.name)).toEqual(['Madrid', 'Córdoba', 'Sevilla']);
    expect(removed).toEqual({ item: route.items[1], index: 1 });
    if (!removed) throw new Error('nothing removed');
    expect(restoreItem(list, removed, later).items).toEqual(route.items);
  });

  it('removing an unknown item changes nothing', () => {
    expect(removeItem(buy, 'zz', later)).toEqual({ list: buy });
  });

  it('moves an item, keeping the index inside the list', () => {
    expect(moveItem(route, 's', 0, later).items.map((i) => i.name)).toEqual([
      'Sevilla',
      'Madrid',
      'Granada',
      'Córdoba',
    ]);
    expect(moveItem(route, 'm', 99, later).items.map((i) => i.name)).toEqual([
      'Granada',
      'Córdoba',
      'Sevilla',
      'Madrid',
    ]);
    expect(moveItem(route, 'm', 0, later)).toBe(route);
  });

  it('never changes the list it was given', () => {
    const before = JSON.parse(JSON.stringify(route)) as typeof route;
    removeItem(route, 'g', later);
    moveItem(route, 's', 0, later);
    toggleDone(route, 'm', later);
    expect(route).toEqual(before);
  });
});

describe('routes (§5.3a)', () => {
  it('adds up the days: "4 durak · 7 gün"', () => {
    expect(routeDays(route)).toBe(7);
  });

  it('a stop without days counts as 0', () => {
    expect(routeDays({ items: [item('a', 'Toledo')] })).toBe(0);
  });

  it('a new route keeps its title; other kinds do not get one', () => {
    expect(newList({ id: 'r', countryCode: 'ES', kind: 'route', title: ' Endülüs ' }, now)).toEqual(
      {
        id: 'r',
        countryCode: 'ES',
        kind: 'route',
        title: 'Endülüs',
        items: [],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    );
    expect(
      newList({ id: 'l', countryCode: 'ES', kind: 'buy', title: 'X' }, now),
    ).not.toHaveProperty('title');
  });
});

describe('finding lists', () => {
  const eat: TravelList = { ...buy, id: 'l2', kind: 'eat' };
  const second: TravelList = { ...route, id: 'r2', title: 'Kuzey', createdAt: '2026-12-03' };
  const all = [second, route, eat, buy];

  it('finds the single list of a kind', () => {
    expect(findList(all, 'JP', 'eat')).toBe(eat);
    expect(findList(all, 'ES', 'buy')).toBeUndefined();
  });

  it('orders a country page: buy, eat, see, then routes oldest first', () => {
    expect(listsForCountry(all, 'JP').map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(listsForCountry(all, 'ES').map((l) => l.id)).toEqual(['r1', 'r2']);
  });
});

describe('mergeItems ("Listeme ekle", "Metinden ekle")', () => {
  it('adds new items and skips names already there, ignoring case and accents', () => {
    const result = mergeItems(
      buy,
      [{ name: 'SHISEIDO GÜNEŞ KREMİ' }, { name: 'Matcha' }, { name: 'matcha' }],
      newId,
      later,
    );
    expect(result.added).toEqual([item('n1', 'Matcha')]);
    expect(result.duplicates).toBe(2);
    expect(result.list.items).toHaveLength(3);
  });

  it('counts items over the limit and invalid ones instead of failing', () => {
    const almostFull = {
      ...route,
      items: route.items.concat(Array.from({ length: 10 }, (_, i) => item(`x${i}`, `Durak ${i}`))),
    };
    const result = mergeItems(
      almostFull,
      [{ name: 'Málaga' }, { name: 'Ronda' }, { name: '' }],
      newId,
      later,
    );
    expect(result).toMatchObject({ duplicates: 0, overLimit: 1, invalid: 1 });
    expect(result.list.items).toHaveLength(15);
  });

  it('returns the same list when nothing is added', () => {
    expect(mergeItems(buy, [{ name: 'onitsuka tiger' }], newId, later).list).toBe(buy);
  });

  it('treats names as the same item regardless of case and accents', () => {
    expect(isSameItemName('Córdoba', 'CORDOBA')).toBe(true);
    expect(isSameItemName('Córdoba', 'Sevilla')).toBe(false);
  });
});

describe('itemsFromText: one line, one item (§5.3)', () => {
  it('reads a typical Instagram caption', () => {
    const caption = [
      "Japonya'dan uyguna neler aldım 🇯🇵🛍️",
      '',
      '1. Shiseido güneş kremi',
      '2) Onitsuka Tiger 👟',
      '3️⃣ Uniqlo Heattech',
      '• Matcha KitKat',
      '- matcha kitkat',
      '✔️ Muji kalem',
      '',
      '#japonya #alışveriş',
    ].join('\n');
    expect(itemsFromText(caption)).toEqual([
      "Japonya'dan uyguna neler aldım 🇯🇵🛍️",
      'Shiseido güneş kremi',
      'Onitsuka Tiger 👟',
      'Uniqlo Heattech',
      'Matcha KitKat',
      'Muji kalem',
    ]);
  });

  it('keeps a number that is part of the name', () => {
    expect(itemsFromText('7 Eleven onigiri\n100 yen mağazası')).toEqual([
      '7 Eleven onigiri',
      '100 yen mağazası',
    ]);
  });

  it('skips lines with no letters or numbers', () => {
    expect(itemsFromText('✨✨✨\n---\n...')).toEqual([]);
  });

  it('cuts a long line to the name limit', () => {
    const [name] = itemsFromText('a'.repeat(120));
    expect([...(name ?? '')]).toHaveLength(80);
    expect(name?.endsWith('…')).toBe(true);
  });

  it('works with Windows line breaks', () => {
    expect(itemsFromText('Matcha\r\nYuzu')).toEqual(['Matcha', 'Yuzu']);
  });
});

describe('tripPlaces (2026-12-10)', () => {
  const list = (
    id: string,
    countryCode: string,
    kind: 'see' | 'eat' | 'buy' | 'route',
    names: string[],
  ) => ({
    id,
    countryCode,
    kind,
    items: names.map((name, i) => ({ id: `${id}${i}`, name, done: false })),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });

  it("gathers the trip countries' lists by kind, in the trip's order, and leaves routes out", () => {
    const places = tripPlaces(
      [
        list('a', 'ES', 'see', ['La Concha']),
        list('b', 'PT', 'see', ['Belém', 'Alfama']),
        list('c', 'PT', 'buy', ['Konserve sardalya']),
        list('d', 'FR', 'eat', ['Croissant']),
        list('e', 'PT', 'route', ['Lizbon']),
      ],
      ['PT', 'ES'],
    );
    expect(places.map((p) => p.kind)).toEqual(['see', 'buy']);
    expect(places[0]?.items.map((i) => i.item.name)).toEqual(['Belém', 'Alfama', 'La Concha']);
  });
});
