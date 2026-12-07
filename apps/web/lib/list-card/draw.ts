import { BRAND } from '@postcards/core';
import { themes } from '@postcards/tokens';
import type { ListCardModel } from './model';

/**
 * Draws the list card on a canvas, on the device (Phase 2 spec §5.5): no server, nothing leaves
 * the phone. Loaded on demand. Light theme always: the card is a picture.
 */

const PAD = 72;

/** Vertical positions; the story keeps everything between Instagram's top and bottom controls. */
const LAYOUT = {
  post: { brand: 110, flag: 180, country: 370, list: 470, box: 540, boxEnd: 1230, footer: 1292 },
  story: { brand: 300, flag: 370, country: 560, list: 660, box: 730, boxEnd: 1500, footer: 1560 },
} as const;

function loadImage(src: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = src;
  });
}

/** Cuts text to a width with "…". */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > width) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

/** Renders the card to a PNG blob. `fontFamily` is the page's loaded brand font. */
export async function renderListCard(model: ListCardModel, fontFamily: string): Promise<Blob> {
  const { colors, stamp } = themes.light;
  const ink = stamp.blush.ink;
  const at = LAYOUT[model.format];
  const canvas = document.createElement('canvas');
  canvas.width = model.width;
  canvas.height = model.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  const font = (weight: number, size: number) => `${weight} ${size}px ${fontFamily}`;
  await Promise.all([
    document.fonts?.load(font(800, 64)),
    document.fonts?.load(font(400, 30)),
  ]).catch(() => undefined);
  const flag = await loadImage(`/flags/${model.countryCode.toLowerCase()}.svg`);

  // Paper and a dashed page border.
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, model.width, model.height);
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.roundRect(28, 28, model.width - 56, model.height - 56, 36);
  ctx.stroke();
  ctx.setLineDash([]);

  // Brand: a dashed ring and the name.
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(PAD + 24, at.brand, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = colors.primary;
  ctx.font = font(800, 46);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(BRAND.name, PAD + 66, at.brand + 2);

  // Flag, country, list name.
  if (flag) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(PAD, at.flag, 160, 120, 14);
    ctx.clip();
    ctx.drawImage(flag, PAD, at.flag, 160, 120);
    ctx.restore();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(PAD, at.flag, 160, 120, 14);
    ctx.stroke();
  }
  ctx.fillStyle = colors.textMuted;
  ctx.font = font(800, 30);
  ctx.fillText(model.kicker.toLocaleUpperCase(), PAD + 190, at.flag + 60);
  ctx.fillStyle = colors.text;
  ctx.font = font(800, 92);
  ctx.fillText(fit(ctx, model.country, model.width - PAD * 2), PAD, at.country);
  ctx.fillStyle = colors.primary;
  ctx.font = font(800, 56);
  ctx.fillText(fit(ctx, model.listName, model.width - PAD * 2), PAD, at.list);

  // The items on pastel paper with a dashed edge.
  const boxX = PAD;
  const boxW = model.width - PAD * 2;
  const rows = model.items.length + (model.more > 0 ? 1 : 0);
  // The box fits its rows (110 px each), and never grows past the space it has.
  const step = Math.min(110, (at.boxEnd - at.box - 80) / Math.max(rows, 1));
  const boxH = Math.min(at.boxEnd - at.box, 80 + step * Math.max(rows, 1));
  ctx.fillStyle = stamp.blush.paper;
  ctx.beginPath();
  ctx.roundRect(boxX, at.box, boxW, boxH, 32);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 9]);
  ctx.stroke();
  ctx.setLineDash([]);

  const circle = 26;
  const textX = boxX + 56 + circle * 2 + 24;
  const textW = boxX + boxW - 48 - textX;
  if (model.route && model.items.length > 1) {
    // A dashed route line behind the numbered stops.
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(boxX + 56 + circle, at.box + 40 + step / 2);
    ctx.lineTo(boxX + 56 + circle, at.box + 40 + step * (model.items.length - 0.5));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  model.items.forEach((item, i) => {
    const y = at.box + 40 + step * i + step / 2;
    const cx = boxX + 56 + circle;
    ctx.beginPath();
    ctx.arc(cx, y, circle, 0, Math.PI * 2);
    ctx.fillStyle = model.route && (i === 0 || i === model.items.length - 1) ? ink : colors.surface;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = model.route && (i === 0 || i === model.items.length - 1) ? colors.surface : ink;
    ctx.font = font(800, 26);
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx, y + 1);
    ctx.textAlign = 'left';

    const nameY = item.note ? y - 16 : y;
    ctx.fillStyle = colors.text;
    ctx.font = font(400, 40);
    let name = item.name;
    if (item.days) name = `${name}  ·  ${item.days}`;
    ctx.fillText(fit(ctx, name, textW), textX, nameY);
    if (item.note) {
      ctx.fillStyle = colors.textMuted;
      ctx.font = font(400, 28);
      ctx.fillText(fit(ctx, item.note, textW), textX, y + 24);
    }
  });
  if (model.more > 0) {
    ctx.fillStyle = ink;
    ctx.font = font(800, 34);
    ctx.fillText(`+${model.more}`, textX, at.box + 40 + step * model.items.length + step / 2);
  }

  ctx.fillStyle = colors.textMuted;
  ctx.font = font(400, 30);
  ctx.textAlign = 'center';
  ctx.fillText(model.footer, model.width / 2, at.footer);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'),
  );
}
