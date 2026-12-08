import type { CuratedList, CuratedTip } from './types';

/**
 * Hand-written suggestions and tips (Phase 2 spec §5.7, §5.7a). DRAFT, 2026-12-07: written by
 * Claude for the product owner to check and rewrite. Only well-known, stable facts; no exact
 * prices; rules link to an official source.
 */

export const CURATED_LISTS: readonly CuratedList[] = [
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
];
