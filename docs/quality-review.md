# Kalite turu: notlar ve sıra

Ürün sahibinin kararı (2026-12-10): telefon web ile eşitlenince bir süre yeni özellik eklenmeyecek. Bunun yerine ürünün kalitesi artırılacak.

Bu dosya, ürün sahibinin bir ürün yönetimi sohbetinden getirdiği önerileri ve onlara bakarken kullanılacak soruları toplar. Kalite turu 2026-12-10'da başladı; kapsamı web ve iOS. Android, cihaz olmadığı için sonraya kaldı. Her maddenin yanında kodun bugünkü durumu yazılı. Maddeler kalite turunda tek tek ele alınacak.

**Sıra:**
1. Telefonu web ile eşitlemeyi bitir (`docs/parity/mobile-web.md`).
2. Bu dosyadaki maddeleri ürün sahibiyle gözden geçir.
3. Web ve mobil için elle denenecek test senaryolarını çıkar.
4. Senaryoları birlikte dene.

## 1. Geliştirmeden önce netleşecek konular

| # | Konu | Öneri | Bugünkü durum | Öncelik |
|---|---|---|---|---|
| 1 | **Eşitleme ve veri kaybı** | "Son değiştirilen kazanır" riskli olabilir. Bir cihazda tarih, diğerinde başka bir alan değişirse ilkinin değişikliği kaybolabilir. Silmeler nasıl aktarılıyor, aynı anda değişiklikte kullanıcıya bilgi veriliyor mu, eşitlemeden sonra "Geri al" çalışıyor mu? | Eşitleme kayıt bazında: seyahat, liste, anı ve işaret ayrı kayıtlar. En yeni `updated_at` kazanıyor (ADR 0034). Silmeler `deleted_at` ile işaretli kayıt olarak eşitleniyor ve eski bir düzenlemeyi yeniyor (ADR 0028). **Açık:** aynı seyahatin iki cihazda farklı alanlarının değişmesi (alan bazında birleştirme yok); çakışmada kullanıcıya bilgi verilmiyor; eşitlenmiş bir silmenin geri alınması. | Kritik |
| 2 | **Belgelerin cihazda kalması** | İkinci cihazda belge alanında ne görünecek? Belge yeni cihaza aktarılabilecek mi? Telefon kaybolursa ne olacak? Bunu kullanıcıya açıkça anlat. | Belgeler bilerek yalnızca cihazda (spec 3.5 §5.4). Kartta "yalnızca bu cihazda" notu var. **Açık:** başka cihazda "Bu seyahatin belgeleri başka bir cihazda" bilgisi; aktarma yolu; kayıp telefon için uyarı metni. | Kritik |
| 3 | **Paylaşım bağlantıları** | Yanlışlıkla paylaşılan link ne olacak? Linkin herkese açık olduğunu belirt; ileride süreli veya iptal edilebilir link düşün. | Karşılaştırma linkleri ülkeleri linkin içinde taşıyor; sunucuda kayıt yok, bu yüzden iptal edilemiyor. Yaklaşan seyahat tarihleri hiçbir linke girmiyor (ARCHITECTURE §13). **Açık:** paylaşmadan önce "linki alan herkes görebilir" uyarısı; iptal edilebilir link seçeneği. | Önemli |
| 4 | **Ülke bazında ilk ziyaret yılı** | Çok ülkeli bir seyahatte yıl, seyahatin başından değil, o ülkenin durağının tarihinden hesaplanmalı. | Zaten böyle: `firstVisitYearsFromTrips` önce durağın varış tarihine bakıyor, yoksa seyahatin başlangıcını kullanıyor. **Açık:** yılbaşını aşan seyahat için bir test eklenebilir. | Önemli (kontrol) |
| 5 | **Vize bilgisi** | Vize konuma değil, pasaporta ve gidilen ülkeye bağlı. Pasaport ülkesi ile yaşanan ülke farklı olabilir. Bilgi kesin bir garanti gibi gösterilmemeli. | Ertelenmiş "Pasaportum" ayarı bu sorunu çözmek için planlandı. **Açık:** pasaport ayarı; metinlerde "resmi kaynaktan doğrula" uyarısının her yerde olup olmadığı. | Önemli |

### Kararlar (ürün sahibi, 2026-12-10)

| # | Karar | Yapılacak |
|---|---|---|
| 1 | **Bildir ve geri getir.** Alan bazında birleştirme şimdilik yok (ADR 0034 geçerli). | Başka cihazdaki daha yeni bir değişiklik bu cihazdakini geçerse, bu cihazdaki sürüm saklanır ve gösterilir: "Bu seyahat başka bir cihazda daha yeni değiştirildi; bu cihazdaki değişikliğin kaydedilmedi. [Bu cihazdakini kullan]". Eşitlemeden sonra "Geri al"ın testi. ADR 0034'e ek. |
| 2 | **Açıkça anlat.** Belgeler cihazda kalmaya devam eder. | Belgeler kartında: başka cihazda görünmez, telefon kaybolursa belgeler de gider, önemli belgelerin kopyasını sakla. Her belgede görünür bir "İndir" (web) ya da "Paylaş" (telefon). |
| 3 | **Böyle kalsın.** Bugünkü uyarılar, `noindex` ve "tarih/not girmez" kuralı yeterli. | İptal edilebilir ya da süreli kısa link yol haritasına yazılır (hesap ister, premium olabilir). |
| 4 | **Kod doğru.** Yıl durağın tarihinden hesaplanıyor. | Yılbaşını aşan seyahat ile işareti kaldırılıp yeniden eklenen ülke için testler. |
| 5 | **"Pasaportum" ayarı.** | Ayarlar'da pasaport ülkesi seçilir; başlangıç değeri konum ve dilden tahmin edilir. Türk pasaportu notları yalnızca pasaport Türkiye ise görünür. Başka bir pasaportta "Bu pasaport için vize notumuz yok; resmî kaynaktan bak" yazar. Her vize satırında "bilgi amaçlıdır, resmî kaynaktan doğrula" uyarısı olur. Web ve telefonda aynı. |

