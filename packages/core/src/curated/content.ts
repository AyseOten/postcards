import type { CuratedList, CuratedTip } from './types';

/**
 * Hand-written suggestions and tips (Phase 2 spec §5.7, §5.7a). DRAFT, 2026-12-07: written by
 * Claude for the product owner to check and rewrite. Only well-known, stable facts; no exact
 * prices; rules link to an official source.
 */

export const CURATED_LISTS: readonly CuratedList[] = [
  // Drafts for the product owner's review (2026-12-09): three things to buy in the best-known
  // countries, shown as "Önerilenler" chips under the list.
  {
    countryCode: 'ES',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Zeytinyağı ve konserve deniz ürünleri', en: 'Olive oil and tinned seafood' } },
      { name: { tr: 'Jamón ibérico (vakumlu)', en: 'Jamón ibérico (vacuum-packed)' } },
      { name: { tr: 'Turrón', en: 'Turrón' } },
    ],
  },
  {
    countryCode: 'FR',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Dijon hardalı', en: 'Dijon mustard' } },
      { name: { tr: 'Eczane kozmetikleri', en: 'Pharmacy skincare' } },
      { name: { tr: 'Bordeaux ya da Provence şarabı', en: 'Wine from Bordeaux or Provence' } },
    ],
  },
  {
    countryCode: 'GR',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Zeytinyağı ve kekik balı', en: 'Olive oil and thyme honey' } },
      { name: { tr: 'Mastika ürünleri', en: 'Mastic products' } },
      { name: { tr: 'Zeytinyağlı sabun', en: 'Olive oil soap' } },
    ],
  },
  {
    countryCode: 'PT',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Konserve sardalya', en: 'Tinned sardines' } },
      { name: { tr: 'Porto şarabı', en: 'Port wine' } },
      { name: { tr: 'Azulejo desenli seramik', en: 'Azulejo-pattern ceramics' } },
    ],
  },
  {
    countryCode: 'NL',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Stroopwafel', en: 'Stroopwafels' } },
      { name: { tr: 'Gouda peyniri (vakumlu)', en: 'Gouda cheese (vacuum-packed)' } },
      { name: { tr: 'Lale soğanı (sertifikalı)', en: 'Tulip bulbs (certified)' } },
    ],
  },
  {
    countryCode: 'GB',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Çay çeşitleri', en: 'Tea blends' } },
      { name: { tr: 'Shortbread bisküvi', en: 'Shortbread biscuits' } },
      { name: { tr: 'Yün atkı', en: 'Wool scarf' } },
    ],
  },
  {
    countryCode: 'US',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Spor ayakkabı ve outlet alışverişi', en: 'Trainers and outlet shopping' } },
      { name: { tr: 'Akçaağaç şurubu ya da yerel bal', en: 'Maple syrup or local honey' } },
      { name: { tr: 'Vitamin ve takviyeler', en: 'Vitamins and supplements' } },
    ],
  },
  {
    countryCode: 'TH',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Ya-dom inhaler ve bitkisel yağlar', en: 'Ya-dom inhalers and herbal balms' } },
      {
        name: {
          tr: 'Kuru meyve ve hindistan cevizi atıştırmalıkları',
          en: 'Dried fruit and coconut snacks',
        },
      },
      { name: { tr: 'İpek ürünler', en: 'Silk goods' } },
    ],
  },
  {
    countryCode: 'AE',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Hurma', en: 'Dates' } },
      { name: { tr: 'Oud ve Arap parfümleri', en: 'Oud and Arabian perfumes' } },
      { name: { tr: 'Baharatlar', en: 'Spices' } },
    ],
  },
  {
    countryCode: 'EG',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Papirüs', en: 'Papyrus' } },
      { name: { tr: 'Mısır pamuğu tekstil', en: 'Egyptian cotton textiles' } },
      { name: { tr: 'Baharat ve kerkede çayı', en: 'Spices and hibiscus tea' } },
    ],
  },
  {
    countryCode: 'MA',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Argan yağı', en: 'Argan oil' } },
      { name: { tr: 'Deri babuş terlik', en: 'Leather babouche slippers' } },
      { name: { tr: 'Ras el hanout baharatı', en: 'Ras el hanout spice' } },
    ],
  },
  {
    countryCode: 'HR',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Lavanta ürünleri', en: 'Lavender products' } },
      { name: { tr: 'Paški sir peyniri', en: 'Paški sir cheese' } },
      { name: { tr: 'Kravat (Kravata)', en: 'A tie (the cravat began here)' } },
    ],
  },
  {
    countryCode: 'CZ',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Bohem kristali', en: 'Bohemian crystal' } },
      { name: { tr: 'Becherovka', en: 'Becherovka' } },
      { name: { tr: 'Ahşap oyuncak', en: 'Wooden toys' } },
    ],
  },
  {
    countryCode: 'AT',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Mozartkugel', en: 'Mozartkugeln' } },
      { name: { tr: 'Manner gofret', en: 'Manner wafers' } },
      { name: { tr: 'Kabak çekirdeği yağı', en: 'Pumpkin seed oil' } },
    ],
  },
  {
    countryCode: 'HU',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Kırmızı toz biber', en: 'Paprika' } },
      { name: { tr: 'Tokaji şarabı', en: 'Tokaji wine' } },
      { name: { tr: 'Pick salamı', en: 'Pick salami' } },
    ],
  },
  {
    countryCode: 'CH',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'İsviçre çikolatası', en: 'Swiss chocolate' } },
      { name: { tr: 'Çakı', en: 'Pocket knife' } },
      { name: { tr: 'Peynir (vakumlu)', en: 'Cheese (vacuum-packed)' } },
    ],
  },
  {
    countryCode: 'IE',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Yün kazak', en: 'Wool jumper' } },
      { name: { tr: 'İrlanda viskisi', en: 'Irish whiskey' } },
      { name: { tr: 'Tereyağı ve peynir', en: 'Butter and cheese' } },
    ],
  },
  {
    countryCode: 'IS',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Lopapeysa yün kazak', en: 'Lopapeysa wool jumper' } },
      { name: { tr: 'Lav tuzu', en: 'Lava salt' } },
      { name: { tr: 'Meyan kökü çikolatası', en: 'Liquorice chocolate' } },
    ],
  },
  {
    countryCode: 'NO',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Kahverengi peynir (brunost)', en: 'Brown cheese (brunost)' } },
      { name: { tr: 'Yün kazak', en: 'Wool jumper' } },
      { name: { tr: 'Somon füme (vakumlu)', en: 'Smoked salmon (vacuum-packed)' } },
    ],
  },
  {
    countryCode: 'MX',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Vanilya', en: 'Vanilla' } },
      { name: { tr: 'Talavera seramik', en: 'Talavera pottery' } },
      { name: { tr: 'Mezcal ya da tekila', en: 'Mezcal or tequila' } },
    ],
  },
  {
    countryCode: 'CA',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Akçaağaç şurubu', en: 'Maple syrup' } },
      { name: { tr: 'Buz şarabı', en: 'Ice wine' } },
      { name: { tr: 'Yerli sanatçı el işleri', en: 'Indigenous art and crafts' } },
    ],
  },
  {
    countryCode: 'AU',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Tim Tam bisküvi', en: 'Tim Tam biscuits' } },
      { name: { tr: 'Okaliptüs ve çay ağacı ürünleri', en: 'Eucalyptus and tea tree products' } },
      { name: { tr: 'Merino yün', en: 'Merino wool' } },
    ],
  },
  {
    countryCode: 'KR',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Kore kozmetiği (K-beauty)', en: 'Korean skincare (K-beauty)' } },
      { name: { tr: 'Ginseng', en: 'Ginseng' } },
      { name: { tr: 'Atıştırmalıklar ve ramen', en: 'Snacks and ramyeon' } },
    ],
  },
  {
    countryCode: 'CN',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Çay (oolong, pu-erh)', en: 'Tea (oolong, pu-erh)' } },
      { name: { tr: 'İpek ürünler', en: 'Silk goods' } },
      { name: { tr: 'Kaligrafi fırçası ve mürekkep', en: 'Calligraphy brushes and ink' } },
    ],
  },
  {
    countryCode: 'ID',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Yerel kahve çekirdeği', en: 'Local coffee beans' } },
      { name: { tr: 'Batik kumaş', en: 'Batik fabric' } },
      { name: { tr: 'Ahşap oyma', en: 'Wood carvings' } },
    ],
  },
  {
    countryCode: 'MV',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Hindistan cevizi ürünleri', en: 'Coconut products' } },
      { name: { tr: 'El dokuması hasır', en: 'Hand-woven mats' } },
      { name: { tr: 'Ahşap tekne (dhoni) maketi', en: 'Model dhoni boat' } },
    ],
  },
  {
    countryCode: 'GE',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Gürcü şarabı', en: 'Georgian wine' } },
      { name: { tr: 'Çurçhela', en: 'Churchkhela' } },
      { name: { tr: 'Svaneti tuzu', en: 'Svanetian salt' } },
    ],
  },
  {
    countryCode: 'SG',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Kaya reçeli (kaya jam)', en: 'Kaya jam' } },
      { name: { tr: 'TWG çayı', en: 'TWG tea' } },
      { name: { tr: 'Tiger Balm', en: 'Tiger Balm' } },
    ],
  },
  {
    countryCode: 'TR',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Lokum', en: 'Turkish delight' } },
      { name: { tr: 'Türk kahvesi ve cezve', en: 'Turkish coffee and a cezve' } },
      { name: { tr: 'Pamuklu peştemal', en: 'Cotton peştemal towel' } },
    ],
  },
  // Draft for the product owner's review (2026-12-08, Stitch design).
  {
    countryCode: 'DE',
    kind: 'buy',
    checked: '2026-12',
    items: [
      { name: { tr: 'Ritter Sport çeşitleri', en: 'Ritter Sport flavours' } },
      {
        name: { tr: 'DM bakım ürünleri', en: 'DM toiletries' },
        note: { tr: 'Balea gibi uygun fiyatlı markalar', en: 'Low-cost brands such as Balea' },
      },
      { name: { tr: 'Ampelmann hatırası', en: 'Ampelmann souvenir' } },
    ],
  },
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
    summary: { tr: '90 güne kadar vize gerekmez', en: 'No visa for up to 90 days' },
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
    summary: { tr: 'Schengen vizesi gerekir', en: 'Schengen visa needed' },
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
    summary: { tr: 'Schengen vizesi gerekir', en: 'Schengen visa needed' },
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
    summary: {
      tr: 'Schengen vizesi gerekir (İtalya üzerinden)',
      en: 'Schengen visa needed (through Italy)',
    },
  },
  // Draft content (2026-12-07), for the product owner to check: seasons and Singapore.
  {
    countryCode: 'JP',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'En güzel zamanlar ilkbahar (mart sonu–nisan, sakura) ve sonbahar (ekim–kasım). Haziran yağışlı, temmuz–ağustos sıcak ve nemli.',
      en: 'Spring (late March–April, cherry blossom) and autumn (October–November) are best. June is rainy, July–August hot and humid.',
    },
  },
  {
    countryCode: 'IT',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan–haziran ve eylül–ekim ideal. Ağustos çok sıcak ve kalabalık; birçok yerel dükkân tatile kapanır.',
      en: 'April–June and September–October are ideal. August is hot and crowded, and many local shops close for holidays.',
    },
  },
  {
    countryCode: 'ES',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'İlkbahar ve sonbahar ideal. Endülüs’te temmuz–ağustos 40 °C’yi geçebilir.',
      en: 'Spring and autumn are ideal. In Andalusia, July–August can pass 40 °C.',
    },
  },
  {
    countryCode: 'SG',
    topic: 'visa',
    passport: 'TR',
    checked: '2026-12',
    text: {
      tr: 'Türk pasaportuyla turistik ziyarette 30 güne kadar vize gerekmez. Gelmeden önce çevrim içi SG Arrival Card doldurulur.',
      en: 'With a Turkish passport, no visa is needed for tourist visits of up to 30 days. Fill in the online SG Arrival Card before arriving.',
    },
    summary: { tr: '30 güne kadar vize gerekmez', en: 'No visa for up to 30 days' },
    link: 'https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements',
  },
  {
    countryCode: 'SG',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Sakız satmak ve satış için ülkeye sokmak yasak. Yere çöp atmanın, metroda yiyip içmenin cezası yüksektir.',
      en: 'Selling chewing gum, or bringing it in to sell, is banned. Littering and eating or drinking on the metro bring heavy fines.',
    },
  },
  {
    countryCode: 'SG',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Metro ve otobüslere durian ile binilmez.',
      en: 'Durian is not allowed on trains and buses.',
    },
  },
  {
    countryCode: 'SG',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Yıl boyu sıcak ve nemli. En yağışlı dönem kasım–ocak; sağanaklar kısa sürer.',
      en: 'Hot and humid all year. November–January is the wettest; showers are short.',
    },
  },
  // Rules and customs for more countries (2026-12-08, product owner: "önemli kuralları ekleyelim").
  {
    countryCode: 'AE',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Toplum içinde öpüşmek, küfür ve kaba el hareketleri para cezası ya da gözaltıyla sonuçlanabilir. Kodein içeren bazı ilaçlar için önceden izin gerekir.',
      en: 'Kissing in public, swearing and rude gestures can bring fines or detention. Some medicines with codeine need approval before you travel.',
    },
  },
  {
    countryCode: 'AE',
    topic: 'dress',
    checked: '2026-12',
    text: {
      tr: 'Camilere omuzlar ve dizler kapalı girilir, kadınlardan başörtüsü istenir. Alışveriş merkezlerinde de kapalı giyim beklenir.',
      en: 'Mosques require covered shoulders and knees, and a headscarf for women. Modest clothes are expected in malls too.',
    },
  },
  {
    countryCode: 'TH',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Elektronik sigara (vape) ülkeye sokmak ve kullanmak yasak; cezası ağır, hapis de olabilir. Kraliyet ailesini eleştirmek ciddi bir suçtur.',
      en: 'Bringing in or using e-cigarettes (vapes) is illegal, with heavy fines or prison. Criticising the royal family is a serious crime.',
    },
  },
  {
    countryCode: 'TH',
    topic: 'dress',
    checked: '2026-12',
    text: {
      tr: 'Tapınaklara ve Büyük Saray’a omuzlar ve dizler kapalı girilir; tapınak içinde ayakkabı çıkarılır.',
      en: 'Temples and the Grand Palace require covered shoulders and knees; shoes come off inside temples.',
    },
  },
  {
    countryCode: 'GR',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Arkeolojik alanlardan taş ya da parça almak yasaktır ve cezası ağırdır.',
      en: 'Taking stones or fragments from archaeological sites is illegal and heavily fined.',
    },
  },
  {
    countryCode: 'GR',
    topic: 'dress',
    checked: '2026-12',
    text: {
      tr: 'Meteora manastırlarında omuzlar kapalı olmalı, kadınlardan etek istenir; girişte örtü verilir. Aynaroz’a (Athos) kadınlar giremez.',
      en: 'Meteora’s monasteries require covered shoulders and a skirt for women; wraps are lent at the door. Women may not enter Mount Athos.',
    },
  },
  {
    countryCode: 'HR',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Split, Hvar ve Dubrovnik’te şehir merkezinde mayoyla ya da üstü çıplak dolaşmanın para cezası var.',
      en: 'Split, Hvar and Dubrovnik fine people walking around the town centre in swimwear or shirtless.',
    },
  },
  // Drafts for the product owner's review (2026-12-08, Stitch design): season, tipping, transport.
  {
    countryCode: 'DE',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–Eylül ılıman; aralıkta Noel pazarları.',
      en: 'Mild from May to September; Christmas markets in December.',
    },
  },
  {
    countryCode: 'DE',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda hesabın %5–10’u kadar yuvarlanır.',
      en: 'In restaurants, round up by about 5–10%.',
    },
  },
  {
    countryCode: 'DE',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'U-Bahn, S-Bahn ve bölgesel trenler tek biletle geçerli.',
      en: 'U-Bahn, S-Bahn and regional trains run on one ticket.',
    },
  },
  {
    countryCode: 'DE',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Pazar ve resmî tatillerde mağazaların çoğu kapalıdır.',
      en: 'Most shops close on Sundays and public holidays.',
    },
  },
  {
    countryCode: 'US',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Alkol 21 yaşından küçüklere satılmaz, kimlik sorulur. Birçok eyalette sokakta açık alkol taşımak yasaktır.',
      en: 'Alcohol is not sold to anyone under 21, and ID is checked. Many states ban open containers of alcohol in public.',
    },
  },
  {
    countryCode: 'SA',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Alkol tamamen yasaktır; ülkeye sokmak da yasaktır.',
      en: 'Alcohol is banned outright, including bringing it into the country.',
    },
  },
  {
    countryCode: 'EG',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Drone’lar önceden izin alınmadıysa gümrükte alıkonulur.',
      en: 'Drones are held at customs unless a permit was arranged in advance.',
    },
  },
  {
    countryCode: 'MA',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Drone’lar önceden izin alınmadıysa gümrükte alıkonulur.',
      en: 'Drones are held at customs unless a permit was arranged in advance.',
    },
  },
  {
    countryCode: 'MV',
    topic: 'laws',
    checked: '2026-12',
    text: {
      tr: 'Alkol yalnızca resort adalarında ve tekne otellerde satılır; yerel adalarda yasaktır. Ülkeye alkol sokmak da yasaktır.',
      en: 'Alcohol is sold only on resort islands and liveaboard boats; it is banned on local islands, and bringing it in is illegal.',
    },
  },
  {
    countryCode: 'MV',
    topic: 'dress',
    checked: '2026-12',
    text: {
      tr: 'Yerel adalarda bikini yalnızca işaretli “bikini plajlarında” giyilir; köy içinde omuzlar ve dizler kapalı olmalı.',
      en: 'On local islands, bikinis are for marked “bikini beaches” only; cover shoulders and knees in the villages.',
    },
  },
  {
    countryCode: 'ID',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bali’ye gelen yabancı turistlerden turist katkı payı alınır; çevrim içi ya da varışta ödenir.',
      en: 'Foreign tourists pay a tourist levy on arrival in Bali, online or at the airport.',
    },
    link: 'https://lovebali.baliprov.go.id/',
  },
  {
    countryCode: 'ID',
    topic: 'dress',
    checked: '2026-12',
    text: {
      tr: 'Bali tapınaklarına sarong ve bel kuşağıyla girilir; girişte kiralanabilir.',
      en: 'Bali’s temples require a sarong and sash; they can be borrowed or rented at the entrance.',
    },
  },
  {
    countryCode: 'GB',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Trafik soldan akar; karşıdan karşıya geçerken önce sağına bak.',
      en: 'Traffic drives on the left; look right first when crossing.',
    },
  },
  {
    countryCode: 'CN',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Nakit ve yabancı kart her yerde geçmez; Alipay ya da WeChat Pay’e yabancı kart bağlanabilir. Google, WhatsApp ve Instagram erişilemez.',
      en: 'Cash and foreign cards are not accepted everywhere; Alipay and WeChat Pay accept foreign cards. Google, WhatsApp and Instagram are blocked.',
    },
  },
  // Drafts for the product owner's review (2026-12-09): the four everyday topics for the
  // best-known countries, as on the Germany page.
  {
    countryCode: 'FR',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan–haziran ve eylül–ekim ılıman ve daha az kalabalık.',
      en: 'April–June and September–October are mild and less crowded.',
    },
  },
  {
    countryCode: 'FR',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Servis ücreti hesaba dahildir; birkaç euro bırakmak nezakettir.',
      en: 'Service is included in the bill; leaving a few euros is a kind gesture.',
    },
  },
  {
    countryCode: 'FR',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Paris’te metro ve RER; şehirler arası hızlı tren TGV, bileti erken almak ucuzdur.',
      en: 'Metro and RER in Paris; TGV high-speed trains between cities are cheaper booked early.',
    },
  },
  {
    countryCode: 'FR',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Dükkâna girerken “Bonjour” demek beklenir; pazar günleri çoğu dükkân kapalıdır.',
      en: 'Say “Bonjour” when you enter a shop; most shops close on Sundays.',
    },
  },
  {
    countryCode: 'IT',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Bölgesel tren biletini binmeden önce makinede onaylat; hızlı trenlerde koltuk numaralıdır.',
      en: 'Validate regional train tickets before boarding; high-speed trains have reserved seats.',
    },
  },
  {
    countryCode: 'IT',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Kafede ayakta (al banco) içmek oturmaktan ucuzdur; kiliselerde omuz ve diz kapalı olmalı.',
      en: 'Coffee at the bar costs less than at a table; cover shoulders and knees in churches.',
    },
  },
  {
    countryCode: 'ES',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş zorunlu değildir; küçük bir yuvarlama yeterlidir.',
      en: 'Tipping is not expected; rounding up a little is enough.',
    },
  },
  {
    countryCode: 'ES',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Şehirler arası hızlı tren (AVE) ve otobüsler yaygın; biletleri önceden almak ucuzdur.',
      en: 'High-speed AVE trains and buses link the cities; tickets are cheaper booked early.',
    },
  },
  {
    countryCode: 'GR',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–haziran ve eylül–ekim deniz ve gezi için ideal; temmuz–ağustos çok sıcak ve kalabalık.',
      en: 'May–June and September–October suit beaches and sights; July–August is hot and crowded.',
    },
  },
  {
    countryCode: 'GR',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda bahşiş %5–10 kadardır; adalarda bazı yerler yalnızca nakit alır.',
      en: 'Restaurant tips are about 5–10%; some places on the islands take cash only.',
    },
  },
  {
    countryCode: 'GR',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Adalar arası feribotlar yazın sıklaşır; yaz aylarında bileti önceden al.',
      en: 'Island ferries run more often in summer; book ahead in high season.',
    },
  },
  {
    countryCode: 'PT',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan–haziran ve eylül–ekim ılıman; yazın Algarve kalabalıktır.',
      en: 'April–June and September–October are mild; the Algarve is busy in summer.',
    },
  },
  {
    countryCode: 'PT',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş zorunlu değildir; hesabı yuvarlamak ya da %5–10 bırakmak yaygındır.',
      en: 'Tipping is optional; rounding up or leaving 5–10% is common.',
    },
  },
  {
    countryCode: 'PT',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Lizbon’da günlük kart tramvay, metro ve otobüste geçer; Lizbon–Porto arası tren yaklaşık 3 saat.',
      en: 'In Lisbon a day pass covers trams, metro and buses; Lisbon to Porto is about 3 hours by train.',
    },
  },
  {
    countryCode: 'PT',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Masaya gelen ekmek, zeytin gibi başlangıçlar (couvert) ücretlidir; istemiyorsan geri gönderebilirsin.',
      en: 'Bread and olives brought to the table (couvert) are charged; you can send them back.',
    },
  },
  {
    countryCode: 'NL',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan–mayıs lale zamanı; yaz ılıman ama yağmur her mevsim olabilir.',
      en: 'April–May is tulip season; summers are mild, but rain can come any time.',
    },
  },
  {
    countryCode: 'NL',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Birçok yer yalnızca kart alır; bahşiş zorunlu değildir.',
      en: 'Many places take cards only; tipping is optional.',
    },
  },
  {
    countryCode: 'NL',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Tren, tramvay ve otobüste temassız banka kartıyla giriş ve çıkış yapabilirsin.',
      en: 'Tap in and out with a contactless bank card on trains, trams and buses.',
    },
  },
  {
    countryCode: 'NL',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Kırmızı asfaltlı bisiklet yolları yayalar için değildir; yürürken dikkat et.',
      en: 'Red-paved bike lanes are not for walking; watch out for cyclists.',
    },
  },
  {
    countryCode: 'GB',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–eylül en uzun ve ılık günler; yağmurluk her mevsim işe yarar.',
      en: 'May–September has the longest, mildest days; a rain jacket helps all year.',
    },
  },
  {
    countryCode: 'GB',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda %10–12,5 servis ücreti genelde hesaba eklenir; barlarda bahşiş beklenmez.',
      en: 'Restaurants often add 10–12.5% service; tips are not expected in pubs.',
    },
  },
  {
    countryCode: 'GB',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Sıraya girmek önemlidir; Londra’da yürüyen merdivende sağda dur.',
      en: 'Queuing matters; on London escalators, stand on the right.',
    },
  },
  {
    countryCode: 'US',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'İlkbahar ve sonbahar çoğu şehir için en rahat dönem; yazın güney eyaletleri çok sıcak.',
      en: 'Spring and autumn suit most cities; southern states are very hot in summer.',
    },
  },
  {
    countryCode: 'US',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda %15–20 bahşiş beklenir; satış vergisi çoğunlukla kasada eklenir.',
      en: 'Restaurants expect 15–20% tips; sales tax is usually added at the till.',
    },
  },
  {
    countryCode: 'US',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Mesafeler uzundur; büyük şehirler dışında araç kiralamak çoğu zaman gerekir.',
      en: 'Distances are long; outside big cities you usually need a car.',
    },
  },
  {
    countryCode: 'TH',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Kasım–şubat serin ve kuru; mayıs–ekim yağmur mevsimi.',
      en: 'November–February is cool and dry; May–October is the rainy season.',
    },
  },
  {
    countryCode: 'TH',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş zorunlu değildir; bozuklukları bırakmak hoş karşılanır.',
      en: 'Tipping is optional; leaving small change is appreciated.',
    },
  },
  {
    countryCode: 'TH',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Bangkok’ta BTS ve MRT trafikten hızlıdır; taksilerde taksimetre açtır.',
      en: 'In Bangkok the BTS and MRT beat the traffic; ask taxis to use the meter.',
    },
  },
  {
    countryCode: 'TH',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Kimsenin başına dokunma, ayağınla bir şeyi gösterme; tapınaklarda ayakkabını çıkar.',
      en: 'Do not touch anyone’s head or point with your feet; take your shoes off in temples.',
    },
  },
  {
    countryCode: 'AE',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Kasım–mart ılıktır; yazın sıcaklık 40 °C’yi geçer.',
      en: 'November–March is warm; summer goes above 40 °C.',
    },
  },
  {
    countryCode: 'AE',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlar çoğu zaman servis ücreti ekler; ek bahşiş isteğe bağlıdır.',
      en: 'Restaurants often add a service charge; extra tips are optional.',
    },
  },
  {
    countryCode: 'AE',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Dubai Metro hızlıdır; metroda yeme içme yasaktır ve kadınlara ayrılmış vagon vardır.',
      en: 'Dubai Metro is fast; eating and drinking are banned, and there is a carriage for women.',
    },
  },
  {
    countryCode: 'AE',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Ramazan’da gündüz toplum içinde yeme içmeye dikkat et.',
      en: 'During Ramadan, be careful about eating and drinking in public by day.',
    },
  },
  {
    countryCode: 'EG',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Ekim–nisan gezmek için en rahat dönem; yazın Luksor ve Asvan çok sıcaktır.',
      en: 'October–April is the most comfortable; Luxor and Aswan are very hot in summer.',
    },
  },
  {
    countryCode: 'EG',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş (bakşiş) yaygındır; küçük banknot taşı.',
      en: 'Tipping (baksheesh) is common; carry small notes.',
    },
  },
  {
    countryCode: 'EG',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Kahire’de uygulamalı taksiler pazarlığı ortadan kaldırır; Luksor–Asvan arası tren ya da Nil gemisiyle gidilir.',
      en: 'In Cairo, ride-hailing apps avoid haggling; travel Luxor–Aswan by train or Nile cruise.',
    },
  },
  {
    countryCode: 'MA',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mart–mayıs ve eylül–kasım ılık; yazın iç bölgeler çok sıcaktır.',
      en: 'March–May and September–November are warm; the interior is very hot in summer.',
    },
  },
  {
    countryCode: 'MA',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Dirhem yurt dışına çıkarılamaz; çarşıda pazarlık beklenir.',
      en: 'Dirhams cannot be taken out of the country; haggling is expected in the souks.',
    },
  },
  {
    countryCode: 'MA',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Şehirler arası trenler (Al Boraq hızlı treni dahil) ve otobüsler rahattır; küçük taksilerde taksimetre iste.',
      en: 'Trains (including the Al Boraq high-speed line) and coaches are comfortable; ask petit taxis for the meter.',
    },
  },
  {
    countryCode: 'HR',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Haziran ve eylül deniz için ideal; temmuz–ağustos kalabalıktır.',
      en: 'June and September are ideal for the sea; July–August is crowded.',
    },
  },
  {
    countryCode: 'HR',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Para birimi euro; bahşiş %10 civarı, zorunlu değildir.',
      en: 'The currency is the euro; tips of about 10% are optional.',
    },
  },
  {
    countryCode: 'HR',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Kıyı şehirleri ve adalar arasında feribot ve katamaran seferleri vardır; yazın bileti önceden al.',
      en: 'Ferries and catamarans link the coast and islands; book ahead in summer.',
    },
  },
  {
    countryCode: 'CZ',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–eylül ılıman; aralıkta Noel pazarları kurulur.',
      en: 'May–September is mild; Christmas markets open in December.',
    },
  },
  {
    countryCode: 'CZ',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Para birimi Çek korunası; döviz bürolarında kuru ve komisyonu kontrol et, sokakta para bozdurma.',
      en: 'The currency is the Czech koruna; check rates and fees at exchange offices and never change money on the street.',
    },
  },
  {
    countryCode: 'CZ',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Prag’da toplu taşıma biletini binmeden önce al ve onaylat; kontrol sıktır.',
      en: 'In Prague, buy and validate your ticket before boarding; checks are frequent.',
    },
  },
  {
    countryCode: 'AT',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Haziran–eylül dağ ve göller için; aralık–mart kayak ve Noel pazarları.',
      en: 'June–September for mountains and lakes; December–March for skiing and Christmas markets.',
    },
  },
  {
    countryCode: 'AT',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş için hesabı %5–10 yuvarlamak yaygındır.',
      en: 'Round the bill up by 5–10% as a tip.',
    },
  },
  {
    countryCode: 'AT',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Trenler dakik ve rahattır; otoyolda araç için vinyet gerekir.',
      en: 'Trains are punctual and comfortable; motorways need a vignette.',
    },
  },
  {
    countryCode: 'AT',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Pazar günleri mağazaların çoğu kapalıdır.',
      en: 'Most shops close on Sundays.',
    },
  },
  {
    countryCode: 'HU',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan–haziran ve eylül–ekim ılıman; kışın termal hamamlar keyiflidir.',
      en: 'April–June and September–October are mild; thermal baths are lovely in winter.',
    },
  },
  {
    countryCode: 'HU',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Para birimi forint; restoranlar bazen servis ücreti ekler, hesabı kontrol et.',
      en: 'The currency is the forint; restaurants sometimes add service, so check the bill.',
    },
  },
  {
    countryCode: 'HU',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Budapeşte’de biletini binmeden önce onaylat; 2 numaralı tramvay Tuna kıyısından geçer.',
      en: 'In Budapest, validate tickets before boarding; tram 2 runs along the Danube.',
    },
  },
  {
    countryCode: 'CH',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Haziran–eylül yürüyüş için; aralık–mart kayak için.',
      en: 'June–September for hiking; December–March for skiing.',
    },
  },
  {
    countryCode: 'CH',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Para birimi İsviçre frangı; fiyatlar yüksektir, servis fiyata dahildir.',
      en: 'The currency is the Swiss franc; prices are high and service is included.',
    },
  },
  {
    countryCode: 'CH',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Trenler çok dakiktir; Swiss Travel Pass tren, otobüs ve gemide geçer.',
      en: 'Trains are very punctual; the Swiss Travel Pass covers trains, buses and boats.',
    },
  },
  {
    countryCode: 'CH',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Pazar günleri dükkânlar kapalıdır ve sessizliğe dikkat edilir.',
      en: 'Shops close on Sundays, and people keep the day quiet.',
    },
  },
  {
    countryCode: 'IE',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–eylül uzun günler; yağmur her mevsim olasıdır.',
      en: 'May–September has long days; rain is possible any time.',
    },
  },
  {
    countryCode: 'IE',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Para birimi euro; restoranlarda %10–15 bahşiş yaygındır, barlarda beklenmez.',
      en: 'The currency is the euro; 10–15% tips are usual in restaurants but not in pubs.',
    },
  },
  {
    countryCode: 'IE',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Dublin’de Leap Card ile otobüs, tramvay ve trende daha ucuza yolculuk edilir.',
      en: 'In Dublin, a Leap Card makes buses, trams and trains cheaper.',
    },
  },
  {
    countryCode: 'IS',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Haziran–ağustos gece yarısı güneşi; eylül–mart kuzey ışıkları.',
      en: 'June–August brings the midnight sun; September–March the northern lights.',
    },
  },
  {
    countryCode: 'IS',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Neredeyse her yerde kart geçer; bahşiş beklenmez.',
      en: 'Cards work almost everywhere; tipping is not expected.',
    },
  },
  {
    countryCode: 'IS',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Çevre yolu için araç kiralamak en rahatıdır; F yollarına yalnızca 4x4 araçla girilir.',
      en: 'Renting a car is easiest for the Ring Road; F-roads are for 4x4s only.',
    },
  },
  {
    countryCode: 'IS',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Termal havuzlara girmeden önce mayosuz duş almak zorunludur.',
      en: 'You must shower without a swimsuit before entering thermal pools.',
    },
  },
  {
    countryCode: 'NO',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Haziran–ağustos fiyortlar için; eylül–mart kuzey ışıkları.',
      en: 'June–August for the fjords; September–March for the northern lights.',
    },
  },
  {
    countryCode: 'NO',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Neredeyse her yerde kart geçer; şarap ve sert içki yalnızca Vinmonopolet dükkânlarında satılır.',
      en: 'Cards work almost everywhere; wine and spirits are sold only at Vinmonopolet shops.',
    },
  },
  {
    countryCode: 'NO',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Fiyort bölgesinde tren, feribot ve otobüs birbirine bağlıdır; Bergen hattı çok manzaralıdır.',
      en: 'In fjord country, trains, ferries and buses connect; the Bergen Line is very scenic.',
    },
  },
  {
    countryCode: 'MX',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Kasım–nisan kuru mevsim; haziran–ekim yağmur ve kasırga dönemi.',
      en: 'November–April is the dry season; June–October brings rain and hurricanes.',
    },
  },
  {
    countryCode: 'MX',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda %10–15 bahşiş beklenir.',
      en: 'Restaurants expect 10–15% tips.',
    },
  },
  {
    countryCode: 'MX',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Şehirler arası birinci sınıf otobüsler rahattır; sokak taksisi yerine uygulamalı araç tercih et.',
      en: 'First-class coaches are comfortable between cities; prefer ride-hailing apps to street taxis.',
    },
  },
  {
    countryCode: 'MX',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Musluk suyunu içme; şişe su kullan.',
      en: 'Do not drink tap water; use bottled water.',
    },
  },
  {
    countryCode: 'CA',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Haziran–eylül çoğu bölge için en rahat dönem; kış çok soğuktur.',
      en: 'June–September suits most regions; winters are very cold.',
    },
  },
  {
    countryCode: 'CA',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda %15–20 bahşiş beklenir; vergiler kasada eklenir.',
      en: 'Restaurants expect 15–20% tips; taxes are added at the till.',
    },
  },
  {
    countryCode: 'CA',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Mesafeler çok uzundur; şehirler arası uçmak ya da araç kiralamak gerekir.',
      en: 'Distances are huge; fly between cities or rent a car.',
    },
  },
  {
    countryCode: 'AU',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mevsimler terstir: aralık–şubat yazdır; tropik kuzey için mayıs–ekim kuru dönemdir.',
      en: 'Seasons are reversed: December–February is summer; May–October is the dry season in the tropical north.',
    },
  },
  {
    countryCode: 'AU',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş beklenmez; fiyatlara vergi dahildir.',
      en: 'Tipping is not expected; prices include tax.',
    },
  },
  {
    countryCode: 'AU',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Şehirler arası mesafeler çok uzundur; iç hat uçuşları yaygındır.',
      en: 'Cities are far apart; domestic flights are common.',
    },
  },
  {
    countryCode: 'AU',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Güneş çok güçlüdür; denizde bayrakların arasında yüz.',
      en: 'The sun is very strong; swim between the flags at the beach.',
    },
  },
  {
    countryCode: 'KR',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan kiraz çiçekleri, ekim sonbahar renkleri için en güzel dönem.',
      en: 'April for cherry blossoms and October for autumn colours are the best times.',
    },
  },
  {
    countryCode: 'KR',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş beklenmez.',
      en: 'Tipping is not expected.',
    },
  },
  {
    countryCode: 'KR',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Seul metrosu çok kapsamlıdır; T-money kartı metro, otobüs ve taksilerde geçer.',
      en: 'Seoul’s metro is extensive; a T-money card works on the metro, buses and taxis.',
    },
  },
  {
    countryCode: 'KR',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Bir şeyi verirken ya da alırken iki elini kullanmak nezakettir.',
      en: 'Use both hands to give or receive something.',
    },
  },
  {
    countryCode: 'CN',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Nisan–mayıs ve eylül–ekim en rahat dönem; ekim başındaki bayram haftası çok kalabalıktır.',
      en: 'April–May and September–October are best; the national holiday week in early October is very crowded.',
    },
  },
  {
    countryCode: 'CN',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Hızlı tren ağı çok geniştir; bilet alırken pasaport gerekir.',
      en: 'The high-speed rail network is huge; you need your passport to buy tickets.',
    },
  },
  {
    countryCode: 'CN',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş beklenmez; yemekler masada ortaklaşa paylaşılır.',
      en: 'Tipping is not expected; dishes are shared at the table.',
    },
  },
  {
    countryCode: 'ID',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–eylül kuru mevsimdir; Bali için de en rahat dönem.',
      en: 'May–September is the dry season, also the best time for Bali.',
    },
  },
  {
    countryCode: 'ID',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Bali’de trafik yoğundur; şoförlü araç ya da uygulamalı taksi kullan.',
      en: 'Bali’s traffic is heavy; hire a driver or use ride-hailing apps.',
    },
  },
  {
    countryCode: 'ID',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Bir şeyi sağ elinle ver ve al; sol el kaba sayılır.',
      en: 'Give and take things with your right hand; the left is considered rude.',
    },
  },
  {
    countryCode: 'MV',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Kasım–nisan kuru ve güneşlidir; mayıs–ekim muson dönemidir.',
      en: 'November–April is dry and sunny; May–October is the monsoon.',
    },
  },
  {
    countryCode: 'MV',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Resortlarda servis ücreti ve vergi fiyata eklenir; ABD doları yaygın kabul edilir.',
      en: 'Resorts add service and tax to prices; US dollars are widely accepted.',
    },
  },
  {
    countryCode: 'MV',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Resortlara deniz uçağı ya da sürat teknesiyle gidilir; deniz uçakları yalnızca gündüz uçar.',
      en: 'Resorts are reached by seaplane or speedboat; seaplanes fly only by day.',
    },
  },
  {
    countryCode: 'GE',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'Mayıs–haziran ve eylül–ekim (bağ bozumu) en güzel dönem.',
      en: 'May–June and September–October (the grape harvest) are best.',
    },
  },
  {
    countryCode: 'GE',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Para birimi lari; restoranlar çoğu zaman %10 servis ücreti ekler.',
      en: 'The currency is the lari; restaurants often add 10% service.',
    },
  },
  {
    countryCode: 'GE',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'Şehirler arası marşrutka (minibüs) yaygın ve ucuzdur; Tiflis’te metro vardır.',
      en: 'Marshrutka minibuses are cheap between towns; Tbilisi has a metro.',
    },
  },
  {
    countryCode: 'GE',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Supra denen sofralarda kadeh konuşmalarını tamada yönetir.',
      en: 'At a supra feast, the tamada leads the toasts.',
    },
  },
  {
    countryCode: 'SG',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Bahşiş beklenmez; restoranlar servis ücreti ve vergi ekler.',
      en: 'Tipping is not expected; restaurants add service and tax.',
    },
  },
  // Türkiye, for visitors from abroad (2026-12-09, product owner: the app is global).
  {
    countryCode: 'TR',
    topic: 'season',
    checked: '2026-12',
    text: {
      tr: 'İlkbahar (nisan–haziran) ve sonbahar (eylül–ekim) gezi için en rahat dönem; temmuz–ağustos kıyılar için.',
      en: 'Spring (April–June) and autumn (September–October) suit sightseeing; July–August is for the coast.',
    },
  },
  {
    countryCode: 'TR',
    topic: 'money',
    checked: '2026-12',
    text: {
      tr: 'Restoranlarda %5–10 bahşiş yaygındır; kart neredeyse her yerde geçer, çarşılarda pazarlık olağandır.',
      en: 'Tips of 5–10% are usual in restaurants; cards work almost everywhere, and haggling is normal in bazaars.',
    },
  },
  {
    countryCode: 'TR',
    topic: 'transport',
    checked: '2026-12',
    text: {
      tr: 'İstanbul’da İstanbulkart metro, tramvay, vapur ve otobüste geçer; şehirler arası otobüsler ve hızlı tren rahattır.',
      en: 'In Istanbul, an Istanbulkart works on the metro, trams, ferries and buses; intercity coaches and high-speed trains are comfortable.',
    },
  },
  {
    countryCode: 'TR',
    topic: 'customs',
    checked: '2026-12',
    text: {
      tr: 'Camiye girerken ayakkabı çıkarılır; kadınlar başını örter, omuz ve diz kapalı olmalıdır.',
      en: 'Take your shoes off in mosques; women cover their hair, and shoulders and knees should be covered.',
    },
  },
];
