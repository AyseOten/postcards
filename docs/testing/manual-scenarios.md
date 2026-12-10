# Elle deneme senaryoları: web ve iOS

Kalite turu (2026-12-10). ChatGPT'nin önerdiği üç dokümandan üçüncüsü: **test ve kabul kriterleri**. Her satır bir senaryo: ne yapılacak ve ne olmalı.

İş kurallarının kendisi `docs/scenarios.md` dosyasında. Bir kural değişince o dosya, ilgili ADR, otomatik testler ve bu liste aynı PR'da güncellenir.

**Sütunlar:**
- **W:** web, telefon genişliğinde ve masaüstünde.
- **i:** iPhone, Expo Go.
- **Durum:** deneyince ✅ (doğru), ❌ (hatalı; kısa not ve ekran görüntüsü) ya da — (o platformda yok).

Android sonraya kaldı.

**Nasıl denenir:**
- **Temiz başlangıç:** web'de gizli pencere; iPhone'da Expo Go'da uygulamayı silip yeniden açmak.
- **Yavaş internet:** web'de geliştirici araçlarında "Slow 3G". iPhone'da Ayarlar → Geliştirici → Network Link Conditioner, ya da Wi-Fi'yi kapatıp açmak.
- **Çevrimdışı:** uçak modu.

## 1. Her ekranda

| # | Senaryo | Beklenen | W | i |
|---|---|---|---|---|
| G1 | Bir kaydet düğmesine hızlıca iki kez bas (yavaş internette) | Düğmede gösterge çıkar, düğme pasifleşir, tek kayıt oluşur | | |
| G2 | Bir şeyi sil | Altta "Geri al" çıkar; basınca geri gelir | | |
| G3 | Boş bir ekran aç (hiç işaret ya da seyahat yokken) | Ne yapılacağını söyleyen metin ve düğme var | | |
| G4 | Eksik veya hatalı bilgiyle kaydetmeye çalış (boş ad, geçersiz uçuş no) | Kayıt olmaz; sorunun ne olduğu alanın yanında yazar | | |
| G5 | Koyu temaya geç, sonra tüm ekranları gez | Okunmayan yazı, kaybolan kenarlık yok | | |
| G6 | Dili İngilizce yap | Bütün metinler İngilizce; Türkçe kalan yok | | |
| G7 | Ekranı en dar ve en geniş hale getir (web) ya da telefonu yan çevir (i) | Taşma, kesilen düğme, üst üste binen öğe yok | | — |
| G8 | Uygulamayı kapatıp aç | Her şey yerinde | | |
| G9 | Bir ekran hata verirse | Uygulama kapanmaz; "Bir şey ters gitti · Yeniden dene" çıkar | — | |

## 2. Harita

| # | Senaryo | Beklenen | W | i |
|---|---|---|---|---|
| H1 | Hiç işaret yokken haritayı aç | "İlk ülkeni ekle" görünür | | |
| H2 | Bir ülkeye dokun, "Gittim"i seç | Ülke boyanır; "Fransa · Gittim · 1. ülke!"; sayaçlar artar | | |
| H3 | Aynı ülkede seçili duruma tekrar dokun | İşaret kalkar; "Geri al" çalışır | | |
| H4 | İşareti kaldırıp "Geri al"; sonra kaldırıp sonradan yeniden ekle | Geri al yılı da getirir. Sonradan yeniden ekleyince yıl, o ülkenin tarihli bir seyahati varsa ondan gelir; yoksa boş kalır. Gizlice saklanan yıl yok. (Karar 2026-12-10.) | | |
| H5 | İki parmakla bir ülkenin üstünde yakınlaştır, sonra sürükle | Harita parmakların arasında kalır, kaymaz, donmaz | — | |
| H6 | Listede "Yaşadım" filtresi | Haritada yalnızca o ülkeler renkli; lejant da süzülür | | |
| H7 | "Sadece gördüklerim" | İstiyorum gizlenir; Gittim ve Yaşadım tek renk | | |
| H8 | Listede ara ("mald", "arjantin") ve sonuca dokun; sonra arama kutusunu temizle | Harita o ülkeye gider, ülke lacivert çizgiyle vurgulanır, komşuların adları okunur; kutu temizlenince harita eski haline döner | | |
| H9 | Gittiğin bir ülkede ilk ziyaret yılını seç | Kaydedilir; "Bu yıl" kartı güncellenir | | |
| H10 | Kıtayı aç | Ülkeleri açılır, harita o kıtaya gider, sayfa kaymaz | | |
| H11 | "Bu yıl"daki bayrağa dokun | Ülke sayfası açılır | | — (Keşfet gelince) |
| H12 | Küre görünümü (web) | Ülkeye dokununca menü açılır; arama düz haritaya geçer | | — |

## 3. Seyahatler listesi

