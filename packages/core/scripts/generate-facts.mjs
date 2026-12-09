/**
 * Generates src/countries/facts.generated.ts: a short fact sheet and a photo for each markable
 * place (ADR 0022).
 * - The currency from Wikidata (CC0). Capital, population, driving side and calling code were
 *   shown until 2026-12-07; the product owner found them less useful than visa and tips.
 *   Official languages are left out: Wikidata mixes national, regional and minority languages.
 * - Photo: the main image (P18) when it is a wide, large photo, else the capital's main image when
 *   it is one (2026-12-09: 132 of 199 countries had fallen back to a thin Wikivoyage banner, which
 *   looked blurred once cropped for a card), else the Wikivoyage banner (P948),
 *   from Wikimedia Commons with its author and licence (ADR 0022, amended 2026-12-07). Only free licences are kept (CC0, public domain, CC BY, CC BY-SA).
 *
 * Network access is needed, so this runs by hand (`pnpm generate:facts`), not in tests; tests
 * check the shape of the generated file instead.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listMarkable } from '../src/countries/index.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../src/countries/facts.generated.ts');
/** A generic client name, as Wikimedia asks (no personal details). */
const USER_AGENT = 'postcards-data-script/1.0';
const SPARQL = 'https://query.wikidata.org/sparql';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
/** Codes that are not ISO 3166-1 in Wikidata: our code → Wikidata item. */
const ITEMS_BY_HAND = { XK: 'Q1246', XN: 'Q23681' };
/** The largest copy we load: Commons serves 960, 1280, 1920 and 3840 px thumbnails. */
const PHOTO_WIDTH = 1920;
/** A main image is used only when it is landscape and big enough for the hero. */
const NOT_A_PHOTO =
  /(map|flag|satellite|ISS\d|[ _]from[ _]ISS|astronaut|NASA|stamp|location|seal|emblem|coat[ _]of[ _]arms|dannebrog)/i;
/**
 * Commons photos picked by hand for popular countries that had only a thin banner (2026-12-09):
 * large landscape photos of a well-known place, no portraits. Their licence is still checked.
 */
const PHOTO_BY_HAND = {
  AZ: 'Centro histórico, Baku, Azerbaiyán, 2016-09-26, DD 221-223 HDR.jpg',
  CA: '1 moraine lake pano 2019.jpg',
  CH: '1 lauterbrunnen valley 2012.jpg',
  CL: 'A view towards Torres Del Paine.jpg',
  CY: 'Petra tou romiou 5.jpg',
  GY: 'Kaieteur Falls Guyana (2) 2007.jpg',
  ID: 'Rice terraces, Bali.jpg',
  IR: 'Naqsh-e Jahan Square from the gheisariye Vault.jpg',
  JM: 'Jamaica, Negril, Bloody Bay 2013 (8488947867).jpg',
  KH: 'Angkor Wat with its reflection (cropped).jpg',
  KW: 'Kuwait City Kuwait Towers View to the al-Hamra Tower.jpg',
  KZ: 'БАО, Большое Алматинское озеро. ( Big Almaty Lake).jpg',
  MG: '" Avenue of the Baobabs " (Adansonia grandidieri) (9576865450).jpg',
  NI: 'Catedral de Granada, Nicaragua 2.jpg',
  NL: 'The windmills of Kinderdijk.JPG',
  NO: 'Geirangerfjord from Ørnesvingen, 2013 June.jpg',
  NP: 'Kathmandu Durbar Square, Shiva Parvati Temple, Nepal (edit).jpg',
  PY: '00 3819 Asunción - Paraguay (Südamerika).jpg',
  SC: "Anse Source d'Argent - La Digue - Seychelles - 04.jpg",
  SE: 'Skeppsbrokajen Gamla Stan from Skeppsholmen Stockholm 2016 01.jpg',
  UZ: 'Memorial complex "Registan" in Samarkand (0).jpg',
  VN: 'View of sea from Titov Island, Ha Long Bay, Vietnam, 20240128 1337 3732.jpg',
};
/** Main images that are photos but not of the country's places (checked by hand, 2026-12-07). */
const MAIN_IMAGE_SKIP = new Set(['KM', 'MM', 'PE', 'XK']);
const isHeroPhoto = (file, p) =>
  /\.jpe?g$/i.test(file) &&
  !NOT_A_PHOTO.test(file) &&
  p.width >= 1600 &&
  p.width / p.height >= 1.3 &&
  p.width / p.height <= 2.6;
