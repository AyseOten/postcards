import { routeDays, type CountryCode, type SharedList } from '@postcards/core';
import { format, type Messages } from '@postcards/i18n';
import { CARD_FORMATS, type CardFormat } from '../share-card/model';

/** Items drawn on the card; the rest are counted as "+N" (Phase 2 spec §5.5). */
export const LIST_CARD_ITEMS = 8;

export interface ListCardModel {
  format: CardFormat;
  width: number;
  height: number;
  countryCode: CountryCode;
  country: string;
  /** "Alınacaklar", or the route's name. */
  listName: string;
  /** "Listem", or "Rotam · 7 gün". */
  kicker: string;
  route: boolean;
  items: { name: string; note?: string; days?: string }[];
  more: number;
  footer: string;
}

/**
 * What the list card shows (Phase 2 spec §5.5). Built from the same data as the share link, so
 * the card never shows more than the link: no ticks, ratings or dates. Pure, so it is testable
 * without a canvas.
 */
export function listCardModel(
  list: SharedList,
  country: string,
  messages: Messages,
  cardFormat: CardFormat,
  footer: string,
): ListCardModel {
  const route = list.kind === 'route';
  const days = route
    ? routeDays({ items: list.items.map((item, i) => ({ ...item, id: `${i}`, done: false })) })
    : 0;
  return {
    format: cardFormat,
    ...CARD_FORMATS[cardFormat],
    countryCode: list.countryCode,
    country,
    listName: list.kind === 'route' ? (list.title ?? '') : messages.lists.kinds[list.kind],
    kicker: route
      ? [messages.list_card.route, days ? format(messages.routes.daysValue, { count: days }) : '']
          .filter(Boolean)
          .join(' · ')
      : messages.list_card.list,
    route,
    items: list.items.slice(0, LIST_CARD_ITEMS).map((item) => ({
      name: item.name,
      ...(item.note ? { note: item.note } : {}),
      ...(item.days !== undefined
        ? { days: format(messages.routes.daysValue, { count: item.days }) }
        : {}),
    })),
    more: Math.max(0, list.items.length - LIST_CARD_ITEMS),
    footer,
  };
}
