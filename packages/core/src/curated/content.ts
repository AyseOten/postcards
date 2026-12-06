import type { CuratedList, CuratedTip } from './types';

/**
 * Hand-written suggestions and tips (Phase 2 spec §5.7, §5.7a). DRAFT, 2026-12-07: written by
 * Claude for the product owner to check and rewrite. Only well-known, stable facts; no exact
 * prices; rules link to an official source.
 */

export const CURATED_LISTS: readonly CuratedList[] = [
  {
    countryCode: 'JP',
    kind: 'buy',
    checked: '2026-12',
    items: [
      {
        name: { tr: 'Japon güneş kremleri', en: 'Japanese sunscreen' },
        note: {
          tr: 'Biore, Anessa, Skin Aqua; eczanelerde',
          en: 'Biore, Anessa, Skin Aqua; at drugstores',
        },
      },
      {
        name: {
          tr: 'Matcha ve yöresel KitKat çeşitleri',
          en: 'Matcha and regional KitKat flavours',
        },
      },
      {
        name: { tr: 'Onitsuka Tiger', en: 'Onitsuka Tiger' },
        note: { tr: 'Türkiye’de bulunmayan modeller var', en: 'Models you will not find at home' },
      },
      {
        name: { tr: 'Muji ve Daiso kırtasiye', en: 'Muji and Daiso stationery' },
      },
      {
        name: { tr: 'Matcha tozu', en: 'Matcha powder' },
        note: { tr: 'En iyileri Kyoto, Uji’den', en: 'The best from Uji, Kyoto' },
      },
    ],
  },
  {
    countryCode: 'JP',
    kind: 'eat',
    checked: '2026-12',
    items: [
      {
        name: { tr: 'Ramen', en: 'Ramen' },
        note: { tr: 'Tonkotsu, shoyu, miso', en: 'Tonkotsu, shoyu, miso' },
      },
      {
        name: { tr: 'Konbini onigirisi', en: 'Konbini onigiri' },
        note: { tr: '7-Eleven, Lawson, FamilyMart', en: '7-Eleven, Lawson, FamilyMart' },
      },
      {
        name: { tr: 'Takoyaki', en: 'Takoyaki' },
        note: { tr: 'Osaka’nın sokak lezzeti', en: 'Osaka street food' },
      },
      { name: { tr: 'Bantlı sushi (kaiten-zushi)', en: 'Conveyor-belt sushi (kaiten-zushi)' } },
      {
        name: { tr: 'Matcha tatlıları', en: 'Matcha desserts' },
        note: { tr: 'Kyoto', en: 'Kyoto' },
      },
    ],
  },
  {
    countryCode: 'JP',
    kind: 'see',
    checked: '2026-12',
    items: [
      {
        name: { tr: 'Fushimi Inari', en: 'Fushimi Inari' },
        note: {
          tr: 'Kyoto; kalabalıktan önce, sabah erken',
          en: 'Kyoto; early morning, before the crowds',
        },
      },
      {
        name: { tr: 'Senso-ji', en: 'Senso-ji' },
        note: { tr: 'Tokyo, Asakusa', en: 'Tokyo, Asakusa' },
      },
      {
        name: { tr: 'Arashiyama bambu ormanı', en: 'Arashiyama bamboo grove' },
        note: { tr: 'Kyoto', en: 'Kyoto' },
      },
      { name: { tr: 'Nara geyik parkı', en: 'Nara deer park' } },
      {
        name: { tr: 'Shibuya kavşağı', en: 'Shibuya crossing' },
        note: { tr: 'Tokyo', en: 'Tokyo' },
      },
    ],
  },
  {
    countryCode: 'IT',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Zeytinyağı', en: 'Olive oil' } },
      {
        name: { tr: 'Parmigiano Reggiano', en: 'Parmigiano Reggiano' },
        note: { tr: 'Vakumlu paket bavulda sorun çıkarmaz', en: 'Vacuum-packed travels well' },
      },
      {
        name: { tr: 'Deri ürünler', en: 'Leather goods' },
        note: { tr: 'Floransa', en: 'Florence' },
      },
      {
        name: { tr: 'Limoncello', en: 'Limoncello' },
        note: { tr: 'Amalfi kıyısı', en: 'Amalfi Coast' },
      },
    ],
  },
  {
    countryCode: 'IT',
    kind: 'eat',
    checked: '2026-12',
    items: [
      { name: { tr: 'Cacio e pepe', en: 'Cacio e pepe' }, note: { tr: 'Roma', en: 'Rome' } },
      {
        name: { tr: 'Napoli pizzası', en: 'Neapolitan pizza' },
        note: { tr: 'Napoli', en: 'Naples' },
      },
      { name: { tr: 'Gelato', en: 'Gelato' } },
      {
        name: { tr: 'Aperitivo', en: 'Aperitivo' },
        note: {
          tr: 'Akşamüstü, içkinin yanında atıştırmalıklarla',
          en: 'Early evening, drinks with snacks',
        },
      },
    ],
  },
  {
    countryCode: 'IT',
    kind: 'see',
    checked: '2026-12',
    items: [
      { name: { tr: 'Kolezyum', en: 'Colosseum' }, note: { tr: 'Roma', en: 'Rome' } },
      {
        name: { tr: 'Uffizi Galerisi', en: 'Uffizi Gallery' },
        note: { tr: 'Floransa', en: 'Florence' },
      },
      { name: { tr: 'Cinque Terre', en: 'Cinque Terre' } },
      { name: { tr: 'Venedik kanalları', en: 'The canals of Venice' } },
    ],
  },
  {
    countryCode: 'ES',
    kind: 'eat',
    checked: '2026-12',
    items: [
      { name: { tr: 'Tapas', en: 'Tapas' } },
      { name: { tr: 'Paella', en: 'Paella' }, note: { tr: 'Valensiya', en: 'Valencia' } },
      { name: { tr: 'Churros con chocolate', en: 'Churros con chocolate' } },
      { name: { tr: 'Jamón ibérico', en: 'Jamón ibérico' } },
    ],
  },
  {
    countryCode: 'ES',
    kind: 'see',
    checked: '2026-12',
    items: [
      {
        name: { tr: 'Elhamra Sarayı', en: 'The Alhambra' },
        note: { tr: 'Granada', en: 'Granada' },
      },
      {
        name: { tr: 'Sagrada Família', en: 'Sagrada Família' },
        note: { tr: 'Barselona', en: 'Barcelona' },
      },
      { name: { tr: 'Mezquita', en: 'The Mezquita' }, note: { tr: 'Córdoba', en: 'Córdoba' } },
      {
        name: { tr: 'Plaza de España', en: 'Plaza de España' },
        note: { tr: 'Sevilla', en: 'Seville' },
      },
    ],
  },
];

