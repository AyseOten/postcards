/**
 * Draws one frame of the Travel Replay on a 1080 × 1920 canvas (Replay spec §5.2, ADR 0033):
 * the opening, the globe filling in, each trip's route (with its photo, if one was picked), the
 * numbers counting up and the stamps. All motion comes from @postcards/core (tested there); this
 * file only paints it, with the app's own tokens.
 */
import type { CountryCode, ReplayLine, ReplayScript } from '@postcards/core';
import { globeArc, placeCentre, projectGlobe } from '@postcards/core/globe';
// Kept out of the main entry: it pulls in the globe's shapes, needed only by the Replay.
import {
  countUp,
  filledCountries,
  globeCentreAt,
  routeAt,
  sceneTime,
  tripLegs,
} from '@postcards/core/replay-motion';
import { themes } from '@postcards/tokens';
import { drawPostageStamp } from '../share-card/draw';

export const REPLAY_WIDTH = 1080;
export const REPLAY_HEIGHT = 1920;
/** Instagram covers the top 250 px and the bottom 340 px of a story (spec §5.2). */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = REPLAY_HEIGHT - 340;

export interface ReplayFrameInput {
  script: ReplayScript;
  /** Each of script.lines in the user's language (replayLineText), by key. */
  line: (key: ReplayLine['key']) => string | undefined;
  /** A country's name in the user's language. */
  name: (code: CountryCode) => string;
  labels: { countries: string; newCountries: string; continents: string; km: string; days: string };
  brand: string;
  domain: string;
  /** Photos picked for trips, by trip id; used only while the video is made (spec §5.5a). */
  photos?: ReadonlyMap<string, CanvasImageSource>;
  font: (weight: number, size: number) => string;
  numberFormat: Intl.NumberFormat;
}

const { colors, status } = themes.light;
const GLOBE = 960;
const GLOBE_TOP = 520;

/** Fades a scene in over its first 12% (cuts between scenes are soft). */
const fadeIn = (t: number) => Math.min(1, t / 0.12);

function centred(ctx: CanvasRenderingContext2D, text: string, y: number, maxWidth = 900) {
  ctx.textAlign = 'center';
  ctx.fillText(text, REPLAY_WIDTH / 2, y, maxWidth);
}

/** The globe at a centre, with the given countries filled in teal. */
function drawGlobe(
  ctx: CanvasRenderingContext2D,
  centre: { lon: number; lat: number },
  filled: ReadonlySet<CountryCode>,
) {
  const frame = projectGlobe({ centre, zoom: 1, width: GLOBE, height: GLOBE });
  ctx.save();
  ctx.translate((REPLAY_WIDTH - GLOBE) / 2, GLOBE_TOP);
  ctx.fillStyle = colors.mapOcean;
  ctx.fill(new Path2D(frame.sphere));
  ctx.strokeStyle = colors.mapGraticule;
  ctx.lineWidth = 1;
  ctx.stroke(new Path2D(frame.graticule));
  for (const shape of frame.shapes) {
    const path = new Path2D(shape.d);
    ctx.fillStyle = filled.has(shape.code) ? status.visited.mapFill : colors.mapLand;
    ctx.fill(path);
    ctx.strokeStyle = colors.mapLandBorder;
    ctx.lineWidth = 0.8;
    ctx.stroke(path);
  }
  ctx.restore();
  return { centre, offsetX: (REPLAY_WIDTH - GLOBE) / 2, offsetY: GLOBE_TOP };
}

/** A tilted polaroid with the trip's photo, cropped to a square (spec §5.5a). */
function drawPolaroid(ctx: CanvasRenderingContext2D, image: CanvasImageSource, t: number) {
  const size = 420;
  const pad = 22;
  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 3);
  ctx.translate(REPLAY_WIDTH - 300, GLOBE_TOP + 140);
  ctx.rotate(0.07);
  ctx.shadowColor = 'rgba(24, 59, 86, 0.25)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = colors.surface;
  ctx.fillRect(-size / 2 - pad, -size / 2 - pad, size + pad * 2, size + pad * 4);
  ctx.shadowColor = 'transparent';
  const w = (image as { width: number }).width;
  const h = (image as { height: number }).height;
  const side = Math.min(w, h);
  ctx.drawImage(
    image,
    (w - side) / 2,
    (h - side) / 2,
    side,
    side,
    -size / 2,
    -size / 2,
    size,
    size,
  );
  ctx.restore();
}

