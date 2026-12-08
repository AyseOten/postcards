import { BRAND } from '@postcards/core';
import { themes } from '@postcards/tokens';

/** What the yearly recap card shows (Phase 3 spec §5.8): never spending or upcoming trips. */
export interface RecapCardModel {
  year: number;
  kicker: string;
  /** Up to five numbers with their labels, e.g. ["7", "Seyahat"]. */
  stats: [string, string][];
  /** The year's countries, as flags (up to 14). */
  countries: string[];
}

export const RECAP_CARD = { width: 1080, height: 1350 } as const;

function loadImage(src: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = src;
  });
}

/**
 * Draws the yearly recap as a 1080×1350 post on a canvas, on the device: no server, nothing
 * leaves the phone until the user shares it. Light theme always: the card is a picture.
 */
export async function renderRecapCard(model: RecapCardModel, fontFamily: string): Promise<Blob> {
  const { colors, status } = themes.light;
  const { width, height } = RECAP_CARD;
  const pad = 80;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  const font = (weight: number, size: number) => `${weight} ${size}px ${fontFamily}`;
  await Promise.all([
    document.fonts?.load(font(800, 64)),
    document.fonts?.load(font(400, 30)),
  ]).catch(() => undefined);
  const flags = await Promise.all(
    model.countries.slice(0, 14).map((code) => loadImage(`/flags/${code.toLowerCase()}.svg`)),
  );

  // Background and a navy band like a passport cover.
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = colors.primary;
  ctx.beginPath();
  ctx.roundRect(40, 40, width - 80, 520, 48);
  ctx.fill();
  ctx.strokeStyle = colors.rareEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 64, width - 128, 472, 36);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = colors.onPrimary;
  ctx.font = font(800, 44);
  ctx.fillText(BRAND.name, pad + 32, 140);
  ctx.globalAlpha = 0.8;
  ctx.font = font(800, 34);
  ctx.fillText(model.kicker.toLocaleUpperCase(), pad + 32, 250);
  ctx.globalAlpha = 1;
  ctx.font = font(800, 220);
  ctx.fillText(String(model.year), pad + 20, 400);

  // The numbers, in white cards.
  const stats = model.stats.slice(0, 5);
  const cols = Math.min(stats.length, 3);
  const gap = 24;
  const cardW = (width - pad * 2 - gap * (cols - 1)) / cols;
  stats.forEach(([value, label], i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = pad + col * (cardW + gap);
    const y = 610 + row * 200;
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 176, 28);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.font = font(800, 76);
    ctx.fillText(value, x + 32, y + 72);
    ctx.fillStyle = colors.textMuted;
    ctx.font = font(400, 32);
    ctx.fillText(label, x + 32, y + 136);
  });

  // The flags of the year.
  const flagW = 96;
  const flagH = 72;
  const perRow = Math.floor((width - pad * 2 + 16) / (flagW + 16));
  flags.forEach((flag, i) => {
    if (!flag) return;
    const x = pad + (i % perRow) * (flagW + 16);
    const y = 1030 + Math.floor(i / perRow) * (flagH + 16);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, flagW, flagH, 10);
    ctx.clip();
    ctx.drawImage(flag, x, y, flagW, flagH);
    ctx.restore();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, flagW, flagH, 10);
    ctx.stroke();
  });

  ctx.fillStyle = status.visited.mapStroke;
  ctx.font = font(800, 30);
  ctx.textAlign = 'center';
  ctx.fillText(BRAND.domain, width / 2, height - 60);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'),
  );
}
