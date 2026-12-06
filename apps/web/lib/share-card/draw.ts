import { BRAND, getMapDots, getMapFrame, getMapShapes, getMapViewBox } from '@postcards/core';
import { themes } from '@postcards/tokens';
import type { ShareCardModel } from './model';

/**
 * Draws the share card on a canvas, on the device (SPEC.md §5.6, ADR 0014): no server, the
 * marks never leave the phone. Loaded on demand, so the map path data is not in the page bundle.
 * Light theme always: the card is a picture, shown on any background.
 */

const PAD = 72;

/** Vertical positions for each format; the story spreads the same blocks over a taller card. */
const LAYOUT = {
  post: {
    brand: 110,
    heading: 222,
    stamp: 292,
    map: 410,
    numbers: 975,
    stamps: 1100,
    footer: 1292,
  },
  // Instagram covers about 250 px at the top and 340 px at the bottom of a story with its own
  // controls, so everything that matters sits between them.
  story: {
    brand: 300,
    heading: 420,
    stamp: 492,
    map: 610,
    numbers: 1210,
    stamps: 1390,
    footer: 1560,
  },
} as const;

/** The widest the title stamp may be; longer titles get a smaller font instead of squeezing. */
const TITLE_MAX = 760;

function loadImage(src: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = src;
  });
}

/** Text with letter spacing (canvas letterSpacing where supported). */
function spaced(ctx: CanvasRenderingContext2D, spacing: string) {
  if ('letterSpacing' in ctx) (ctx as { letterSpacing: string }).letterSpacing = spacing;
}

/** Draws a dashed-and-solid "postmark" rectangle, like the stamps in the app. */
function frame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.roundRect(x + 9, y + 9, w - 18, h - 18, 8);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMap(ctx: CanvasRenderingContext2D, model: ShareCardModel, top: number) {
  const { colors, status } = themes.light;
  const view = getMapViewBox();
  const width = model.width - PAD * 2;
  const scale = width / view.width;
  const painted = new Map(model.painted.map((p) => [p.code, p.status]));
  ctx.save();
  ctx.translate(PAD, top);
  ctx.scale(scale, scale);
  ctx.fillStyle = colors.mapOcean;
  ctx.fill(new Path2D(getMapFrame().sphere));
  ctx.lineJoin = 'round';
  for (const shape of getMapShapes()) {
    const marked = painted.get(shape.code);
    const path = new Path2D(shape.d);
    ctx.fillStyle = marked
      ? status[marked].mapFill
      : shape.kind === 'markable'
        ? colors.mapLand
        : colors.mapUnavailable;
    ctx.fill(path);
    ctx.strokeStyle = marked ? status[marked].mapStroke : colors.mapLandBorder;
    ctx.lineWidth = marked ? 1.4 : 0.6;
    ctx.stroke(path);
  }
  // Small countries are dots; only the marked ones are drawn, so they stand out.
  for (const dot of getMapDots()) {
    const marked = painted.get(dot.code);
    if (!marked) continue;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = status[marked].mapFill;
    ctx.fill();
    ctx.strokeStyle = status[marked].mapStroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

/** Renders the card to a PNG blob. `fontFamily` is the page's loaded brand font. */
export async function renderShareCard(model: ShareCardModel, fontFamily: string): Promise<Blob> {
  const { colors } = themes.light;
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
  const flags = await Promise.all(
    model.stamps.map((code) => loadImage(`/flags/${code.toLowerCase()}.svg`)),
  );

  // Paper and a passport-page border.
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

  // "PASAPORTUM" and the title in a tilted stamp.
  ctx.textAlign = 'center';
  ctx.fillStyle = colors.textMuted;
  // The heading may be a celebration ("İSKANDİNAVYA VE KUZEY TAMAMLANDI"): shrink to fit.
  const heading = model.heading.toLocaleUpperCase();
  let headingSize = 30;
  spaced(ctx, '6px');
  ctx.font = font(800, headingSize);
  while (ctx.measureText(heading).width > model.width - PAD * 2 && headingSize > 20) {
    headingSize -= 2;
    spaced(ctx, '4px');
    ctx.font = font(800, headingSize);
  }
  ctx.fillText(heading, model.width / 2, at.heading, model.width - PAD * 2);
  const title = model.title.toLocaleUpperCase();
  let titleSize = 50;
  spaced(ctx, '3px');
  ctx.font = font(800, titleSize);
  while (ctx.measureText(title).width > TITLE_MAX && titleSize > 30) {
    titleSize -= 2;
    ctx.font = font(800, titleSize);
  }
  const titleWidth = Math.min(ctx.measureText(title).width, TITLE_MAX);
  ctx.save();
  ctx.translate(model.width / 2, at.stamp + 20);
  ctx.rotate((-3 * Math.PI) / 180);
  frame(ctx, -titleWidth / 2 - 36, -44, titleWidth + 72, 88, colors.primary);
  ctx.fillStyle = colors.primary;
  ctx.fillText(title, 0, 3, titleWidth);
  ctx.restore();
  spaced(ctx, '0px');

  drawMap(ctx, model, at.map);

  // Three big numbers.
  model.numbers.forEach((item, i) => {
    const x = (model.width / 6) * (1 + i * 2);
    ctx.fillStyle = colors.text;
    ctx.font = font(800, 104);
    ctx.fillText(item.value, x, at.numbers);
    ctx.fillStyle = colors.textMuted;
    ctx.font = font(800, 28);
    spaced(ctx, '4px');
    ctx.fillText(item.label.toLocaleUpperCase(), x, at.numbers + 78);
    spaced(ctx, '0px');
  });

  // Newest stamps: flags in tilted postmarks; "+N" for the rest.
  const slots = model.moreStamps > 0 ? model.stamps.slice(0, -1) : model.stamps;
  const count = slots.length + (model.moreStamps > 0 ? 1 : 0);
  const w = 132;
  const h = 104;
  const gap = 20;
  let x = (model.width - (count * w + (count - 1) * gap)) / 2;
  slots.forEach((code, i) => {
    ctx.save();
    ctx.translate(x + w / 2, at.stamps + h / 2);
    ctx.rotate(((i % 2 ? 4 : -4) * Math.PI) / 180);
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 14);
    ctx.fill();
    frame(ctx, -w / 2, -h / 2, w, h, colors.primary);
    const flag = flags[i];
    if (flag) ctx.drawImage(flag, -44, -33, 88, 66);
    else {
      ctx.fillStyle = colors.text;
      ctx.font = font(800, 36);
      ctx.fillText(code, 0, 2);
    }
    ctx.restore();
    x += w + gap;
  });
  if (model.moreStamps > 0) {
    const more = model.moreStamps + 1;
    ctx.fillStyle = colors.surfaceMuted;
    ctx.beginPath();
    ctx.roundRect(x, at.stamps, w, h, 14);
    ctx.fill();
    ctx.fillStyle = colors.text;
    ctx.font = font(800, 40);
    ctx.fillText(`+${more}`, x + w / 2, at.stamps + h / 2 + 2);
  }

  ctx.fillStyle = colors.textMuted;
  ctx.font = font(400, 30);
  ctx.fillText(model.footer, model.width / 2, at.footer);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'),
  );
}
