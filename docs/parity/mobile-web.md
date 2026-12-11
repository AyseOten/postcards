# Web ile telefon: birebir kontrol listesi

Ürün sahibinin isteği (2026-12-10): telefondaki her ekranda web'deki her dokunuş, bağlantı ve durum olsun.
Bu liste web bileşenlerinden çıkarıldı. Yöntem: web'in kullandığı her metin anahtarı telefonda var mı diye bakıldı, sonra her biri elle doğrulandı.
Her yeni telefon ekranının PR'ı bu listeyi günceller.

Durumlar:
- ✅ telefonda var
- 🔜 bu turda ekleniyor (PR numarasıyla)
- ⏳ başka bir adıma bağlı (hangisi olduğu yazılı)

## Harita

| Web'de | Telefonda |
|---|---|
| Ülkeye dokun → durum seç (Gittim / Yaşadım / İstiyorum); aynı duruma tekrar dokununca kaldırılır; "Geri al" | ✅ |
| İşaretleyince "Japonya · Gittim · 24. ülke!" kutlaması | ✅ (bu PR) |
| Durum düğmelerinde tik / ev / yıldız ikonları | ✅ (bu PR) |
| Ülke detayında kıta ve Schengen etiketi | ✅ (bu PR, seçili ülke kartında) |
| Ülke detayında ilk ziyaret yılı | ✅ (bu PR, seçili ülke kartında) |
| İlk işaretten önce "İlk ülkeni ekle" | ✅ (bu PR) |
| "Bir ülkeye dokun" ipucu | ✅ (#197: yalnızca ilk açılışta) |
| Liste: arama, Tümü / Gittim / Yaşadım / İstiyorum filtreleri, kıtalar | ✅ |
| Liste filtresi haritayı da süzer | ✅ (#197, web'de #198) |
| Listede bayraklar ve durum ikonları | ✅ (#197) |
| "Sadece gördüklerim" | ✅ (ad değişikliği #198) |
| Yakınlaştır / uzaklaştır / başlangıca dön | ✅ |
| Üst özet: ülke, dünya yüzdesi, kıta | ✅ (#197'de birimleriyle) |
| "Bu yıl" kartı ve "Yıl seç" | ✅ |
| "Bu yıl"daki bayrağa dokununca ülke sayfası | ✅ (Keşfet PR'ı) |
| Ülke detayında pul | ⏳ Sonraki adım (pul bileşeni `src/passport/Stamp.tsx` hazır) |
| Ülke detayında "Anıların" ve "Ülke sayfasını aç" bağlantıları | ⏳ Keşfet ve ülke sayfası adımı |
| Büyük kutlamalar (10. ülke, kıta tamamlandı) | ⏳ Kutlama tasarımı bekleniyor |
| Küre görünümü | ⏳ Telefon küre tasarımı bekleniyor |
| "Kartını paylaş" | ⏳ Paylaşım kartı adımı |
| Giriş yapmamışken alttaki "Giriş yap" notu | ⏳ Ayarlar ve giriş adımı (telefonda giriş o zaman gelir) |

## Seyahatler listesi

| Web'de | Telefonda |
|---|---|
| Yaklaşan / Tarihsiz / Geçmiş bölümleri | ✅ |
| "Haritandaki ülkeler" öneri çipleri | ✅ |
| Yeni seyahat: ad, ilk durak, gidiş ve dönüş tarihleri; oluşturunca seyahat açılır | ✅ (Seyahatler PR'ı) |
| Geçmiş başlığında "N seyahat · N ülke · N gün" | ✅ (Seyahatler PR'ı) |
| Yıl özeti (seyahat, ülke, uçuş, km, gün, harcama) ve bayraktan seyahate geçiş | ✅ (Seyahatler PR'ı) |
| Geçmiş seyahat kartında harcama | ✅ (Seyahatler PR'ı) |
| Yıl özetini resim olarak paylaşma | ⏳ Paylaşım kartı adımı |

## Seyahat sayfası

| Web'de | Telefonda |
|---|---|
| Başlık, tarihler, silme ve "Geri al" | ✅ (tarih seçimi #197'de tek takvim) |
| Rota: durak ve uçuş ekleme, düzenleme, sıralama, silme | ✅ |
| Uçuşta havayolu, kapı ve terminal | ✅ (Seyahatler PR'ı) |
| Aynı havalimanı uyarısı | ✅ (Seyahatler PR'ı) |
| Durakta ulaşım "Yok" | ✅ (seçili ulaşıma tekrar dokununca kaldırılır) |
| Başlamış seyahatte "Bu ülkeleri haritada işaretle", "N ülke haritaya eklendi" ve "Geri al" | ✅ (Seyahatler PR'ı) |
| Hazırlık listesi, rezervasyonlar, harcamalar, hava ve saat | ✅ |
| Belgeler, kullanılan alan satırı ve "kaydedilemedi" mesajı | ✅ (Seyahatler PR'ı) |
| Anılar: ekleme, düzenleme, silme | ✅ |
| Birden çok ülkeli seyahatte anının ülkesi | ✅ |
| Anılar boşken "yaklaşan" / "geçmiş" metinleri | ✅ (Seyahatler PR'ı) |
| Takvime ekle | ✅ (telefonun kendi "Yeni etkinlik" ekranıyla; web'deki .ics ile aynı olaylar) |
| Rota haritası | ✅ |
| Yeni yerleşim: rota haritası, durak sekmeleri, durak kartı ve fotoğrafı | ✅ İki tarafta (2026-12-10 tasarımları). Telefonda harita kapak ve "Harita / Liste"; web'de iki sütun, solda yerinde duran harita. |
| "Yerler & alınacaklar": seyahatin ülkelerinin Gezilecekler, Yenecekler, Alınacaklar listeleri | ✅ İki tarafta. Web'de her ülkenin listelerine bağlantı var; telefonda ülke sayfası Keşfet adımında gelince eklenecek. |

## Her ekranda

| Konu | Telefonda |
|---|---|
| Bir ekran çizilemezse "Bir şey ters gitti · Yeniden dene" (uygulama kapanmaz) | ✅ (bu PR) |
| Telefonun motorunda olmayan Intl özellikleri lint ile yakalanır | ✅ (bu PR) |
| Tarih ve saat seçicileri uygulamanın dilinde | ✅ (#197) |
| "⋯" menülerinde bütün seçenekler (Android'de uyarı penceresi en fazla 3 düğme gösteriyordu) | ✅ (iOS'ta sistemin alttan menüsü, Android'de bizim alttan menümüz) |

## Pasaport

| Web'de | Telefonda |
|---|---|
| Kapak: gezgin unvanı, ülke, dünya yüzdesi, kıta | ✅ (bu PR) |
| Sayılarla: en çok gezilen kıta, son eklenen, yaşadığın ülke, hayal listesi | ✅ (bu PR) |
| Pullar: kazanılanlar ve kilitliler, kıta filtresi, "Tüm damgaları göster" | ✅ (bu PR) |
| Koleksiyonlar: son tamamlanan ve en yakın iki tanesi, "Tüm koleksiyonlar", eksik kıtalar | ✅ (bu PR) |
| Favorilerin (puanlardan) | ✅ (bu PR) |
| Pul detayı: ‹ › ile diğer pullar, durum, ilk ziyaret yılı, seyahat ve anı sayısı, kilitli pul notu | ✅ (bu PR) |
| Pul detayında "Ülke sayfasına git" | ✅ (Keşfet PR'ı) |
| Pasaportu paylaşma kartı | ⏳ Paylaşma adımı (telefonda resim üretmek gerekiyor) |
| Pulun üstünde ülkenin kendi dilindeki adı ("ITALIA") | ➖ Telefonun motorunda (Hermes) bu dil verisi yok; büyük harfle Türkçe ad yazıyor |
| Kutup Dairesi notu (Antarktika) | ⏳ Keşfet ve ülke sayfası adımında eklenecek |

## Keşfet ve ülke sayfası

| Web'de | Telefonda |
|---|---|
| Bütün ülkeler A–Z, fotoğraf, kıta ve Schengen etiketi | ✅ (bu PR) |
| Arama ve kıta filtresi, "N ülke" | ✅ (bu PR) |
| "Listelerim": listesi ya da puanı olan ülkeler, en yeni üstte | ✅ (bu PR) |
| Karttan durum seçme; aynı duruma basınca kaldırma | ✅ (bu PR, menüden) |
| Ülke sayfası: fotoğraf ve kaynak, durum düğmeleri, ilk ziyaret yılı | ✅ (bu PR) |
| Kısaca: para birimi ve günlük kur, Türk pasaportu için vize ve resmî kaynak | ✅ (bu PR; para biriminin uzun adı yok, Hermes'te `Intl.DisplayNames` yok) |
| Kısaca: Schengen başvuru istatistikleri ve kademeli vize | ✅ (Türkçe kullananlara, web'deki gibi) |
| Bilmen gerekenler | ✅ (bu PR, açılır kart) |
| Listelerin: ikonlu satırlar, işaretleme, ekleme | ✅ (bu PR, seyahat kartıyla aynı bileşen) |
| Listelerde "Önerilenler" | ✅ (ülke sayfasında, açılan her türün altında) |
| Rota listeleri | ⏳ Sonraki adım |
| Seyahat kartında listeler: yalnızca işaretleme ve "… listelerine ekle ve düzenle ›" | ✅ (ekleme yalnızca ülke sayfasında, web'deki gibi) |
| Senin puanların: 1–5, aynı puana basınca silinir, "N başlık daha" | ✅ (bu PR) |
| Anıların · Seyahatlerinden, seyahatine bağlantı | ✅ (bu PR) |
| Haritadaki ülke kartında "Ülke sayfası ›" | ✅ (bu PR) |

## Ayarlar

| Web'de | Telefonda |
|---|---|
| Dil: Türkçe / English | ✅ (bu PR; telefonda seçim saklanıyor, seçilmezse cihazın dili) |
| Ana para birimi | ✅ (bu PR; TRY, EUR, USD, GBP ve "…" ile diğerleri) |
| Tema: Açık / Koyu / Cihaza göre | ✅ (bu PR; iOS menüleri ve durum çubuğu da uyuyor) |
| Verilerimi indir (hesapsız: bu cihazdakiler) | ✅ (bu PR; JSON dosyası paylaşma menüsüyle) |
| Google veya Apple ile giriş, eşitleme, hesabı silme | ⏳ Giriş adımı: Google iOS istemcisi ve Apple ile girişin açılması ürün sahibinin hesaplarında yapılacak (Phase 6 spec §9) |
| Gizlilik ve kullanım koşulları bağlantıları | ⏳ Giriş adımıyla birlikte |

## Arkadaşlar

| Web'de | Telefonda |
|---|---|
| "Senin haritan": arkadaşın göreceği sayılar | ✅ (bu PR) |
| Takma ad (20 karakter), gizlilik notu, "Link oluştur" | ✅ (bu PR) |
| Linki kopyala ve paylaş | ✅ (bu PR; paylaşma menüsü) |
| "Nasıl çalışır?" | ✅ (bu PR) |
| Ülkesi olmayanlara "Önce haritada … işaretle" | ✅ (bu PR) |
| Karşılaştırma linkini açınca karşılaştırma sayfası | ⏳ Linkler şimdilik web'de açılıyor; uygulama içinde açılması (deep link) sonraki adım |

## Yalnızca telefonda olanlar (web'e sonra, ürün sahibi yönlendirecek)

Ürün sahibinin kararı (2026-12-11): "webtekilere şimdilik dokunmayalım, farkları not edelim". Bu
farklar bilerek açık; web'e taşınacağı zaman ürün sahibi söyler.

| Telefonda | Web'de bugün | PR |
|---|---|---|
| Haritada "Henüz işaretlenmeyenler" kutusu yok | Liste altında duruyor | #229 |
| Harita kartı her seçimden sonra kapanıyor; yıl beklenmiyor | Detay açık kalıyor | #238 |
| Haritada "Geri al" çubuğu ve "N. ülke!" kutlaması yok | İkisi de var | #238 |
| Seyahatler: "Tarihsiz" en altta, dokununca açılan bölüm | Listede yerinde | #232 |
| Harcama satırlarında ikonlar kategori renginde | — | #233 |
| Ekleme formları alttan açılan pencere: ikonlu kategori kutucukları (yuvarlak chip yok), Vazgeç + ✓ Kaydet (harcama, hazırlık, durak, uçuş, rezervasyon, ülke listeleri) | Sayfa içi form, chip'ler | #235 |
| Harcama penceresinde para birimi seçici yalnızca seyahatin para birimleri + ana para birimi + EUR + USD | Tüm kurlar | #235 |
| Havayolu: uçuş numarasından tanınır (TK → Turkish Airlines), yazarken öneri; biniş kartında "… sitesine git" | Serbest metin, bağlantı yok | #237 |
| Tam ekran rota haritası ekranın şekline göre çerçevelenir (`tripRouteMap(trip, ratio)`) | 16:9 (web'de sorun yok) | #236 |
| Geçmiş seyahatte Hazırlık kutusu, listede madde varsa duruyor ("neler götürmüşüm") | Yalnızca yaklaşan/devam eden seyahatte | bu PR |
| Seyahat sayfasında "Durak ekle" / "Rezervasyon ekle" pencereyi aynı sayfada açıyor | — | #243 |
