# Android kontrol listesi

Ürün sahibinin isteği (2026-12-11): telefon uygulaması şimdiye kadar yalnızca iPhone simülatöründe
görüldü. Bu liste, Android'de ilk denemede neye bakılacağını sıralar. Her maddenin yanına ✅ / ❌
ve kısa bir not yeterli; ❌ olanların ekran görüntüsü çok yardımcı olur.

## Hazırlık

1. Android telefona **Expo Go** kur (Play Store). Telefon ve bilgisayar aynı Wi-Fi'da olsun.
2. Bilgisayarda web'i aç: `pnpm dev` (kurlar ve hava durumu geliştirmede buradan gelir).
3. Telefon uygulamasını başlat: `cd apps/mobile && npx expo start --clear`, Expo Go ile QR'ı okut.
4. Telefonun bilgileri: marka/model, Android sürümü, ekranın alt kısmı **hareket (gesture)** mi
   yoksa **üç düğme** mi? (Ayarlar → Sistem → Hareketler / Gezinme). İkisi farklı davranabilir.

## 1. Genel görünüm

- [ ] Yazı tipi Plus Jakarta Sans olarak görünüyor (iPhone'daki gibi yuvarlak hatlı), sistem
      yazısı değil.
- [ ] İkonlar (sekme çubuğu, kartlar, pencereler) kutucuk ya da soru işareti değil, doğru çiziliyor.
- [ ] Üstte saat/pil çubuğu ile uygulamanın başlığı üst üste binmiyor.
- [ ] En altta sekme çubuğu, Android'in kendi gezinme çubuğunun (çizgi ya da üç düğme)
      üstünde kalıyor; altına girmiyor.
- [ ] Bayraklar emoji olarak görünüyor ("MV" gibi harfler değil).
- [ ] Koyu tema: Ayarlar → Tema → Koyu. Bütün sekmelerde yazılar okunuyor, beyaz kalan kutu yok.
- [ ] Türkçe karakterler (ğ, ı, İ, ş) her yerde doğru.

## 2. Ekleme pencereleri (alttan açılan pencere)

Her birinde aynı şeylere bak. Pencereler: **Harcama ekle**, **Hazırlık → Madde ekle** ve
madde düzenle, **Rota → Durak ekle**, **Uçuş ekle**, **Rezervasyon ekle**, **Anı ekle**,
**Yerler & alınacaklar → ekle**, **Keşfet → ülke → Listelerin → Ekle**, **Seyahatler →
Yeni seyahat**, **seyahat tarihleri**.

- [ ] Pencere aşağıdan kayarak açılıyor, arkası kararıyor.
- [ ] Vazgeç ve Kaydet düğmeleri Android'in alt gezinme çubuğunun **üstünde**, tam görünüyor.
- [ ] Bir yazı alanına dokununca klavye açılıyor ve **Vazgeç / Kaydet klavyenin üstünde** kalıyor
      (klavyenin altında kaybolmuyor).
- [ ] Klavye açıkken pencerenin içi kaydırılabiliyor; alttaki alanlara (ör. Açıklama, PNR)
      ulaşılabiliyor.
- [ ] Hiçbir şey yazmadan: dışarıya (karartılmış yere) dokununca kapanıyor.
- [ ] Hiçbir şey yazmadan: tepedeki çizgiyi tutup aşağı çekince kapanıyor.
- [ ] Bir şey yazdıktan sonra: dışarıya dokununca ve aşağı çekince **kapanmıyor**, yazı duruyor.
- [ ] Bir şey yazdıktan sonra: ✕ ve Vazgeç kapatıyor.
- [ ] Android'in **geri** hareketi/düğmesi pencereyi kapatıyor (uygulamadan çıkmıyor, sayfa
      değiştirmiyor).
- [ ] Kapanırken aşağı kayarak gidiyor (birden kaybolmuyor).
- [ ] Kategori kutucukları rahat dokunuluyor; yanlışlıkla yanındakine basılmıyor.
- [ ] Harcama: tutar klavyesi rakam klavyesi; virgülle (45,50) yazılabiliyor ve doğru kaydediliyor.
- [ ] Harcama: para birimi işareti (¥, ₺, €) tutarın solunda doğru.
- [ ] Koyu temada seçili para birimi ve seçili kategori belli oluyor.

## 3. Tarih ve saat seçiciler

- [ ] Gidiş/Dönüş: takvim pencerenin içinde açılıyor, iki güne dokununca aralık seçiliyor.
- [ ] Uçuş saati: Android'in kendi saat penceresi açılıyor, seçince kapanıyor ve saat yazılıyor.
- [ ] Anı: ay ve yıl seçilebiliyor.

## 4. Harita

- [ ] İki parmakla yakınlaştırma ve kaydırma akıcı; donma ya da zıplama yok.
- [ ] Ülkeye dokununca kart açılıyor; Gittim / Yaşadım / İstiyorum'a basınca kart ~1 sn'de kapanıyor.
- [ ] Altta "Geri al" çubuğu çıkmıyor.
- [ ] Listeden bir ülke seçince harita oraya gidiyor.
- [ ] Sayfayı aşağı kaydırırken harita kendi kendine kaymıyor.

## 5. Seyahatler ve seyahat sayfası

- [ ] "Tarihsiz" en altta, kapalı; dokununca açılıyor.
- [ ] Seyahat sayfasında üstteki fotoğraf düzgün, yazılar okunuyor.
- [ ] Harita (Harita | Liste): uçuşun iki ucu (ör. IST ve NRT) görünüyor.
- [ ] Uçuş sayfası (biniş kartı): "… sitesine git" havayolunun sitesini tarayıcıda açıyor.
- [ ] PNR / onay koduna dokununca kopyalanıyor, "Kopyalandı" görünüyor.
- [ ] Belgeler: dosya seçici açılıyor, bir PDF ya da fotoğraf eklenebiliyor, sonra açılıyor.
- [ ] "Takvime ekle" izni soruyor; izin verince seyahat takvime düşüyor.
- [ ] Paylaş düğmeleri Android'in paylaşım penceresini açıyor.

## 6. Keşfet ve ülke sayfası

- [ ] Kısaca'da para birimi kuruyla görünüyor (ör. "¥10 = ₺3,17").
- [ ] Listelerin kutuları açılıp kapanıyor; "Önerilenlerden ekle" çalışıyor.
- [ ] "Resmî kaynak ↗" tarayıcıda açılıyor.

## 7. Diğer

- [ ] Uygulamayı arka plana atıp geri açınca veriler duruyor.
- [ ] Uygulamayı tamamen kapatıp açınca veriler duruyor.
- [ ] Telefonun yazı boyutu büyütülünce (Ayarlar → Ekran → Yazı tipi boyutu) yazılar taşmıyor
      ya da kesilmiyor.
- [ ] Yatay çevirince ekran bozulmuyor (ya da hiç dönmüyor).

## Not etme şekli

Her ❌ için: hangi ekran, ne yaptın, ne bekledin, ne oldu, ekran görüntüsü. Bunları bana
gönderdiğinde her birini ayrı düzeltirim.
