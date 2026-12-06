import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { BRAND, getPlaceName, parseListShare } from '@postcards/core';
import { DEFAULT_LOCALE, format, getMessages, isLocale } from '@postcards/i18n';
import { themes } from '@postcards/tokens';

/**
 * Link preview for a shared list (Phase 2 spec §5.4): the flag, "Japonya · Alınacaklar", who
 * shared it and the first items. Built only from the link itself, so it shows nothing the link
 * does not. 1200×630 PNG for WhatsApp, Instagram, X and others.
 */
export const runtime = 'nodejs';

const SIZE = { width: 1200, height: 630 };
const MAX_ITEMS = 6;

/** The brand font, shipped as static TTF under the SIL Open Font License (og-fonts/OFL.txt). */
const font = (file: string) => readFile(join(process.cwd(), 'og-fonts', file));
const fonts = Promise.all([
  font('PlusJakartaSans-Regular.ttf'),
  font('PlusJakartaSans-ExtraBold.ttf'),
]);

/** The fonts have no emoji: they are left out of the picture (they stay in the list itself). */
const noEmoji = (text: string) =>
  text
    .replace(/\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|\u{20E3}|[\u{1F1E6}-\u{1F1FF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

async function flag(code: string): Promise<string | undefined> {
  try {
    const svg = await readFile(join(process.cwd(), 'public', 'flags', `${code.toLowerCase()}.svg`));
    return `data:image/svg+xml;base64,${svg.toString('base64')}`;
  } catch {
    return undefined;
  }
}

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const lang = isLocale(params.lang) ? params.lang : DEFAULT_LOCALE;
  const messages = getMessages(lang);
  const result = parseListShare(params);
  const [regular, extraBold] = await fonts;
  const { colors, stamp } = themes.light;

  const country = result.ok
    ? (getPlaceName(result.list.countryCode)?.[lang] ?? result.list.countryCode)
    : '';
  const listName = !result.ok
    ? messages.shared_list.broken
    : result.list.kind === 'route'
      ? (result.list.title ?? '')
      : messages.lists.kinds[result.list.kind];
  const by = result.ok
    ? result.list.nickname
      ? format(messages.shared_list.byName, { name: result.list.nickname })
      : messages.shared_list.byFriend
    : '';
  const items = result.ok ? result.list.items.slice(0, MAX_ITEMS).map((i) => noEmoji(i.name)) : [];
  const more = result.ok ? result.list.items.length - items.length : 0;
  const flagSrc = result.ok ? await flag(result.list.countryCode) : undefined;

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        background: colors.background,
        color: colors.text,
        fontFamily: 'Jakarta',
        padding: 56,
        gap: 40,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: 470,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              display: 'flex',
              width: 44,
              height: 44,
              borderRadius: 22,
              border: `3px dashed ${colors.primary}`,
            }}
          />
          <div style={{ fontSize: 34, fontWeight: 800, color: colors.primary }}>{BRAND.name}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {flagSrc && (
            // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og
            <img
              src={flagSrc}
              width={120}
              height={90}
              alt=""
              style={{ borderRadius: 12, border: `2px solid ${colors.border}` }}
            />
          )}
          <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.05 }}>{country}</div>
          <div style={{ fontSize: 40, fontWeight: 800, color: colors.primary, lineHeight: 1.1 }}>
            {noEmoji(listName)}
          </div>
          <div style={{ fontSize: 26, color: colors.textMuted }}>{noEmoji(by)}</div>
        </div>
        <div style={{ fontSize: 22, color: colors.textMuted }}>{BRAND.domain}</div>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          flexGrow: 1,
          gap: 14,
          padding: 36,
          borderRadius: 28,
          background: stamp.blush.paper,
          border: `2px dashed ${stamp.blush.ink}`,
        }}
      >
        {items.map((name, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: 22,
                border: `2px solid ${stamp.blush.ink}`,
                color: stamp.blush.ink,
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              {index + 1}
            </div>
            <div style={{ fontSize: 30, lineHeight: 1.2, color: colors.text }}>{name}</div>
          </div>
        ))}
        {more > 0 && (
          <div style={{ fontSize: 24, color: stamp.blush.ink, fontWeight: 800 }}>{`+${more}`}</div>
        )}
        {result.ok && (
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              marginTop: 10,
              padding: '12px 24px',
              borderRadius: 999,
              background: colors.primary,
              color: colors.onPrimary,
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            {messages.shared_list.addToMine}
          </div>
        )}
      </div>
    </div>,
    {
      ...SIZE,
      fonts: [
        { name: 'Jakarta', data: regular, weight: 400, style: 'normal' },
        { name: 'Jakarta', data: extraBold, weight: 800, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=86400, immutable' },
    },
  );
}