| # | Senaryo | Beklenen | W | i |
|---|---|---|---|---|
| S1 | "+ Yeni seyahat": ad, ilk durak, tarih aralığı, Oluştur | Seyahat oluşur ve açılır | | |
| S2 | Bitişi başlangıçtan önce seçmeye çalış | Olmaz (web: uyarı, telefon: takvim başlangıcı kaydırır) | | |
| S3 | İki seyahatin tarihleri çakışsın | Formda "Bu tarihler 'Roma Kaçamağı' ile çakışıyor" notu çıkar; kayıt yine tek dokunuşla olur. Seyahat sayfasında küçük bir uyarı kalır. (Karar 2026-12-10; yapılacak.) | | |
| S4 | Filtreler (Yaklaşan / Tarihsiz / Geçmiş) | Sayılar ve liste doğru | | |
| S5 | "Haritandaki ülkeler" çipi → "Tarih ekle" / "Anı ekle" | Seyahat oluşur, ilgili form açık gelir | | |
| S6 | Geçmiş seyahatler | "N seyahat · N ülke · N gün"; her yılın özeti; bayrak seyahati açar | | |
| S7 | Geçmiş seyahat kartında harcama | Ana para biriminde görünür, paylaşıma girmez | | |

## 4. Seyahat sayfası

| # | Senaryo | Beklenen | W | i |
|---|---|---|---|---|
| T1 | Uçuşlu, çok duraklı seyahati aç | Rota haritası, durak sekmeleri, seçili durağın kartı ve fotoğrafı, lisans bağlantısı | | |
| T2 | Sekmeler arasında geç | Kart, rozet ("✈ IST → LIS" ya da tren) ve anılar değişir | | |
| T3 | Durağı olmayan seyahat | "Henüz durak eklenmedi" ve "İlk durağını seç"; "+ Durak ekle" formu açar | | |
| T4 | Durak ekle, düzenle, yukarı/aşağı taşı, kaldır ve geri al | Hepsi çalışır; menüde bütün seçenekler görünür | | |
| T5 | Uçuş ekle: terminal ve kapıyla | Satırda "Terminal 1 · Kapı B12"; aynı havalimanı seçilemez | | |
| T6 | Tarihleri rotanın dışında bırak, sonra "Tarihleri güncelle" | İnce uyarı satırı; basınca "Seyahatin tarihleri … oldu." ve "Geri al" | | |
| T7 | Başlamış seyahatte "Bu ülkeleri haritada işaretle" | "N ülke haritaya eklendi"; geri al yalnızca bunları kaldırır | | |
| T8 | Durakta "+ Anı ekle" | Anı o durağın ülkesine ve seyahate bağlanır | | |
| T9 | Yaklaşan seyahatte anılar | "Seyahat başlayınca…" yazar; anı eklenemez | | |
| T10 | Seyahati sil (anısı varken) | Onay ister; ikisi de silinir; "Geri al" ikisini de getirir | | |
| T11 | Takvime ekle | Web: .ics iner. iPhone: takvim ekranı dolu açılır, sonra uçuşlar | | |
| T12 | Hazırlık listesi: önerilen liste, işaretle, sil ve geri al, önceki seyahatten kopyala | Çalışır | | |
| T13 | Rezervasyon: onay kodunu kopyala, adresi haritada aç; iptal süresi geçmişken | Kırmızımsı "İptal süresi geçti · 2 gün önce" yazar; seyahatten sonra rezervasyon "Tamamlandı" olur. (Karar 2026-12-10.) | | |
| T14 | Harcama ekle; kur servisi çalışmazken (çevrimdışı) | Son kayıtlı kurla çevrilir; çevrilemeyen ayrı yazar | | |
| T15 | Hava ve saat: seyahat 9 günden uzaktayken | "Daha sonra" yazar; hiçbir şey sormaz | | |
| T16 | Hava ve saat: çevrimdışı | "Alınamadı" ya da son kayıtlı tahmin | | |
| T17 | Belge ekle: kamera, fotoğraflar, dosyalar; 10 MB'tan büyük; PDF olmayan | Uygun olan eklenir; olmayanın adı ve sebebi yazar | | |
| T18 | Belgeyi aç, indir ya da sil (web: satırdaki ⋯), paylaş (telefon: ⋯ → "Paylaş ya da kaydet"), geri al | Önizleme açılır; dosya iner ya da paylaşım ekranı açılır; geri al çalışır | | |
| T18b | Belgeler kartını oku | Belgelerin yalnızca bu cihazda olduğu, başka cihazda görünmediği ve cihaz kaybolursa gideceği açıkça yazar | | |
| T19 | Cihazın alanı doluyken belge ekle | "Kaydedilemedi" yazar; düğme takılı kalmaz | | |
| T20 | Yerler & alınacaklar: aç, bir maddeyi işaretle, "+ Ekle" ile ekle | Ülkelerin listeleri ikonlu satırlarda; işaret ve yeni madde ülke sayfasında da görünür; ekleme seçili durağın ülkesine | | |
| T21 | "Harita" düğmesi (telefon) | Harita tam ekran; "Liste" ile geri döner | — | |