const FREE_LICENCE = /^(cc0|public domain|pd\b|cc by(-sa)? [0-9.]+)/i;

async function sparql(query) {
  const url = `${SPARQL}?query=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/sparql-results+json', 'User-Agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`Wikidata ${response.status}`);
  const json = await response.json();
  return json.results.bindings.map((row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value.value])),
  );
}

const qid = (uri) => uri.split('/').pop();

async function items(codes) {
  const rows = await sparql(`SELECT ?iso ?item WHERE {
    VALUES ?iso { ${codes.map((c) => `"${c}"`).join(' ')} }
    ?item wdt:P297 ?iso . ?item wdt:P31/wdt:P279* wd:Q6256 . }`);
  const byCode = { ...ITEMS_BY_HAND };
  for (const row of rows) byCode[row.iso] ??= qid(row.item);
  // Antarctica and anything not typed as a country: take any item with the code.
  const missing = codes.filter((c) => !byCode[c]);
  if (missing.length) {
    const rest = await sparql(`SELECT ?iso ?item WHERE {
      VALUES ?iso { ${missing.map((c) => `"${c}"`).join(' ')} } ?item wdt:P297 ?iso . }`);
    for (const row of rest) byCode[row.iso] ??= qid(row.item);
  }
  return byCode;
}

/** One property for all items, with Turkish and English labels when the value is an item. */
async function property(qids, prop, { labels = false } = {}) {
  const values = qids.map((q) => `wd:${q}`).join(' ');
  const rows = await sparql(`SELECT ?item ?value ${labels ? '?tr ?en' : ''} WHERE {
    VALUES ?item { ${values} }
    ?item p:${prop} ?statement . ?statement ps:${prop} ?value .
    FILTER NOT EXISTS { ?statement wikibase:rank wikibase:DeprecatedRank }
    FILTER NOT EXISTS { ?statement pq:P582 ?end }
    ${
      labels
        ? `OPTIONAL { ?value rdfs:label ?tr FILTER(LANG(?tr) = "tr") }
           OPTIONAL { ?value rdfs:label ?en FILTER(LANG(?en) = "en") }`
        : ''
    }
  } ORDER BY ?item`);
  const out = new Map();
  for (const row of rows) {
    const key = qid(row.item);
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(row);
  }
  return out;
}

/** JSON from Commons, waiting and trying again when it asks us to slow down (up to 4 times). */
async function politeJson(url) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 15000 * (attempt + 1)));
    }
  }
}

/** Commons metadata for image file names, 50 at a time. */
async function commons(files) {
  const info = new Map();
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      prop: 'imageinfo',
      iiprop: 'url|size|extmetadata',
      iiurlwidth: String(PHOTO_WIDTH),
      titles: batch.map((f) => `File:${f}`).join('|'),
    });
    const json = await politeJson(`${COMMONS}?${params}`);
    const normalized = new Map((json.query.normalized ?? []).map((n) => [n.to, n.from]));
    for (const page of Object.values(json.query.pages)) {
      const image = page.imageinfo?.[0];
      if (!image) continue;
      const meta = image.extmetadata ?? {};
      const strip = (html) =>
        (html ?? '')
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim();
      const title = normalized.get(page.title) ?? page.title;
      info.set(title.replace(/^File:/, ''), {
        url: image.thumburl ?? image.url,
        width: image.width,
        height: image.height,
        page: image.descriptionurl,
        author: strip(meta.Artist?.value).slice(0, 80) || 'Wikimedia Commons',
        licence: strip(meta.LicenseShortName?.value),
      });
    }
  }
  return info;
}

const fileOf = (uri) => decodeURIComponent(uri.split('/Special:FilePath/').pop());

const codes = listMarkable().map((c) => c.code);
const byCode = await items(codes);
const qids = Object.values(byCode);
const [currency, banner, image, capitalRows] = await Promise.all([
  sparql(`SELECT ?item ?code WHERE { VALUES ?item { ${qids.map((q) => `wd:${q}`).join(' ')} }
      ?item p:P38 ?s . ?s ps:P38 ?c . ?c wdt:P498 ?code .
      FILTER NOT EXISTS { ?s pq:P582 ?end } FILTER NOT EXISTS { ?s wikibase:rank wikibase:DeprecatedRank } }`),
  property(qids, 'P948'),
  property(qids, 'P18'),
  sparql(`SELECT ?item ?value WHERE { VALUES ?item { ${qids.map((q) => `wd:${q}`).join(' ')} }
      ?item p:P36 ?s . ?s ps:P36 ?capital . ?capital wdt:P18 ?value .
      FILTER NOT EXISTS { ?s pq:P582 ?end } FILTER NOT EXISTS { ?s wikibase:rank wikibase:DeprecatedRank } }`),
]);
/** The capital's main images per country item. */
const capitalImage = new Map();
for (const row of capitalRows) {
  const key = qid(row.item);
  if (!capitalImage.has(key)) capitalImage.set(key, []);
  capitalImage.get(key).push(row);
}

const currencies = new Map();
for (const row of currency) {
  const key = qid(row.item);
  if (!currencies.has(key)) currencies.set(key, new Set());
  // P498 sometimes also holds the numeric code ("203"); keep the letters only.
  if (/^[A-Z]{3}$/.test(row.code)) currencies.get(key).add(row.code);
}

/** Candidate photos per item: main images (used only when wide and large), then banners. */
const mainFiles = new Map();
const bannerFiles = new Map();
const capitalFiles = new Map();
for (const q of qids) {
  capitalFiles.set(
    q,
    (capitalImage.get(q) ?? []).map((r) => fileOf(r.value)),
  );
  mainFiles.set(
    q,
    (image.get(q) ?? []).map((r) => fileOf(r.value)),
  );
  bannerFiles.set(
    q,
    (banner.get(q) ?? []).map((r) => fileOf(r.value)),
  );
}
const codeOf = new Map(Object.entries(byCode).map(([code, q]) => [q, code]));
const handFile = (q) => PHOTO_BY_HAND[codeOf.get(q)];
const candidates = new Map(
  qids.map((q) => [
    q,
    [
      ...new Set([
        ...(handFile(q) ? [handFile(q)] : []),
        ...mainFiles.get(q),
        ...capitalFiles.get(q),
        ...bannerFiles.get(q),
      ]),
    ],
  ]),
);
const photos = await commons([...new Set([...candidates.values()].flat())]);

const facts = {};
const skipped = [];
for (const code of codes) {
  const q = byCode[code];
  if (!q) {
    skipped.push(`${code}: no Wikidata item`);
    continue;
  }
  const found = (candidates.get(q) ?? []).map((f) => photos.get(f)).filter(Boolean);
  const free = (p) => p && FREE_LICENCE.test(p.licence);
  const main = MAIN_IMAGE_SKIP.has(code)
    ? undefined
    : mainFiles
        .get(q)
        .map((f) => [f, photos.get(f)])
        .find(([f, p]) => free(p) && isHeroPhoto(f, p))?.[1];
  const capital = capitalFiles
    .get(q)
    .map((f) => [f, photos.get(f)])
    .find(([f, p]) => free(p) && isHeroPhoto(f, p))?.[1];
  const wide = bannerFiles
    .get(q)
    .map((f) => photos.get(f))
    .find(free);
  const anyPhoto = (candidates.get(q) ?? [])
    .filter((f) => !NOT_A_PHOTO.test(f))
    .map((f) => photos.get(f))
    .find(free);
  const byHand = handFile(q) ? photos.get(handFile(q)) : undefined;
  const photo = (free(byHand) ? byHand : undefined) ?? main ?? capital ?? wide ?? anyPhoto;
  if (!photo)
    skipped.push(
      `${code}: no photo with a free licence (${found.map((p) => p.licence).join(', ')})`,
    );
  const hasPhoto = Boolean(photo);
  facts[code] = {
    ...(currencies.get(q)?.size ? { currencies: [...currencies.get(q)].sort().slice(0, 3) } : {}),
    ...(hasPhoto
      ? {
          photo: {
            url: photo.url.split('?')[0],
            page: photo.page,
            author: photo.author,
            licence: photo.licence,
            width: Math.min(photo.width, PHOTO_WIDTH),
            height: Math.round((photo.height * Math.min(photo.width, PHOTO_WIDTH)) / photo.width),
          },
        }
      : {}),
  };
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  OUT,
  `// Generated by scripts/generate-facts.mjs on ${today} from Wikidata (CC0) and Wikimedia
// Commons (each photo's own licence and author). Do not edit by hand; run \`pnpm generate:facts\`.
import type { CountryFacts } from './facts';

export const FACTS_SOURCE_DATE = '${today}';

export const COUNTRY_FACTS: Readonly<Record<string, CountryFacts>> = ${JSON.stringify(facts, null, 2)};
`,
);
console.log(`Wrote ${Object.keys(facts).length} countries.`);
for (const line of skipped) console.log(`  skipped ${line}`);