export const CURATED_TIPS: readonly CuratedTip[] = [
  {
    countryCode: 'JP',
    topic: 'visa',
    passport: 'TR',
    checked: '2026-12',
    text: {
      tr: 'Türk pasaportuyla turistik ziyarette 90 güne kadar vize gerekmez.',
      en: 'With a Turkish passport, no visa is needed for tourist visits of up to 90 days.',
    },
    link: 'https://www.mofa.go.jp/j_info/visit/visa/short/novisa.html',
  },
  {
    countryCode: 'JP',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş verilmez; bırakırsan çoğu zaman geri getirirler.',
      en: 'No tipping; leave money behind and it will often be brought back to you.',
    },
  },
  {
    countryCode: 'JP',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Trende telefonla konuşulmaz, sessiz olunur.',
      en: 'On trains, people keep quiet and do not take phone calls.',
    },
  },
  {
    countryCode: 'JP',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Evlerde, bazı restoranlarda ve tapınaklarda ayakkabılar çıkarılır.',
      en: 'Shoes come off in homes, some restaurants and temples.',
    },
  },
  {
    countryCode: 'IT',
    topic: 'visa',
    passport: 'TR',
    checked: '2026-12',
    text: {
      tr: 'Türk pasaportuyla Schengen vizesi gerekir.',
      en: 'A Schengen visa is needed with a Turkish passport.',
    },
    link: 'https://vistoperitalia.esteri.it',
  },
  {
    countryCode: 'IT',
    topic: 'tickets',
    checked: '2026-12',
    text: {
      tr: 'Kolezyum ve Vatikan Müzeleri biletlerini önceden al; gişe kuyrukları uzun.',
      en: 'Buy Colosseum and Vatican Museums tickets ahead; the queues are long.',
    },
  },
  {
    countryCode: 'IT',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Kahve barda ayakta içilince masadan daha ucuzdur.',
      en: 'Coffee is cheaper standing at the bar than at a table.',
    },
  },
  {
    countryCode: 'ES',
    topic: 'visa',
    passport: 'TR',
    checked: '2026-12',
    text: {
      tr: 'Türk pasaportuyla Schengen vizesi gerekir.',
      en: 'A Schengen visa is needed with a Turkish passport.',
    },
  },
  {
    countryCode: 'ES',
    topic: 'tickets',
    checked: '2026-12',
    text: {
      tr: 'Elhamra biletleri haftalar önce tükenir; önceden al.',
      en: 'Alhambra tickets sell out weeks ahead; book early.',
    },
  },
  {
    countryCode: 'ES',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Akşam yemeği geç yenir; restoranlar çoğu zaman 21.00’den sonra dolar.',
      en: 'Dinner is late; restaurants often fill up after 9 pm.',
    },
  },
  {
    countryCode: 'VA',
    topic: 'dress',
    checked: '2026-12',
    text: {
      tr: 'Aziz Petrus Bazilikası’na omuzlar ve dizler kapalı girilir; şort ve askılıyla alınmazsın.',
      en: 'Shoulders and knees must be covered in St Peter’s Basilica; shorts and tank tops are turned away.',
    },
  },
  {
    countryCode: 'VA',
    topic: 'visa',
    passport: 'TR',
    checked: '2026-12',
    text: {
      tr: 'Vatikan’a İtalya üzerinden girilir; Türk pasaportuyla Schengen vizesi gerekir.',
      en: 'Vatican City is entered through Italy; a Schengen visa is needed with a Turkish passport.',
    },
  },
];
