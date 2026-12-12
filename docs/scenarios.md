# Senaryolar: "şu durumda ne olur?"

Ürün sahibinin isteğiyle (2026-12-10) her sayfanın davranışları tek yerde. Her satır bir durum ve
uygulamanın o durumda yaptığı şey. Test ederken kontrol listesi olarak kullanılabilir; bir kural
değişince bu dosya da aynı PR'da güncellenir.

- **Web / Mobil:** iki platformda aynı kural geçerliyse yazılmaz; yalnızca birinde olan yer
  belirtilir. Mobilde henüz yapılmamış ekranlar "(mobil: N. adım)" ile işaretli (Phase 6 spec §8).
- Kararların gerekçeleri ilgili ADR'lerde; burada yalnızca davranış var.

## Temel kurallar (her yerde)

| Durum | Ne olur |
|---|---|
| Uygulama hesapsız kullanılıyor | Her şey bu cihazda saklanır; internet gerekmez (ADR 0026). |
| Hesaba giriş yapılıyor | Bu cihazdaki veriler hesaba bir kez yüklenir; sonra her değişiklik birkaç saniye içinde eşitlenir (ADR 0034). |
| İki cihazda aynı kayıt değişti | En son değiştirilen kayıt kazanır (bütün kayıt). |
| Çevrimdışıyken değişiklik yapıldı | Kaydedilir; internet gelince gönderilir. Ayarlar'da "Çevrimdışı · sonra gönderilecek" yazar. |
| Bir şey silindi | 5 saniye "Geri al" çıkar. Geri alınırsa her şey eski haline döner. |
| Silme, başka şeyleri de götürüyorsa | Önce sorulur (ör. seyahat + anıları). |
| Yaklaşan seyahat tarihleri | Hiçbir paylaşım linkine, karta ya da herkese açık sayfaya girmez. |
| Belgeler (PDF, fotoğraf) | Yalnızca bu cihazda kalır; hesaba yüklenmez. |
| Harcamalar | Yalnızca seyahat kaydının içinde; hiçbir paylaşıma girmez. |

## Harita

Web ile telefonun birebir listesi: `docs/parity/mobile-web.md`.

| Durum | Ne olur |
|---|---|
| Bir ülkeye dokunuldu | Ülke seçilir (çerçevelenir); henüz işaretlenmez ("önce sor"). |
| Seçili ülkede Gittim / Yaşadım / İstiyorum seçildi | Ülke boyanır; "Fransa · Gittim — Geri al" çıkar. **Seyahat oluşmaz** (ADR 0032, 2026-12-10). |
| Seçili durum tekrar seçildi | İşaret kalkar; "Fransa kaldırıldı — Geri al". |
| İşareti kaldırılan ülkenin seyahati var | Seyahat ve anıları **silinmez**; yalnızca harita boyası gider. |
| Toprak ya da tartışmalı bölge (ör. Grönland) | "… toprağı · işaretlenemez" yazar; durum düğmeleri çıkmaz. |
| Küçük ülke (ör. Maldivler) | Nokta olarak çizilir; dokunma alanı büyüktür. |
| İki parmakla yakınlaştırma | Parmakların arasındaki yer büyür; 1×–24× sınırı. Bir parmak önce kalkarsa yakınlık korunur ve diğer parmakla kaydırma sürer. |
| Sürüklerken ya da yakınlaştırırken | Hiçbir ülke seçilmez (bitişten sonra 0,3 sn de). |
| Harita üzerinde yukarı/aşağı kaydırma (mobil) | Harita oynar; sayfa haritanın dışından kaydırılır. |
| + / − / ⌂ | Yakınlaştırır / uzaklaştırır / Türkiye merkezli başlangıca döner. |
| "Sadece gördüklerim" açık | İstiyorum renkleri gizlenir; Gittim ve Yaşadım tek renk; lejantta "Gördüklerim" yazar. |
| Listede durum filtresi (Gittim / Yaşadım / İstiyorum) | Haritada da yalnızca o durumdaki ülkeler renkli kalır; lejant da süzülür. "Tümü" hepsini geri getirir. Web ve mobil aynı. |
| Aramaya 3 harf yazıldı (web) | Harita en iyi eşleşen ülkeye gider; ülke lacivert çizgiyle vurgulanır, adlar üstte kalır. Küre açıksa o ziyaret için düz haritaya geçer; kayıtlı görünüm değişmez. |
| Arama kutusu temizlendi (web) | Harita başlangıç görünümüne döner, vurgu kalkar; aramadan önce küre açıksa küreye döner. |
| Arama (mobil) | Liste süzülür; satıra dokununca harita o ülkeye yakınlaşır ve sayfa yukarı kayar. |
| Kıta satırı açıldı | Ülkeleri listelenir ve harita o kıtaya gider; sayfa kaymaz. |
| Listede bir durum düğmesine dokunuldu | Haritadaki gibi işaretler; ikinci dokunuş kaldırır. |
| "Henüz işaretlenmeyenler" çipi | Harita o kıtaya gider. |
| Bu yıl | O yıl ilk kez gidilen ülkeler; yılı girilmemiş olanlar işaretlendiği yıla göre sayılır. "Yıl seç" ile yıl verilebilir. |
| Özet satırı (mobil) | Ülke sayısı, dünya yüzdesi, kıta sayısı; ekran okuyucu "Ülke 15" diye okur. |

