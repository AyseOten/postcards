# Kalite turu: notlar ve sıra

Ürün sahibinin kararı (2026-12-10): telefon web ile eşitlenince bir süre yeni özellik eklenmeyecek. Bunun yerine ürünün kalitesi artırılacak.

Bu dosya, ürün sahibinin bir ürün yönetimi sohbetinden getirdiği önerileri ve onlara bakarken kullanılacak soruları toplar. Her maddenin yanında kodun bugünkü durumu yazılı. Maddeler kalite turunda tek tek ele alınacak.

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
3. **Test ve kabul kriterleri:** doğru çalışıyor mu? Test senaryoları, beklenen sonuçlar, hata durumları, kabul kriterleri, regresyon testleri. Henüz yok; kalite turunda yazılacak.

**Süreç kuralı:** bir iş kuralı değiştiğinde senaryo dokümanı, ilgili ADR ve testler aynı PR içinde güncellenir. Böylece kod ile ürün kararı zamanla birbirinden kopmaz. Bu kural bugün senaryolar için uygulanıyor; ADR ve testlerle birlikte zorunlu hale getirilecek.
