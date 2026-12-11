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
| "Bu yıl"daki bayrağa dokununca ülke sayfası | ⏳ Keşfet ve ülke sayfası adımı |
| Ülke detayında pul | ⏳ Keşfet ve ülke sayfası adımı (pul bileşeni `src/passport/Stamp.tsx` hazır) |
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
| Pul detayında "Ülke sayfasına git" | ⏳ Keşfet ve ülke sayfası adımı |
| Pasaportu paylaşma kartı | ⏳ Paylaşma adımı (telefonda resim üretmek gerekiyor) |
| Pulun üstünde ülkenin kendi dilindeki adı ("ITALIA") | ➖ Telefonun motorunda (Hermes) bu dil verisi yok; büyük harfle Türkçe ad yazıyor |
| Kutup Dairesi notu (Antarktika) | ⏳ Keşfet ve ülke sayfası adımında eklenecek |