## Seyahatler (liste)

| Durum | Ne olur |
|---|---|
| Hiç seyahat ve öneri yok | "Henüz seyahat yok" ve kısa açıklama. |
| Haritada Gittim/Yaşadım olan ama hiçbir seyahatte geçmeyen ülkeler | "Haritandaki ülkeler · N" altında küçük çipler (kayıt değil, haritadan hesaplanır). İstiyorum ülkeleri çıkmaz. |
| Öneri çipine dokunuldu | Küçük pencere: **Tarih ekle** veya **Anı ekle** (Vazgeç de var). |
| "Tarih ekle" | O ülke için tarihsiz bir seyahat oluşur ve seyahat sayfası tarih formu açık gelir. Çip listeden kalkar. |
| "Anı ekle" | Seyahat oluşur ve seyahat sayfası anı formu açık gelir. |
| Uygulama ilk kez bu sürümle açıldı | Eski otomatik seyahatlerden içine hiç dokunulmamış olanlar bir kez silinir ve öneri çipine döner (cihaz başına bir kez). |
| "+ Yeni seyahat" | Ad (ve web'de tarih, ilk ülke) sorulur; oluşturulunca seyahat açılır (mobilde liste). |
| Yaklaşan seyahat | Geri sayım ("Yarın başlıyor", "7 gün kaldı"), tarih, rota şeridi (havalimanları/yerler · durak · uçuş). |
| Devam eden seyahat | "Şu an seyahattesin". |
| Tarihsiz seyahat | "Tarihsiz" bölümünde. |
| Geçmiş seyahat | Yıllara göre; "Tamamlandı", tarih, anı sayısı (web'de harcama da). |
| Filtre çipleri (mobil) | Tümü / Yaklaşan / Tarihsiz / Geçmiş, sayılarıyla; yalnızca o bölüm görünür. |

## Seyahat sayfası

| Durum | Ne olur |
|---|---|
| Seyahatin tarihleri durak/uçuş tarihlerini kapsamıyor | "Tarihler rotayla uyuşmuyor" ince satırı ve "Tarihleri güncelle"; basınca "Seyahatin tarihleri … oldu." ve "Geri al". |
| Durak eklendi, haritada işaretli değil | "Bu ülkeleri haritada Gittim olarak işaretle?" sorulur. |
| Tarihli seyahat kaydedildi | O ülkenin ilk ziyaret yılı, en erken başlamış seyahate göre güncellenir. |
| Hava ve saat | Yaklaşan seyahatte varış yerinin hava tahmini ve yerel saat (MET Norway). |
| Hazırlık | Önerilen liste, ilerleme, son gün ve not; önceki seyahatten kopyalama. Vize için "geçerli" denmez. |
| Rezervasyonlar | Onay kodu kopyalanır; ücretsiz iptal geri sayımı; adres Google Haritalar'da açılır. |
| Belgeler | Yalnızca bu cihazda; seyahat silinip geri alınırsa belgeler de gelir. |
| Harcamalar | Ana para birimine çevrilir; kur günü yazar. |
| **Anı ekle** | Yalnızca başlamış ya da tarihsiz seyahatte (yaklaşanda yok). Ülke ve (varsa) ay dolu gelir. **Anı bu seyahate kayıtlı bağlanır.** |
| Anının tarihi ya da seyahatin tarihleri değişti | Anı yine bu seyahatte kalır (kayıtlı bağ). |
| Eski anı (bağı yok) | Tarihine göre eşleşir: ülkesi ve tarihi uyan seyahat; yoksa o ülkenin tarihsiz seyahati. |
| Seyahat silindi, anısı yok | Hemen silinir; "Geri al". |
| Seyahat silindi, anısı var | "Seyahat ve anıları silinsin mi? … 3 anı silinecek." Onaylanırsa ikisi de silinir; "Geri al" ikisini de geri getirir. |
| Takvime ekle | Web: seyahat ve tarihli uçuşlar .ics dosyası olarak iner. Telefon: aynı olaylar telefonun kendi "Yeni etkinlik" ekranında sırayla açılır; biri kapatılırsa kalanlar açılmaz. |
| Yerleşim (mobil, 2026-12-10 tasarımı) | Üstte rota haritası kapak olarak; üstünde geri ve ⋯. Altında başlık, durak sekmeleri ve seçili durağın kartı (ülke fotoğrafı, nasıl gelindi, tarih, o duraktaki anılar). Sonra açılıp kapanan kartlar: Rota, Hazırlık, Rezervasyonlar, Harcamalar, Hava ve saat, Belgeler. "Harita" haritayı tam ekran açar. Web (2026-12-10 web tasarımı): iki sütun; solda yerinde duran rota haritası (açıklamasıyla), Hazırlık, Harcamalar, Hava ve saat; sağda durak sekmeleri, "+ Durak ekle", "+ Uçuş ekle", durak kartı, Yerler & alınacaklar, Rota, Rezervasyonlar, Belgeler. |
| Yerler & alınacaklar | Seyahatin ülkelerindeki Gezilecekler, Yenecekler ve Alınacaklar listeleri (ülke sayfasındakilerle aynı listeler). Her tür açılınca maddeler bayrağıyla görünür ve burada işaretlenir. Ekleme ve düzenleme tek yerde, ülke sayfasında (web ve telefon); "… listelerine ekle ve düzenle" oraya götürür. Ülke sayfasında her türün altında Postcards önerileri ("Önerilenler") var; eklenen öneri listeden çıkar. |
| Durağı olmayan seyahat (mobil) | Kapakta "Henüz durak eklenmedi" ve "+ Durak ekle"; altında "İlk durağını seç". İkisi de Rota kartındaki durak formunu açar. |
| Durak kartındaki anılar (mobil) | O durağın ülkesinde bu seyahatte yazılan anılar. "+ Anı ekle" anıyı o durağın ülkesine ve bu seyahate bağlar. Aynı ülke iki durakta varsa ikisinde de görünür. |
| Durak fotoğrafı | Şimdilik o ülkenin ücretsiz fotoğrafı (ülke sayfasındaki), lisansın istediği "Foto: yazar · lisans" bağlantısıyla. Kullanıcının fotoğrafları R2 ile, yer fotoğrafları şehirlerle gelir. |

## Ülke sayfası (Keşfet → ülke)

| Durum | Ne olur |
|---|---|
| Durum düğmeleri | Haritadakiyle aynı işaretleme. |
| Puanlar | Yalnızca Gittim/Yaşadım ülkede verilebilir; işaret kalkınca gizlenir ama silinmez. |
| Kısaca | Para birimi ve günlük kur (ana para birimine göre), vize (Türk pasaportu için yalnızca Türkiye'deki ziyaretçilere). |
| Bilmen gerekenler | En iyi dönem, kurallar, bahşiş, ulaşım (mobilde açılır kapanır). |
| Anıların | Ülkedeki **bütün** anılar, "Seyahatlerinden"; her anının yanında seyahatinin adı, dokununca seyahat açılır. Düzenleme ve silme burada da yapılabilir. |
| Anı ekle | Yok; anılar seyahatte yazılır. **İstisna:** gidilmiş ama hiç seyahati olmayan ülkede "Anı ekle" görünür, o ülkenin tarihsiz seyahatini oluşturup anı formunu açar. |
| Anısı olan ama işaretli olmayan ülke | Anılar yine görünür. |
| Kaç kez gidildi | (Henüz yok; pul detayına ve ülke sayfasına "N seyahat · M anı" eklenecek. Seyahati yoksa "Henüz seyahat yok".) |
| Listeler | Alınacaklar, Yenecekler, Gezilecekler, Rota fikirleri; Instagram açıklamasından madde ayıklama. |
| Rota fikri | Tek adımda seyahate dönüşür; fikir ülke sayfasında kalır. |
| Herkesin puanları | Her başlığın altında "Herkes 4,8 · 1.240 kişi". O başlıkta en az 20 kişi yoksa satır görünmez; hiçbir başlıkta yoksa bir kez "henüz yeterli puan yok". İnternet yoksa hiçbir şey görünmez. İstiyorum ya da işaretsiz ülkede de görünür (telefonda yalnızca ortalaması olan başlıklar). Hesabı olan, 7 günden eski, ülkeyi Gittim/Yaşadım işaretlemiş kişiler sayılır; uçlardaki %10 atılır; her şeye aynı puanı verenler ve 10 dakikada 15 ülke puanlayanlar sayılmaz. Kimin ne verdiği görünmez (ADR 0037). Telefonda giriş gelene kadar telefondan verilen puanlar sayılmaz. |

## Pasaport

| Durum | Ne olur |
|---|---|
| Kapak | Unvan, ülke sayısı, dünya yüzdesi, kıta sayısı. |
| Pullarım | Gidilen her ülkenin pulu (ülke silüeti, yerel ad, yıl damgası). |
| Kilitli | İstiyorum ülkelerinin pulları soluk; "Gittim deyince açılır". |
| Koleksiyonlar | İlk 10 ülke, bütün kıtalar vb.; ilerleme çubuğuyla. |
| Favorilerin | Her başlıkta en yüksek puanlı ülke. |
| Paylaşım kartı | Cihazda oluşur; yaklaşan seyahat tarihi girmez. |
| Mobil | (mobil: 4. adım, Stitch tasarımı ve pul detayı geldi.) |

## Arkadaşlar

| Durum | Ne olur |
|---|---|
| Link oluştur | Takma ad (isteğe bağlı) ve ülkeler linkin içine yazılır; link hiçbir yerde saklanmaz, geri alınamaz. Notlar, yıllar ve tarihler girmez. |
| Arkadaş linki açtı | Kendi ülkelerini işaretler; ortak harita, uyum yüzdesi, kıta karşılaştırması, ortak hayaller. |
| Paylaşılan liste linki | "Listeme ekle" ile alınır. |
| Mobil | (mobil: 8. adım, iki Stitch tasarımı geldi.) |

## Ayarlar ve hesap

| Durum | Ne olur |
|---|---|
| Dil, Ana para birimi, Tema | Bu cihaza özel; eşitlenmez. Tema "Otomatik" telefonun/tarayıcının modunu izler. |
| Giriş yap | Google veya Apple; "Şimdilik hesapsız devam et" her zaman var. |
| Eşitleme durumu | Yedeklendi · Eşitleniyor… · Çevrimdışı · Eşitlenemedi (Yeniden dene); "Son eşitleme: 14:32". |
| Verilerimi indir | Her şey tek dosyada (hesapsız da). |
| Çıkış yap | Veriler bu cihazda kalır. |
| Hesabımı sil | İki adımlı onay penceresi; geri alınamaz. |
| Mobil | (mobil: 6. adım, Stitch tasarımı ve giriş paneli geldi; Ayarlar üst sağdaki tek düğmeden açılır, dil/tema üst çubukta yok.) |

## Henüz yapılmamış (senaryosu bilinen)

- Travel Replay penceresi, fotoğraf seçimi, müzik (Stitch tasarımı geldi).
- Anılara fotoğraf (Cloudflare R2, ADR 0013).
- Google Haritalar içe/dışa aktarma; şehirler (#52).
- Premium ve uygulama içi satın alma; paylaşılan içerik için "Bildir".
