import { isMarkable } from '../countries';
import { foldForSearch } from '../search';
import type { CountryCode } from '../types';

/**
 * List kinds on a country page (Phase 2 spec §5.3, §5.3a):
 * - buy: Alınacaklar, eat: Yenecekler, see: Görülecek ve yapılacaklar (one list each per country);
 * - route: Rotalar, ordered stops with days (several per country, each with a title).
 */
export const LIST_KINDS = ['buy', 'eat', 'see', 'route'] as const;

export type ListKind = (typeof LIST_KINDS)[number];

export const ITEM_NAME_MAX_LENGTH = 80;
export const ITEM_NOTE_MAX_LENGTH = 140;
export const ROUTE_TITLE_MAX_LENGTH = 60;
export const LIST_ITEMS_MAX = 50;
export const ROUTE_STOPS_MAX = 15;
export const ROUTE_STOP_DAYS_MIN = 1;
export const ROUTE_STOP_DAYS_MAX = 30;

/** One line of a list, or one stop of a route. */
export interface ListItem {
  id: string;
  name: string;
  note?: string;
  /** Route stops only: days spent there. */
  days?: number;
  /** "Aldım", "Yedim", "Gittim". Never in a share link or card. */
  done: boolean;
}

/** A user's list for a country. Items are kept inside the list, in their order on screen. */
export interface TravelList {
  id: string;
  countryCode: CountryCode;
  kind: ListKind;
  /** Routes only, e.g. "Endülüs". The other kinds are named by their kind. */
  title?: string;
  items: ListItem[];
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

/** What the user types for a new item or stop. */
export interface ItemInput {
  name: string;
  note?: string;
  days?: number;
}

export function isListKind(value: unknown): value is ListKind {
  return typeof value === 'string' && (LIST_KINDS as readonly string[]).includes(value);
}

/** How many items a list of this kind can hold (§5.3, §5.3a). */
export function itemLimit(kind: ListKind): number {
  return kind === 'route' ? ROUTE_STOPS_MAX : LIST_ITEMS_MAX;
}

/** Characters as people count them (an emoji is one), as for country notes. */
const length = (text: string) => [...text].length;

/** Removes control characters and surrounding spaces; inner runs of spaces become one. */
export function cleanText(text: string): string {
  return text
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Same item name for "Listeme ekle" and "Metinden ekle": case- and accent-insensitive. */
export function isSameItemName(a: string, b: string): boolean {
  return foldForSearch(a) === foldForSearch(b);
}

export type ItemError =
  'empty-name' | 'name-too-long' | 'note-too-long' | 'invalid-days' | 'days-not-allowed';

/** Checks one item's fields for a list of `kind`. Returns a clean copy or the errors. */
export function checkItemInput(
  input: ItemInput,
  kind: ListKind,
): { ok: true; item: ItemInput } | { ok: false; errors: ItemError[] } {
  const errors: ItemError[] = [];
  const name = cleanText(input.name);
  const note = input.note === undefined ? '' : cleanText(input.note);
  if (!name) errors.push('empty-name');
  else if (length(name) > ITEM_NAME_MAX_LENGTH) errors.push('name-too-long');
  if (length(note) > ITEM_NOTE_MAX_LENGTH) errors.push('note-too-long');
  if (input.days !== undefined) {
    if (kind !== 'route') errors.push('days-not-allowed');
    else if (
      !Number.isInteger(input.days) ||
      input.days < ROUTE_STOP_DAYS_MIN ||
      input.days > ROUTE_STOP_DAYS_MAX
    ) {
      errors.push('invalid-days');
    }
  }
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    item: {
      name,
      ...(note ? { note } : {}),
      ...(input.days !== undefined ? { days: input.days } : {}),
    },
  };
}

export type ListError =
  | 'not-an-object'
  | 'invalid-id'
  | 'unknown-country'
  | 'invalid-kind'
  | 'invalid-title'
  | 'invalid-items'
  | 'invalid-item'
  | 'duplicate-item-id'
  | 'too-many-items'
  | 'invalid-created-at'
  | 'invalid-updated-at';

export type ListCheck = { ok: true; list: TravelList } | { ok: false; errors: ListError[] };

const isTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

/**
 * Validates anything that claims to be a list (stored data, later API data) and returns a clean
 * copy with only known fields. Used by every lists repository.
 * - A route needs a title (1–60 characters); other kinds never keep one.
 * - An item without `done` counts as not done.
 */
export function checkList(input: unknown): ListCheck {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['not-an-object'] };
  const raw = input as Record<string, unknown>;
  const errors: ListError[] = [];

  if (typeof raw.id !== 'string' || !raw.id) errors.push('invalid-id');
  if (typeof raw.countryCode !== 'string' || !isMarkable(raw.countryCode)) {
    errors.push('unknown-country');
  }
  const kind = isListKind(raw.kind) ? raw.kind : undefined;
  if (!kind) errors.push('invalid-kind');
  if (!isTimestamp(raw.createdAt)) errors.push('invalid-created-at');
  if (!isTimestamp(raw.updatedAt)) errors.push('invalid-updated-at');