## 5. Keşfet, ülke sayfası, listeler (yalnızca web; telefonda Keşfet sonra)

| # | Senaryo | Beklenen | W |
|---|---|---|---|
| K1 | Ülke ara ve aç | Ülke sayfası, fotoğraf ve lisans, para birimi, vize satırı | |
| K2 | Gezilecekler, Yenecekler, Alınacaklar listesine ekle, işaretle, sil | Çalışır; seyahatin "Yerler & alınacaklar"ında görünür | |
| K3 | Rota fikri oluştur ve seyahate çevir | Seyahat oluşur; fikir ülke sayfasında kalır | |
| K4 | Listeyi linkle paylaş, linki gizli pencerede aç | Liste görünür; tikler ve tarihler yok; "Listeme ekle" çalışır | |
| K5 | Ülke sayfasında anılar | "Seyahatlerinden"; seyahate bağlantı | |
| K6 | Vize satırı (Pasaportum gelince yeniden denenecek) | Türk pasaportu için not ve "Dışişleri'nden bak" | |

## 6. Arkadaşlar ve paylaşım (yalnızca web)

| # | Senaryo | Beklenen | W |
|---|---|---|---|
| A1 | Karşılaştırma linki oluştur | Uyarı metni okunur; link kopyalanır | |
| A2 | Linki gizli pencerede aç, kendi ülkelerini işaretle | Ortak ülkeler, uyum yüzdesi, kıta karşılaştırması | |
| A3 | Linki arama motoru görür mü? | Sayfa `noindex` | |
| A4 | Yaklaşan bir seyahatin tarihi | Hiçbir linkte ve kartta görünmez | |
| A5 | "Kartını paylaş" | Kart çıkar; tarih ve harcama yok | |

## 7. Pasaport (yalnızca web; telefonda sonra)

| # | Senaryo | Beklenen | W |
|---|---|---|---|
| P1 | Gittiğin ülkelerin pulları | Pul, yıl ve "Yaşadım" farkı doğru | |
| P2 | Pul detayı | Ülke bilgisi; seyahat ve anı sayısı (henüz yoksa not edilecek) | |

## 8. Ayarlar ve hesap

| # | Senaryo | Beklenen | W | i |
|---|---|---|---|---|
| Y1 | Dil, tema (Açık / Koyu / Cihaza göre), ana para birimi | Değişir ve kalır; "Cihaza göre" cihazın açık/koyu ayarını izler | | — (Ayarlar sonra) |
| Y2 | Google ile giriş; ilk girişte veriler hesaba | "N ülke, N seyahat ve N anı hesabına eklendi" | | — |
| Y3 | İkinci cihazda (ya da tarayıcıda) aynı hesapla giriş | Ülkeler, seyahatler ve anılar gelir; belgeler gelmez (açıklaması var mı?) | | — |
| Y4 | İki cihazda aynı seyahati değiştir, biri çevrimdışıyken (önce o değiştirsin) | Çevrimdışı olan bağlanınca: "“…” seyahati başka bir cihazda daha yeni değiştirildi…" bildirimi. "Bu cihazdakini kullan" bu cihazdakini geri getirip iki cihaza da yollar; "Tamam" yenisini bırakır (#208). | | — |
| Y5 | Bir cihazda sil, diğerinde aç | Silinmiş görünür; "Geri al" sonrası iki cihazda da geri gelir | | — |
| Y6 | Eşitleme sırasında interneti kes | Hiçbir şey kaybolmaz; bağlantı gelince gider | | — |
| Y7 | Verilerimi indir | Dosya iner, içinde verilerin var | | — |
| Y8 | Hesabı sil (çevrimiçi) ve çevrimdışıyken dene | Çevrimiçi: silinir. Çevrimdışı: açık bir hata ve "yeniden dene" | | — |
| Y9 | Çıkış yap | Cihazdaki veriler yerinde kalır | | — |

## 9. Ekranlara sorulacak sorular

Her ekranda bakılacak:
- Aranan şey kolay bulunuyor mu?
- Bir seyahat eklemek kaç adım sürüyor? (Bugün: Yeni seyahat → ad / ülke / tarih → Oluştur, yani 4 dokunuş ve yazı.)
- Telefonda rahat mı?
- Boş ekranda ne yapılacağı belli mi?
- Hatalı veri girilince ne oluyor?
- Silinen geri alınabiliyor mu?
- Kaydedildiği anlaşılıyor mu?