**Senaryolardaki açık sorular (ürün sahibi, 2026-12-10):**
- **Çakışan seyahatler:** uyarı verilir ama engellenmez; onay da sorulmaz.
- **Süresi geçmiş iptal:** kırmızımsı "İptal süresi geçti · N gün önce".
- **Yeniden eklenen ülkenin yılı:** saklanmaz. "Geri al" yılı da getirir; sonradan eklenirse yıl tarihli seyahatten gelir, yoksa boş kalır.

**Kalite turunun sırası:**
1. Bu kararlar ve elle deneme senaryoları (`docs/testing/manual-scenarios.md`).
2. Eşitleme bildirimi.
3. Belgeler metni ve indirme ya da paylaşma (yapıldı).
4. Pasaportum.
5. Sınır durumları: testler, çakışan seyahat uyarısı, süresi geçmiş iptal.
6. Senaryoları birlikte deneme.

## 2. Eksik olabilecek hata ve sınır durumları

Bunlar yeni özellik değil, var olan özelliklerin sınır durumları. Her biri test senaryolarına girecek.

| Alan | Durum | Bilinen durum (doğrulanacak) |
|---|---|---|
| Seyahat | Başlangıç bitişten sonra girilirse | Web formunda engelleniyor; telefondaki takvimde dönüş gidişten önce seçilemiyor. |
| Seyahat | İki seyahatin tarihleri çakışırsa | Bakılacak. |
| Anı | Aynı tarihte aynı ülkede birden fazla seyahat varsa | Anılar artık seyahate bağlı (`tripId`); tarih eşleştirmesi yalnızca eski anılar için. Test edilecek. |
| Harita | İşaret kaldırılıp tekrar eklenirse | Bakılacak: ilk ziyaret yılı ve kutlama tekrar sayılıyor mu? |
| Harcama | Döviz kuru servisi çalışmazsa | Son kaydedilen kurlar kullanılıyor; çevrilemeyen tutar ayrı gösteriliyor. Test edilecek. |
| Hava durumu | Seyahat tahmin aralığının dışındaysa | "Daha sonra" metni çıkıyor (web e2e testi var). |
| Rezervasyon | İptal süresi geçmişse | Bakılacak. |
| Eşitleme | İnternet eşitleme sırasında kesilirse | Bekleyen değişiklikler kuyrukta kalıyor (outbox, ADR 0034). Test edilecek. |
| Dosya | Cihazın depolama alanı dolarsa | Telefonda "kaydedilemedi" mesajı var (#200). Web'de de var. Test edilecek. |
| Hesap | Hesap çevrimdışıyken silinirse | Bakılacak. |

## 3. Ekranlara bakarken sorulacak sorular

Güzel bir ekran tek başına iyi ürün demek değil. Her ekranda şunlara bakılacak:

- Kullanıcı aradığı özelliği kolay bulabiliyor mu?
- Bir seyahat eklemek kaç adım sürüyor?
- Mobilde rahat kullanılabiliyor mu?
- Boş ekranlarda kullanıcı ne yapacağını anlıyor mu?
- Hatalı veya eksik veri girildiğinde ne oluyor?
- Silinen veriler geri alınabiliyor mu?
- Kullanıcı yaptığı işlemin kaydedildiğini anlıyor mu? (#201 ile kaydederken her yerde gösterge var.)

## 4. Doküman yapısı önerisi

Senaryo dokümanını büyütmek yerine üçe ayırmak:

1. **Ürün gereksinimleri:** ne ve neden? Vizyon, hedef kullanıcı, problemler, kapsam, öncelikler. Bugün `SPEC.md`, `ARCHITECTURE.md` ve faz spec'lerine dağılmış durumda.
2. **Senaryolar ve iş kuralları:** şu durumda ne olur? İş kuralları, istisnalar, web ve mobil farkları. Bugün `docs/scenarios.md` ve `docs/parity/mobile-web.md`.
3. **Test ve kabul kriterleri:** doğru çalışıyor mu? Test senaryoları, beklenen sonuçlar, hata durumları, kabul kriterleri, regresyon testleri. İlk sürümü: `docs/testing/manual-scenarios.md` (2026-12-10).

**Süreç kuralı:** bir iş kuralı değiştiğinde senaryo dokümanı, ilgili ADR ve testler aynı PR içinde güncellenir. Böylece kod ile ürün kararı zamanla birbirinden kopmaz. Bu kural bugün senaryolar için uygulanıyor; ADR ve testlerle birlikte zorunlu hale getirilecek.
