# Gösterim senaryosu

Bu senaryo ders sunumu içindir. Cihazlar laboratuvar demosudur; gerçek üretim ağına bağlı gösterilmez.

## Başlangıç durumu

Taze bir Android release APK üç statik demo cihazı içerir: `SW-LAB-01`, `AP-LAB-01` ve `RTR-LAB-01`. Başlangıçta arıza veya bakım kaydı yoktur. Demo operasyon kayıtlarının eklenmesi `__DEV__` ortamıyla sınırlıdır.

Bu nedenle bağımsız APK ile açılan Dashboard, README’deki ekran görüntülerindeki dolu demo sayılarından farklı görünebilir. Ekran görüntülerindeki arıza ve bakım kayıtları, daha önce doldurulmuş kabul ortamına aittir. Gösterimde kayıtlar senaryo sırasında oluşturulmalıdır.

Metro / Expo Go geliştirme oturumunda boş veritabanına eğitim amaçlı kayıtlar eklenebilir. Bu yol, bağımsız APK kullanımıyla aynı başlangıç durumunu üretmeyebilir.

## 1. Giriş

| Alan | Değer |
| --- | --- |
| Kullanıcı adı | `teknisyen` |
| Şifre | `netops123` |

Oturum bellek içindedir. Uygulama yeniden açılınca giriş yeniden istenir. Çıkış kayıtlı arıza, bakım, fotoğraf veya hatırlatmaları silmez.

## 2. Cihaz tanıma

QR içeriği kırpıldıktan sonra tam eşleşmelidir.

| Cihaz | Tür | QR içeriği | Yönetim IP |
| --- | --- | --- | --- |
| SW-LAB-01 | Switch | `NETOPS:SW-LAB-01` | 192.168.10.2 |
| AP-LAB-01 | Access Point | `NETOPS:AP-LAB-01` | 192.168.10.10 |
| RTR-LAB-01 | Router | `NETOPS:RTR-LAB-01` | 192.168.10.1 |

Taranabilir görseller: [qr/](qr/README.md)

Cihaza listeden de girilebilir. SW-LAB-01 detayında Port / VLAN kayıtları görünür. AP-LAB-01 ve RTR-LAB-01 için port kaydı yoktur.

## 3. Ana arıza akışı

1. Cihaz detayında **Arıza Kaydı Oluştur**
2. Arıza türünü seçin. Örnek: **Portta bağlantı yok**
3. Evet / Hayır yanıtlarıyla dallanan kontrolü tamamlayın
4. Sonuç ekranında müdahale notu ve isteğe bağlı fotoğraf ekleyin
5. Kaydı **Çözüldü** veya **Açık Kaldı** olarak işaretleyin
6. Cihaz geçmişinde ve Dashboard’da kaydı görün

Kontrol metinleri **olası neden** ve **doğrulama önerilir** dilindedir. Uygulama otomatik ağ teşhisi yapmaz.

İlk senaryo geçişleri `src/data/troubleshootingRules.js` içindedir. **Link LED yanıyor mu?** sorusuna **Evet** yanıtı doğrudan VLAN / uplink kontrolüne gider.

## 4. Bakım akışı

1. Cihaz detayında **Bakım Başlat**
2. Altı kontrol maddesini işaretleyin
3. İsteğe bağlı not ve `GG.AA.YYYY` sonraki bakım tarihi girin
4. Kaydı tamamlayın
5. Yaklaşan / gecikmiş filtrelerini ve cihaz geçmişini kontrol edin

Tarih girilirse yerel saat 09:00 gelecekte olmalıdır. Hatırlatma, bir gün önce 09:00 veya vade günü 09:00 için planlanır. Bildirim izni verilmezse bakım kaydı yine saklanır.

Gerçek iOS bildirim teslimatı bu depoda doğrulanmış kabul edilmez.

## 5. PDF

Arıza veya bakım detayından PDF üretip paylaşın. Örnek çıktılar: [examples/](examples/README.md)

PDF içinde teknisyen kimliği, imza veya fotoğraf yoktur.

## 6. Gösterimde söylenmemesi gerekenler

- Demo cihazların canlı üretim ağı olduğu
- Uygulamanın otomatik kesin teşhis verdiği
- Bağımsız iOS IPA’nın kurulduğu
- iOS bildiriminin gerçekten teslim edildiği
- Nihai Android APK’nın tam cihaz regresyonunun tamamlandığı
