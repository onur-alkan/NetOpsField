# NetOps Field teknik diyagramları

Bu klasör kamuya açık teknik diyagramları içerir. Her diyagramın Mermaid kaynağı, SVG ve PNG biçimi vardır.
Kaynak kod, bağımlılıklar ve SQLite şeması değiştirilmemiştir.
Şekil açıklamaları akademik teslim raporu yerleşimiyle uyumludur.

Her diyagramın üç biçimi vardır:

- `*.mmd`: düzenlenebilir Mermaid kaynağı
- `*.svg`: A4 raporda kullanılacak görsel çıktı
- `*.png`: 1831 px genişliğinde yüksek çözünürlüklü önizleme

`generate-svgs.mjs` SVG üretimi içindir. `generate-previews.mjs` A4 genişliğinde
inceleme görüntüleri ve yüksek çözünürlüklü PNG üretir. PNG üretici Windows ve
Microsoft Edge gerektirir. İkisi de uygulama kaynağı değildir.

```text
node docs/diagrams/generate-svgs.mjs
node docs/diagrams/generate-previews.mjs
```

## Baskı ölçüleri

Rapor içerik genişliği 15,5 cm kabul edilmiştir. SVG tuvali 860 px genişliğinde
ve ana yazı 18 px olduğunda basılı punto yaklaşık 9,2 pt olur.

| Dosya | SVG tuvali | 15,5 cm genişlikte yaklaşık yükseklik |
| --- | --- | --- |
| `01-is-akisi` | 860 × 1220 | 22,0 cm |
| `02-katmanli-mimari` | 860 × 780 | 14,1 cm |
| `03-sqlite-er` | 860 × 1120 | 20,2 cm |
| `04-port-baglanti-karar-agaci` | 860 × 900 | 16,2 cm |
| `05-bakim-bildirim-yasam-dongusu` | 860 × 1220 | 22,0 cm |
| `06-qr-kamera-yasam-dongusu` | 860 × 1240 | 22,3 cm |

Şekil 5 ve Şekil 6 tam sayfa yerleşim ister. Şekil başlıkları SVG içinde
tekrarlanmaz; rapor metninde aşağıdaki başlıklar kullanılmalıdır.

## Akademik öncelik

| Sıra | Dosya | Ana raporda |
| --- | --- | --- |
| 1 | `01-is-akisi` | Zorunlu |
| 2 | `02-katmanli-mimari` | Zorunlu |
| 3 | `03-sqlite-er` | Zorunlu |
| 4 | `04-port-baglanti-karar-agaci` | Zorunlu |
| 5 | `05-bakim-bildirim-yasam-dongusu` | Zorunlu |
| 6 | `06-qr-kamera-yasam-dongusu` | İsteğe bağlı; yer kalırsa yöntem veya ek bölüm |

Şekil numaraları rapor yerleşiminde hocanın şablonuna göre yeniden verilebilir.

## Şekil 1. Genel kullanıcı ve operasyon iş akışı

**Başlık:** Genel kullanıcı ve operasyon iş akışı

**Açıklama:** Teknisyen yerel demo girişinden sonra Dashboard’a ulaşır. Dashboard
cihaz tanıma için QR tarama ve cihaz listesini, kayıt erişimi için arıza ve bakım
listelerini açar. QR ve cihaz listesi cihaz detayında birleşir. Arıza ve bakım
süreçleri ayrı dallanır. Başarılı arıza ve bakım kayıtlarından sonra ekran
DeviceDetail’e döner; kayıtlar cihaz geçmişinde görünür hale gelir. Dashboard
odaklanınca yenilenir; bu yenileme geçmiş ekranına bağlı değildir. PDF, arıza
veya bakım detayından üretilir. Çıkış isteğe bağlıdır ve kayıtlı verileri silmez.

**Kaynaklar:**