  let title: string | undefined;
  if (kind === 'route') {
    title = typeof raw.title === 'string' ? cleanText(raw.title) : '';
    if (!title || length(title) > ROUTE_TITLE_MAX_LENGTH) errors.push('invalid-title');
  }

  const items: ListItem[] = [];
  if (!Array.isArray(raw.items)) errors.push('invalid-items');
  else if (kind) {
    if (raw.items.length > itemLimit(kind)) errors.push('too-many-items');
    const ids = new Set<string>();
    for (const item of raw.items as unknown[]) {
      const parsed = parseItem(item, kind);
      if (!parsed) {
        errors.push('invalid-item');
        break;
      }
      if (ids.has(parsed.id)) {
        errors.push('duplicate-item-id');
        break;
      }
      ids.add(parsed.id);
      items.push(parsed);
    }
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    list: {
      id: raw.id as string,
      countryCode: raw.countryCode as string,
      kind: kind as ListKind,
      ...(title ? { title } : {}),
      items,
      createdAt: raw.createdAt as string,
      updatedAt: raw.updatedAt as string,
    },
  };
}

function parseItem(input: unknown, kind: ListKind): ListItem | undefined {
  if (typeof input !== 'object' || input === null) return undefined;
  const { id, name, note, days, done } = input as Record<string, unknown>;
  if (typeof id !== 'string' || !id || typeof name !== 'string') return undefined;
  if (note !== undefined && typeof note !== 'string') return undefined;
  if (days !== undefined && typeof days !== 'number') return undefined;
  if (done !== undefined && typeof done !== 'boolean') return undefined;
  const checked = checkItemInput({ name, note, days }, kind);
  if (!checked.ok) return undefined;
  return { id, ...checked.item, done: done === true };
}

/** A new, empty list. Routes need a title. */
export function newList(
  fields: { id: string; countryCode: CountryCode; kind: ListKind; title?: string },
  now: Date,
): TravelList {
  const at = now.toISOString();
  return {
    id: fields.id,
    countryCode: fields.countryCode,
    kind: fields.kind,
    ...(fields.kind === 'route' && fields.title ? { title: cleanText(fields.title) } : {}),
    items: [],
    createdAt: at,
    updatedAt: at,
  };
}

/** The country's list of a single kind (buy, eat, see), if the user has one. */
export function findList(
  lists: readonly TravelList[],
  countryCode: CountryCode,
  kind: Exclude<ListKind, 'route'>,
): TravelList | undefined {
  return lists.find((l) => l.countryCode === countryCode && l.kind === kind);
}

/** The country's lists in screen order: buy, eat, see, then routes oldest first. */
export function listsForCountry(
  lists: readonly TravelList[],
  countryCode: CountryCode,
): TravelList[] {
  const order = (l: TravelList) => LIST_KINDS.indexOf(l.kind);
  return lists
    .filter((l) => l.countryCode === countryCode)
    .sort((a, b) => order(a) - order(b) || a.createdAt.localeCompare(b.createdAt));
}

export type EditResult =
  | { ok: true; list: TravelList }
  | { ok: false; errors: (ItemError | 'list-full' | 'unknown-item')[] };

const touched = (list: TravelList, items: ListItem[], now: Date): TravelList => ({
  ...list,
  items,
  updatedAt: now.toISOString(),
});

/** Adds an item at the end. */
export function addItem(list: TravelList, input: ItemInput, id: string, now: Date): EditResult {
  if (list.items.length >= itemLimit(list.kind)) return { ok: false, errors: ['list-full'] };
  const checked = checkItemInput(input, list.kind);
  if (!checked.ok) return checked;
  return {
    ok: true,
    list: touched(list, [...list.items, { id, ...checked.item, done: false }], now),
  };
}

/** Changes an item's name, note or days. A field left out of `input` is cleared. */
export function updateItem(list: TravelList, id: string, input: ItemInput, now: Date): EditResult {
  const index = list.items.findIndex((i) => i.id === id);
  if (index < 0) return { ok: false, errors: ['unknown-item'] };
  const checked = checkItemInput(input, list.kind);
  if (!checked.ok) return checked;
  const items = list.items.map((item) =>
    item.id === id ? { id, ...checked.item, done: item.done } : item,
  );
  return { ok: true, list: touched(list, items, now) };
}

/** Ticks or unticks an item. */
export function toggleDone(list: TravelList, id: string, now: Date): TravelList {
  return touched(
    list,
    list.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
    now,
  );
}

/**
 * Removes an item. Returns what undo needs: the item and where it was (§5.3: undo toast, no
 * confirmation).
 */
export function removeItem(
  list: TravelList,
  id: string,
  now: Date,
): { list: TravelList; removed?: { item: ListItem; index: number } } {
  const index = list.items.findIndex((i) => i.id === id);
  const item = list.items[index];
  if (!item) return { list };
  return {
    list: touched(
      list,
      list.items.filter((i) => i.id !== id),
      now,
    ),
    removed: { item, index },
  };
}

