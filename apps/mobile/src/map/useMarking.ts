import { useCallback, useState } from 'react';
import {
  getCelebrations,
  getPlaceName,
  nextMark,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { useI18n } from '../i18n';

/** Short status names, as on the map's buttons and legend. */
export function useStatusNames(): Record<MarkStatus, string> {
  const { messages } = useI18n();
  return {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };
}

interface Marks {
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  setStatus: (code: CountryCode, status: MarkStatus) => Promise<void>;
  remove: (code: CountryCode) => Promise<void>;
  restore: (code: CountryCode, previous: CountryMark | undefined) => Promise<void>;
}

/**
 * Marking from the map card and from the list, with one undo (ADR 0009): choosing a status
 * marks the country, choosing the current one again removes it, and "Geri al" puts back what
 * was there before.
 */
export function useMarking({ byCode, setStatus, remove, restore }: Marks) {
  const { messages, locale } = useI18n();
  const statusName = useStatusNames();
  const [undo, setUndo] = useState<{ code: CountryCode; previous?: CountryMark; text: string }>();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;

  const choose = async (code: CountryCode, status: MarkStatus) => {
    const previous = byCode.get(code);
    if (previous?.status === status) {
      await remove(code);
      setUndo({ code, previous, text: format(messages.map.removed, { place: name(code) }) });
      return;
    }
    const before = [...byCode.values()];
    const after = [
      ...before.filter((m) => m.countryCode !== code),
      nextMark(previous, code, status),
    ];
    const added = getCelebrations(before, after).newCountry;
    await setStatus(code, status);
    const text = format(messages.map.marked, { place: name(code), status: statusName[status] });
    setUndo({
      code,
      previous,
      // "Japonya · Gittim · 24. ülke!" when this mark added a country, as on the web.
      text:
        added?.code === code
          ? format(messages.celebrate.newCountry, { text, count: added.count })
          : text,
    });
  };

  const undoLast = () => {
    if (undo) void restore(undo.code, undo.previous);
    setUndo(undefined);
  };
  const clear = useCallback(() => setUndo(undefined), []);

  return {
    undo,
    choose: (code: CountryCode, status: MarkStatus) => void choose(code, status),
    undoLast,
    clear,
  };
}