- `App.js` 13-31
- `src/navigation/AppNavigator.js` 46-197
- `src/screens/DashboardScreen.js` 32-36, 58-114, 182-208
- `src/screens/QRScanScreen.js` 70-81
- `src/screens/DevicesScreen.js` 103-107
- `src/screens/DeviceDetailScreen.js` 50-78
- `src/screens/CreateFaultScreen.js` 29-36
- `src/screens/TroubleshootingScreen.js` 38-72
- `src/screens/FaultResultScreen.js` 169-223
- `src/screens/FaultsScreen.js` 196
- `src/screens/MaintenanceScreen.js` 167
- `src/screens/MaintenanceCreateScreen.js` 85-159
- `src/screens/DeviceTimelineScreen.js` 45-104
- `src/screens/FaultDetailScreen.js` 308-349
- `src/screens/MaintenanceDetailScreen.js` 20, 108-120
- `src/services/reportService.js` 354-415

## Şekil 2. Katmanlı yazılım mimarisi ve veri akışı

**Başlık:** Katmanlı yazılım mimarisi ve veri akışı

**Açıklama:** Ekranlar JavaScript katalog ve kurallarını okur, repository
katmanına okuma/yazma yapar ve servisleri çağırır. `dashboardRepository` cihaz
adını `demoDevices.js` kataloğundan okur. Repository katmanı SQLite’ı okur ve
yazar. Bakım hatırlatma servisi maintenance repository’ye erişir. SQLite
kayıtları ve fotoğraf URI bilgisini tutar; görüntü dosyaları cihaz dosya
sistemindedir. Backend veya bulut altyapısı yoktur. `photoStorage.js` bir
yardımcı modüldür; diyagramda servis grubunda dosya yazma yolu olarak
gösterilmiştir.

**Kaynaklar:**

- `App.js` 1-32
- `package.json` 5-22
- `src/navigation/AppNavigator.js` 1-24
- `src/config/demoAuth.js` 1-31
- `src/data/demoDevices.js` 1-66
- `src/data/troubleshootingRules.js` 1-305
- `src/data/maintenanceChecklist.js` 1-28
- `src/database/initializeDatabase.js` 1-59
- `src/database/faultRepository.js` 1-68
- `src/database/maintenanceRepository.js` 1-45
- `src/database/dashboardRepository.js` 1-11
- `src/services/notificationService.js` 1-12, 56-99
- `src/services/maintenanceReminderLifecycle.js` 26-44
- `src/services/reportService.js` 354-415
- `src/utils/photoStorage.js` 20-63
- `src/screens/FaultResultScreen.js` 190-217

## Şekil 3. Gerçek SQLite varlık-ilişki diyagramı

**Başlık:** Gerçek SQLite varlık-ilişki diyagramı

**Açıklama:** Kalıcı operasyon verisi beş tablodadır: `faults`, `fault_answers`,
`photos`, `maintenance_logs`, `maintenance_checks`. `devices` ve `ports` tablosu
yoktur. `device_id` alanları `demoDevices.js` kimliğine metin olarak işaret eder
ve yabancı anahtar değildir. `fault_answers.fault_id`, `photos.fault_id` ve
`maintenance_checks.maintenance_id` ilişkileri 1’e 0..N’dir ve
`ON DELETE CASCADE` kullanır.

**Kaynaklar:**

- `src/database/initializeDatabase.js` 1-59
- `src/database/faultRepository.js` 1-68, 245-266
- `src/data/demoDevices.js` 1-66
- `src/utils/photoStorage.js` 53-63
- `App.js` 25

## Şekil 4. “Portta bağlantı yok” dallanan karar ağacı

**Başlık:** “Portta bağlantı yok” senaryosunun dallanan karar ağacı

**Açıklama:** `no-port-link` kuralı `p1` ile başlar. On Evet/Hayır geçişi vardır.
`p2` Evet yanıtı `p5` adımına gider. `p4` Hayır yanıtı `p5` adımına bağlanır.
Sonuçlar olası neden ve öneri dilindedir; uygulama canlı ağ ölçümü yapmaz.

**Kaynaklar:**