/** Undo for `removeItem`: puts the item back where it was. */
export function restoreItem(
  list: TravelList,
  removed: { item: ListItem; index: number },
  now: Date,
): TravelList {
  if (list.items.some((i) => i.id === removed.item.id)) return list;
  const items = [...list.items];
  items.splice(Math.min(removed.index, items.length), 0, removed.item);
  return touched(list, items, now);
}

/** Moves an item to a new position (drag, or the up/down buttons for keyboard users). */
export function moveItem(list: TravelList, id: string, toIndex: number, now: Date): TravelList {
  const from = list.items.findIndex((i) => i.id === id);
  const item = list.items[from];
  const to = Math.max(0, Math.min(toIndex, list.items.length - 1));
  if (!item || from === to) return list;
  const items = list.items.filter((i) => i.id !== id);
  items.splice(to, 0, item);
  return touched(list, items, now);
}

/**
 * Adds several items, skipping names already in the list or repeated in the input ("Listeme
 * ekle", "Metinden ekle", "Hepsini ekle"). Items beyond the list's limit and invalid ones are left
 * out and counted, so the UI can say why.
 */
export function mergeItems(
  list: TravelList,
  inputs: readonly ItemInput[],
  newId: () => string,
  now: Date,
): { list: TravelList; added: ListItem[]; duplicates: number; overLimit: number; invalid: number } {
  const items = [...list.items];
  const added: ListItem[] = [];
  let duplicates = 0;
  let overLimit = 0;
  let invalid = 0;
  for (const input of inputs) {
    const checked = checkItemInput(input, list.kind);
    if (!checked.ok) {
      invalid += 1;
      continue;
    }
    if (items.some((i) => isSameItemName(i.name, checked.item.name))) {
      duplicates += 1;
      continue;
    }
    if (items.length >= itemLimit(list.kind)) {
      overLimit += 1;
      continue;
    }
    const item: ListItem = { id: newId(), ...checked.item, done: false };
    items.push(item);
    added.push(item);
  }
  return {
    list: added.length ? touched(list, items, now) : list,
    added,
    duplicates,
    overLimit,
    invalid,
  };
}

/** Total days of a route ("4 durak · 7 gün"); stops without days count as 0. */
export function routeDays(list: Pick<TravelList, 'items'>): number {
  return list.items.reduce((sum, stop) => sum + (stop.days ?? 0), 0);
}

const LEADING_MARKERS = [
  // spaces, emoji, variation selectors, zero-width joiners and keycap marks
  /^(?:\s|\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|\u{20E3})+/u,
  // bullets and dashes
  /^[-*•·▪▫►▶➤→–—✓✔☑]+/u,
  // "1." "2)" "3-" "4:" and keycap numbers "1️⃣"
  /^\d{1,3}(?:[.)\-:]|\u{FE0F}?\u{20E3})/u,
];

/**
 * "Metinden ekle" (§5.3): turns pasted text, such as an Instagram caption, into item names.
 * One line is one item. List numbers, bullets and emoji at the start of a line are removed;
 * empty lines, hashtag-only lines and repeats are skipped. Long lines are cut to the name limit.
 *
 * "1. Shiseido güneş kremi\n2️⃣ Onitsuka Tiger 🥿\n\n#japonya" → ["Shiseido güneş kremi",
 * "Onitsuka Tiger 🥿"]
 */
export function itemsFromText(text: string): string[] {
  const names: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    let name = line;
    let previous: string;
    do {
      previous = name;
      for (const marker of LEADING_MARKERS) name = name.replace(marker, '');
    } while (name !== previous);
    name = cleanText(name);
    if (!name || /^(#[\p{L}\p{N}_]+\s*)+$/u.test(name)) continue;
    if (!/[\p{L}\p{N}]/u.test(name)) continue;
    const chars = [...name];
    if (chars.length > ITEM_NAME_MAX_LENGTH) {
      name = chars
        .slice(0, ITEM_NAME_MAX_LENGTH - 1)
        .join('')
        .trimEnd()
        .concat('…');
    }
    if (names.some((n) => isSameItemName(n, name))) continue;
    names.push(name);
  }
  return names;
}

/** One kind of list across a trip's countries: what "Yerler & alınacaklar" shows. */
export interface TripPlaces {
  kind: Exclude<ListKind, 'route'>;
  items: { countryCode: CountryCode; item: ListItem }[];
}

/**
 * "Yerler & alınacaklar" on a trip (2026-12-10 web design): the user's Gezilecekler, Yenecekler
 * and Alınacaklar lists of the trip's countries, in the trip's country order. Kinds with nothing
 * in them are left out; routes are not places.
 */
export function tripPlaces(
  lists: readonly TravelList[],
  countries: readonly CountryCode[],
): TripPlaces[] {
  const kinds = ['see', 'eat', 'buy'] as const;
  return kinds
    .map((kind) => ({
      kind,
      items: countries.flatMap((code) =>
        lists
          .filter((l) => l.kind === kind && l.countryCode === code)
          .flatMap((l) => l.items.map((item) => ({ countryCode: code, item }))),
      ),
    }))
    .filter((group) => group.items.length > 0);
}