/** Paints the frame at `ms` (0–15 000) on a REPLAY_WIDTH × REPLAY_HEIGHT context. */
export function drawReplayFrame(
  ctx: CanvasRenderingContext2D,
  input: ReplayFrameInput,
  ms: number,
): void {
  const { script, font } = input;
  const { kind, t } = sceneTime(ms);
  ctx.save();
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, REPLAY_WIDTH, REPLAY_HEIGHT);
  ctx.globalAlpha = fadeIn(t);
  ctx.textBaseline = 'alphabetic';

  if (kind === 'opening') {
    ctx.fillStyle = colors.primary;
    ctx.font = font(700, 260);
    centred(ctx, String(script.year), 1000);
    ctx.font = font(600, 56);
    ctx.fillStyle = colors.text;
    centred(ctx, input.line('opening') ?? '', 1110);
    ctx.font = font(700, 44);
    ctx.fillStyle = colors.textMuted;
    centred(ctx, input.brand, SAFE_BOTTOM - 40);
  }

  if (kind === 'globe') {
    drawGlobe(ctx, globeCentreAt(script, t), new Set(filledCountries(script, t)));
    ctx.fillStyle = colors.text;
    ctx.font = font(700, 64);
    centred(ctx, input.line('countries') ?? '', SAFE_TOP + 120);
  }

  if (kind === 'routes') {
    const { index, progress } = routeAt(script, t);
    const trip = script.trips[index];
    if (trip) {
      const legs = tripLegs(trip.airports, trip.countries);
      const centre = placeCentre(trip.countries[0] as CountryCode) ??
        legs[0] ?? { lon: 35, lat: 39 };
      const globe = drawGlobe(ctx, centre, new Set(script.countries));
      ctx.save();
      ctx.translate(globe.offsetX, globe.offsetY);
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      const view = { centre, zoom: 1, width: GLOBE, height: GLOBE };
      const steps = Math.max(1, legs.length - 1);
      for (let i = 0; i < legs.length - 1; i++) {
        const leg = Math.min(1, Math.max(0, progress * steps - i));
        if (leg <= 0) break;
        ctx.stroke(new Path2D(globeArc(view, legs[i] as never, legs[i + 1] as never, leg)));
      }
      ctx.restore();
      const photo = input.photos?.get(trip.id);
      if (photo) drawPolaroid(ctx, photo, progress);
      ctx.fillStyle = colors.text;
      ctx.font = font(700, 64);
      centred(ctx, trip.countries.map(input.name).join(' · '), SAFE_TOP + 120);
      ctx.font = font(600, 40);
      ctx.fillStyle = colors.textMuted;
      centred(ctx, input.line(index === 0 ? 'firstTime' : 'longestFlight') ?? '', SAFE_TOP + 190);
    }
  }

  if (kind === 'numbers') {
    const n = script.numbers;
    const rows: [string, number][] = [
      [input.labels.countries, n.countries],
      [input.labels.newCountries, n.newCountries],
      [input.labels.continents, n.continents],
      [input.labels.km, n.km],
      [input.labels.days, n.days],
    ];
    rows.forEach(([label, value], i) => {
      const y = SAFE_TOP + 220 + i * 230;
      ctx.fillStyle = colors.primary;
      ctx.font = font(700, 140);
      centred(ctx, input.numberFormat.format(countUp(value, t)), y);
      ctx.fillStyle = colors.textMuted;
      ctx.font = font(600, 40);
      centred(ctx, label, y + 60);
    });
  }

  if (kind === 'ending') {
    const stamps = script.stamps;
    const w = 260;
    const h = 320;
    stamps.forEach((code, i) => {
      const shown = Math.min(1, Math.max(0, t * 3 - i * 0.25));
      if (shown <= 0) return;
      const col = i % 3;
      const row = Math.floor(i / 3);
      ctx.save();
      ctx.globalAlpha = shown;
      ctx.translate(REPLAY_WIDTH / 2 + (col - 1) * (w + 40), SAFE_TOP + 260 + row * (h + 50));
      ctx.rotate(((i % 2 ? 1 : -1) * 3 * Math.PI) / 180);
      drawPostageStamp(
        ctx,
        code,
        input.name(code).toLocaleUpperCase(),
        w,
        h,
        colors.background,
        font,
      );
      ctx.restore();
    });
    ctx.globalAlpha = Math.min(1, Math.max(0, t * 2 - 0.6));
    ctx.fillStyle = colors.primary;
    ctx.font = font(700, 56);
    centred(ctx, input.line('ending') ?? '', SAFE_BOTTOM - 140);
    ctx.fillStyle = colors.textMuted;
    ctx.font = font(600, 40);
    centred(ctx, input.domain, SAFE_BOTTOM - 70);
  }
  ctx.restore();
}