- `src/data/troubleshootingRules.js` 2-79
- `src/screens/CreateFaultScreen.js` 29-36
- `src/screens/TroubleshootingScreen.js` 14-72
- `src/screens/FaultResultScreen.js` 240-252

## Şekil 5. Periyodik bakım ve hatırlatma yaşam döngüsü

**Başlık:** Periyodik bakım ve yerel hatırlatma yaşam döngüsü

**Açıklama:** Tarih doğrulandıktan sonra bakım kaydı SQLite’a yazılır. Kayıt
başarısızsa satır oluşmaz. Commit sonrası aynı cihazın eski hatırlatmaları
uzlaştırılır. `next_due_at` yoksa hatırlatma planlanmaz. İzin ve
`getReminderDate` kuralına göre bildirim bir gün önce 09:00 veya vade günü
09:00 için planlanır. Planlama başarısız olursa bakım kaydı korunur ve yeni
hatırlatma oluşmaz. `notification_id` yazımı başarısız olursa telafi amaçlı iptal
uygulanmaya çalışılır; bu iptalin başarılı olacağı garanti edilmez. SQLite ile
işletim sistemi bildirimi atomik değildir.

**Kaynaklar:**

- `src/screens/MaintenanceCreateScreen.js` 85-166
- `src/utils/dateUtils.js` 1-53
- `src/database/maintenanceRepository.js` 1-62
- `src/services/maintenanceReminderLifecycle.js` 9-166
- `src/services/notificationService.js` 56-99, 122-166
- `src/screens/MaintenanceScreen.js` 28-32

## Şekil 6. QR kamera yaşam döngüsü

**Başlık:** QR kamera yaşam döngüsü

**Açıklama:** `CameraView` yalnızca kamera izni verilmiş, ekran odaklı ve
uygulama `active` iken bağlanır. Ekran blur olduğunda odak temizliği
`scanLock=true` yapar ve kamera sökülür. Odak kazanımı kilit, `scanned` ve
`notFound` değerlerini sıfırlar. Uygulama arka plana gidince kamera sökülür.
Active dönüşünde izin ve odak yeniden bakılır; tarama kilidi yalnızca AppState
active olduğu için sıfırlanmaz. Reddedilen barkod geri çağrıları kamerayı
koşulsuz bağlanmış göstermez. Bilinmeyen QR için Tekrar Tara yalnızca ekran
odaklıysa kilidi açar.

**Kaynaklar:**

- `src/screens/QRScanScreen.js` 19-155
- `src/utils/qrCameraLifecycle.js` 1-26
- `src/data/demoDevices.js` 12, 50, 62
- `src/navigation/AppNavigator.js` 153-156
- `src/screens/DashboardScreen.js` 182-188

## Bilinen sınırlar

- Diyagramlar kaynak kod modelini gösterir. Bu revizyon native çalışma zamanı,
  kamera, bildirim veya PDF kabul testi değildir.
- SVG’ler elle yerleştirilmiş baskı çıktısıdır; Mermaid CLI ile üretilmemiştir.
- Şekil 1, Dashboard son işlemlerinden kayıt detayına geçişi ve arıza not
  düzenleme/silme akışını sadeleştirir.
- Şekil 2, `photoStorage.js` dosyasını servis grubunda gösterir.
- PDF içinde Teknisyen notu vardır; teknisyen kimliği veya imza alanı yoktur.
  Bakım kaydına fotoğraf eklenmez.
- iOS standalone IPA ve iOS bildirim teslimatı doğrulanmış kabul edilmez.
- Demo laboratuvar cihazları gerçek üretim ağına bağlı gösterilmez.

## Raporda kullanılmaması gereken iddialar

- SQLite içinde `devices` veya `ports` tablosu
- Backend, bulut kimlik doğrulama veya canlı ağ ölçümü
- PDF içinde fotoğraf, teknisyen kimliği veya imza alanı
- Bakım kaydına fotoğraf ekleme
- iOS standalone IPA veya iOS bildirim teslimatının doğrulandığı
- Demo laboratuvar cihazlarının gerçek üretim ağı olduğu
