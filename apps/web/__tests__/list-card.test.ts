import { getMessages } from '@postcards/i18n';
import { LIST_CARD_ITEMS, listCardModel } from '../lib/list-card/model';

const m = getMessages('tr');

describe('list card (Phase 2 spec §5.5)', () => {
  it('shows the country, the list and up to eight items, with "+N" for the rest', () => {
    const model = listCardModel(
      {
        nickname: '',
        countryCode: 'JP',
        kind: 'buy',
        items: Array.from({ length: 11 }, (_, i) => ({ name: `Madde ${i + 1}` })),
      },
      'Japonya',
      m,
      'post',
      'postcardsfrom.world',
    );
    expect(model).toMatchObject({
      width: 1080,
      height: 1350,
      country: 'Japonya',
      listName: 'Alınacaklar',
      kicker: 'Listem',
      route: false,
      more: 3,
    });
    expect(model.items).toHaveLength(LIST_CARD_ITEMS);
  });

  it("shows a route with its name, total days and each stop's days", () => {
    const model = listCardModel(
      {
        nickname: '',
        countryCode: 'ES',
        kind: 'route',
        title: 'Endülüs',
        items: [
          { name: 'Madrid', days: 2 },
          { name: 'Granada', days: 2, note: 'Elhamra biletini önceden al' },
          { name: 'Sevilla', days: 3 },
        ],
      },
      'İspanya',
      m,
      'story',
      'postcardsfrom.world',
    );
    expect(model).toMatchObject({
      height: 1920,
      listName: 'Endülüs',
      kicker: 'Rotam · 7 gün',
      route: true,
      more: 0,
    });
    expect(model.items[1]).toEqual({
      name: 'Granada',
      note: 'Elhamra biletini önceden al',
      days: '2 gün',
    });
  });
});
