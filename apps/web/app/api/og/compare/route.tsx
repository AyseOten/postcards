import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { BRAND } from '@postcards/core';
import { DEFAULT_LOCALE, getMessages, isLocale } from '@postcards/i18n';
import { themes } from '@postcards/tokens';
import { PREVIEW_SIZE, previewMap, previewText } from '../../../../lib/og/compare-preview';

/**
 * Link preview for a compare link (SPEC.md §5.12): "Can 6 ülke gezdi. Sen kaç tane?" with the
 * friend's countries on a world map. Same data as the link itself (codes and a nickname), so the
 * preview shows nothing the link does not. 1200×630 PNG for WhatsApp, Instagram, X and others.
 */
export const runtime = 'nodejs';

/** The brand font, shipped as static TTF under the SIL Open Font License (og-fonts/OFL.txt). */
const font = (file: string) => readFile(join(process.cwd(), 'og-fonts', file));
const fonts = Promise.all([
  font('PlusJakartaSans-Regular.ttf'),
  font('PlusJakartaSans-ExtraBold.ttf'),
]);

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const lang = isLocale(params.lang) ? params.lang : DEFAULT_LOCALE;
  const text = previewText(getMessages(lang), params);
  const [regular, extraBold] = await fonts;
  const { colors } = themes.light;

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
        gap: 24,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: 450,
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: text.fontSize, fontWeight: 800, lineHeight: 1.08 }}>
            {text.title}
          </div>
          <div
            style={{
              fontSize: text.fontSize,
              fontWeight: 800,
              lineHeight: 1.08,
              color: colors.primary,
            }}
          >
            {text.question}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              padding: '14px 26px',
              borderRadius: 14,
              background: colors.primary,
              color: colors.onPrimary,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            {text.cta}
          </div>
          <div style={{ fontSize: 22, color: colors.textMuted }}>{BRAND.domain}</div>
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og, not by a browser */}
        <img src={previewMap(text.been)} width={620} height={322} alt="" />
      </div>
    </div>,
    {
      ...PREVIEW_SIZE,
      fonts: [
        { name: 'Jakarta', data: regular, weight: 400, style: 'normal' },
        { name: 'Jakarta', data: extraBold, weight: 800, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=86400, immutable' },
    },
  );
}
