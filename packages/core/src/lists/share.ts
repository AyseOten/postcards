import { isMarkable } from '../countries';
import { cleanNickname } from '../compare';
import type { CountryCode } from '../types';
import {
  checkItemInput,
  cleanText,
  isListKind,
  itemLimit,
  ROUTE_TITLE_MAX_LENGTH,
  type ItemInput,
  type ListKind,
  type TravelList,
} from './index';

/** Format version written into every list link (Phase 2 spec §5.4). */
export const LIST_LINK_VERSION = 1;

/**
 * Longest query string a list link may have. Some apps cut longer links; above this the UI
 * offers the card instead (§5.4).
 */
export const LIST_LINK_MAX_LENGTH = 1800;

/**
 * What a list link carries, and nothing more (§5.4, ARCHITECTURE.md §13): a nickname, the
 * country, the list kind, a route's title, and the items' names, notes and days. Never done
 * ticks, ratings, other lists or dates.
 */
export interface SharedList {
  nickname: string;
  countryCode: CountryCode;
  kind: ListKind;
  title?: string;
  items: ItemInput[];
}

export function toSharedList(nickname: string, list: TravelList): SharedList {
  return {
    nickname: cleanNickname(nickname),
    countryCode: list.countryCode,
    kind: list.kind,
    ...(list.kind === 'route' && list.title ? { title: list.title } : {}),
    items: list.items.map(({ name, note, days }) => ({
      name,
      ...(note ? { note } : {}),
      ...(days !== undefined ? { days } : {}),
    })),
  };
}

/**
 * The query string of a list link, without "?", e.g. `v=1&d=eyJjIjoiSlAiLC…`. The payload is
 * compact JSON in base64url, so any text (Turkish letters, emoji) survives every app.
 */
export function listShareQuery(shared: SharedList): string {
  const payload: Record<string, unknown> = {
    c: shared.countryCode,
    k: shared.kind,
    i: shared.items.map((item) => {
      const row: (string | number)[] = [item.name];
      if (item.note || item.days !== undefined) row.push(item.note ?? '');
      if (item.days !== undefined) row.push(item.days);
      return row;
    }),
  };
  const nickname = cleanNickname(shared.nickname);
  if (nickname) payload.n = nickname;
  if (shared.title) payload.t = shared.title;
  return `v=${LIST_LINK_VERSION}&d=${base64url(JSON.stringify(payload))}`;
}

export type ListLinkResult = { ok: true; list: SharedList } | { ok: false };

/**
 * Reads a list link's query (from Next.js searchParams or URLSearchParams). Anything broken
 * gives `{ ok: false }` and a friendly message, never an error (§5.4). A newer version is read
 * for the fields this version knows. Invalid items are dropped; too many are cut to the limit.
 */
export function parseListShare(
  params: Record<string, string | string[] | undefined>,
): ListLinkResult {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const version = Number(first(params.v));
  const data = first(params.d);
  if (!Number.isInteger(version) || version < 1 || !data) return { ok: false };

  let payload: unknown;
  try {
    payload = JSON.parse(fromBase64url(data));
  } catch {
    return { ok: false };
  }
  if (typeof payload !== 'object' || payload === null) return { ok: false };
  const { c, k, t, n, i } = payload as Record<string, unknown>;
  if (typeof c !== 'string' || !isMarkable(c.toUpperCase()) || !isListKind(k)) return { ok: false };
  if (!Array.isArray(i)) return { ok: false };

  let title: string | undefined;
  if (k === 'route') {
    title = typeof t === 'string' ? cleanText(t) : '';
    if (!title || [...title].length > ROUTE_TITLE_MAX_LENGTH) return { ok: false };
  }

  const items: ItemInput[] = [];
  for (const row of i as unknown[]) {
    if (!Array.isArray(row) || typeof row[0] !== 'string') continue;
    const [name, note, days] = row as unknown[];
    const checked = checkItemInput(
      {
        name: name as string,
        ...(typeof note === 'string' && note ? { note } : {}),
        ...(k === 'route' && typeof days === 'number' ? { days } : {}),
      },
      k,
    );
    if (checked.ok) items.push(checked.item);
    if (items.length >= itemLimit(k)) break;
  }
  if (items.length === 0) return { ok: false };

  return {
    ok: true,
    list: {
      nickname: typeof n === 'string' ? cleanNickname(n) : '',
      countryCode: c.toUpperCase(),
      kind: k,
      ...(title ? { title } : {}),
      items,
    },
  };
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** UTF-8 bytes of a string, without TextEncoder (core runs everywhere, ARCHITECTURE.md §6). */
function utf8(text: string): number[] {
  const bytes: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63),
      );
    }
  }
  return bytes;
}

function fromUtf8(bytes: number[]): string {
  let text = '';
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i] ?? 0;
    const extra = b >= 0xf0 ? 3 : b >= 0xe0 ? 2 : b >= 0xc0 ? 1 : 0;
    if (extra === 0 && b >= 0x80) throw new Error('bad utf-8');
    let code = extra === 0 ? b : b & (0x3f >> extra);
    for (let j = 1; j <= extra; j += 1) {
      const next = bytes[i + j];
      if (next === undefined || (next & 0xc0) !== 0x80) throw new Error('bad utf-8');
      code = (code << 6) | (next & 63);
    }
    text += String.fromCodePoint(code);
    i += extra + 1;
  }
  return text;
}

/** base64url without padding. */
export function base64url(text: string): string {
  const bytes = utf8(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a = 0, b = 0, c = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | (b << 8) | c;
    const chars = i + 1 >= bytes.length ? 2 : i + 2 >= bytes.length ? 3 : 4;
    for (let j = 0; j < chars; j += 1) out += ALPHABET[(n >> (18 - 6 * j)) & 63];
  }
  return out;
}

export function fromBase64url(data: string): string {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of data) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) throw new Error('bad base64url');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return fromUtf8(bytes);
}
