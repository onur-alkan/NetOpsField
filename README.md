<p align="center">
  <img src="assets/icon.png" alt="NetOps Field logosu" width="96" height="96">
</p>

# NetOps Field

**Ağ Saha Operasyon Merkezi**

NetOps Field is an offline-first React Native / Expo course project for field technicians. It identifies lab network devices with QR codes and records branching fault checks, intervention notes, maintenance checklists and local PDF reports.

NetOps Field, saha teknisyenlerinin laboratuvar ağ cihazlarını QR kod ile tanımasını, arıza kontrolünü adım adım yürütmesini ve bakım kayıtlarını yerel olarak tutmasını sağlayan mobil bir uygulamadır. Proje bir envanter veya ağ izleme sistemi değildir. Çekirdek akış şudur:

**QR / cihaz tanıma → arıza veya bakım iş akışı → kontrol / müdahale → sonuç → geçmiş / Dashboard**

- **Geliştirici:** Onur Alkan
- **Üniversite:** Afyon Kocatepe Üniversitesi
- **Bölüm:** Bilgisayar Mühendisliği
- **Ders:** Mobil Uygulama Geliştirme
- **Sürüm:** 1.0.0
- **Uygulama kaynağı:** `3bd582bc640d5378d0b2527bed62538bb895edde`
- **Yayımlanan ön sürüm etiketi:** `v1.0.0-rc.1` (`b49ea5c33426730684bc0bb7a00922d36bfffdb7`)

**Android APK indir:** [NetOpsField-1.0.0-3bd582b-release.apk](https://github.com/onur-alkan/NetOpsField/releases/download/v1.0.0-rc.1/NetOpsField-1.0.0-3bd582b-release.apk)

Akademik ön sürüm sayfası: [v1.0.0-rc.1](https://github.com/onur-alkan/NetOpsField/releases/tag/v1.0.0-rc.1)

Uygulama kaynağı `3bd582bc640d5378d0b2527bed62538bb895edde` commit’inde dondurulmuştur. Yayımlanan ön sürüm etiketi, kamuya açık belge commit’i `b49ea5c33426730684bc0bb7a00922d36bfffdb7` üzerindedir. APK akademik gösterim içindir, Android Debug imzalıdır ve Google Play üretim paketi değildir. Dosya bütünlüğü aşağıdaki boyut ve SHA-256 ile denetlenmelidir.

Ayrıntılı belge listesi: [docs/README.md](docs/README.md)

## Depoyu klonlama, kurulum ve gösterim

```bash
git clone https://github.com/onur-alkan/NetOpsField.git
cd NetOpsField
npm ci
npx expo start
```

İki çalıştırma biçimi ayrıdır:

- **Metro / Expo Go geliştirme:** Yukarıdaki komut Metro paketleyicisini başlatır. Uygulama Expo Go içinde açılır. `__DEV__` açık olduğu için boş bir veritabanına eğitim amaçlı arıza ve bakım kayıtları eklenebilir.
- **Bağımsız Android APK:** Yayımlanan APK, Metro veya Expo Go gerektirmez. Cihaza kurulur ve doğrudan açılır. Bu derlemede `__DEV__` kapalıdır; üç statik demo cihaz görünür, arıza ve bakım kayıtları başlangıçta yoktur.

Gösterim adımları: [docs/DEMO.md](docs/DEMO.md)

Ayrıntılı kurulum: [docs/INSTALLATION.md](docs/INSTALLATION.md)

## Temel özellikler

- Yerel eğitim demosu girişi
- Operasyon özeti
- QR ile cihaz tanıma
- Switch, access point ve router görünümü
- Port / VLAN bilgisi
- Kural tabanlı, dallanan arıza kontrolü
- Arıza kaydı oluşturma, not düzenleme ve silme
- İsteğe bağlı müdahale fotoğrafı
- Cihaz işlem geçmişi
- Altı maddelik bakım kontrol listesi
- Yerel bakım hatırlatmaları
- Yaklaşan ve gecikmiş bakım filtreleri
- PDF arıza ve bakım raporları
- SQLite tabanlı çevrimdışı saklama

## Android emülatör ekranları

Aşağıdaki görüntüler Android Emulator (`Pixel_8`, 1080×2400) üzerinde alınmış temiz uygulama ekranlarıdır. Fiziksel iPhone görselleri ayrı galeridedir.

Taze bir Android release APK üç statik demo cihazı içerir; başlangıçta arıza veya bakım kaydı yoktur. Demo operasyon kayıtları yalnızca `__DEV__` ortamında eklenir. Bu nedenle Dashboard sayıları ekran görüntülerindeki dolu demo durumundan farklı olabilir.

| Giriş | Dashboard | Cihaz envanteri |
| --- | --- | --- |
| <img src="docs/screenshots-academic/01-login.png" alt="Giriş ekranı" width="220"> | <img src="docs/screenshots-academic/02-dashboard.png" alt="Dashboard" width="220"> | <img src="docs/screenshots-academic/04-device-inventory.png" alt="Cihaz envanteri" width="220"> |

| Switch ve Port / VLAN | Dallanmalı kontrol | Bakım kontrol listesi |
| --- | --- | --- |
| <img src="docs/screenshots-academic/05-switch-detail-port-vlan.png" alt="SW-LAB-01 detayı" width="220"> | <img src="docs/screenshots-academic/06-troubleshooting-questions.png" alt="Kontrol sorusu" width="220"> | <img src="docs/screenshots-academic/09-maintenance-checklist.png" alt="Bakım listesi" width="220"> |

Tüm emülatör görselleri: [docs/screenshots-academic/](docs/screenshots-academic/README.md)

## Fiziksel iPhone galerisi

Fiziksel iPhone 17 Pro üzerinde Expo Go ile alınan görseller ayrı tutulur. Bu galeri bağımsız iOS IPA kurulumu kanıtı değildir.

[docs/screenshots/](docs/screenshots/README.md)

| Giriş | Dashboard | Kontrol sonucu |
| --- | --- | --- |
| <img src="docs/screenshots/01-login.png" alt="iPhone giriş" width="200"> | <img src="docs/screenshots/02-dashboard.png" alt="iPhone Dashboard" width="200"> | <img src="docs/screenshots/03-fault-result.png" alt="iPhone kontrol sonucu" width="200"> |

## Teknik diyagramlar

Altı onaylı diyagram Mermaid, SVG ve PNG olarak sunulur.

| İş akışı | Katmanlı mimari | SQLite ER |
| --- | --- | --- |
| <img src="docs/diagrams/01-is-akisi.png" alt="İş akışı diyagramı" width="280"> | <img src="docs/diagrams/02-katmanli-mimari.png" alt="Katmanlı mimari" width="280"> | <img src="docs/diagrams/03-sqlite-er.png" alt="SQLite ER diyagramı" width="280"> |

Diyagram dizini: [docs/diagrams/](docs/diagrams/README.md)

## Teknolojiler

| Teknoloji | Kullanım |
| --- | --- |
| React Native 0.88.1 | Mobil uygulama |
| Expo SDK 58 (`expo` 58.0.26) | Geliştirme ve native modüller |
| React 19.3.0 | Kullanıcı arayüzü |
| React Navigation native stack | Ekran geçişleri |
| Expo SQLite | Yerel kayıtlar |
| Expo Camera | QR tarama |
| Expo Image Picker | Fotoğraf ekleme |
| Expo Notifications | Yerel hatırlatma |
| Expo Print / Sharing | PDF üretimi ve paylaşım |
| Node.js Test Runner | Otomatik testler |

Sürümler `package-lock.json` ile sabitlenmiştir.

## Mimari

```text
src/
├── components/     Arayüz bileşenleri
├── config/         Eğitim demosu yapılandırması
├── data/           Demo cihazlar, kontrol kuralları, bakım listesi
├── database/       SQLite ve repository katmanı
├── navigation/     Navigasyon
├── screens/        Uygulama ekranları
├── services/       Bildirim ve PDF
├── theme/          Görsel tema
└── utils/          Yardımcı işlevler
```

Cihaz ve port bilgisi SQLite’ta değil, `src/data/demoDevices.js` içindedir. Kalıcı operasyon tabloları: `faults`, `fault_answers`, `photos`, `maintenance_logs`, `maintenance_checks`.

## Kurulum

Metro / Expo Go geliştirme kurulumu:

```bash
npm ci
npx expo start
```

Bağımsız Android APK bu komutlarla çalıştırılmaz. Yayımlanan APK doğrudan indirilir ve cihaza kurulur; Metro sunucusu gerekmez.

Doğrudan indirme: [NetOpsField-1.0.0-3bd582b-release.apk](https://github.com/onur-alkan/NetOpsField/releases/download/v1.0.0-rc.1/NetOpsField-1.0.0-3bd582b-release.apk)

Gereksinimler ve çalıştırma notları: [docs/INSTALLATION.md](docs/INSTALLATION.md)

## Eğitim demosu girişi

| Alan | Değer |
| --- | --- |
| Kullanıcı adı | `teknisyen` |
| Şifre | `netops123` |

Bu hesap yerel JavaScript kontrolüdür. Üretim kimlik doğrulaması, kayıt, parola sıfırlama veya kalıcı oturum sağlamaz. Çıkış SQLite kayıtlarını silmez.

## QR kodları

Uygulama, okunan metni kırptıktan sonra tam eşleşme arar.

| Cihaz | QR içeriği | Örnek |
| --- | --- | --- |
| SW-LAB-01 | `NETOPS:SW-LAB-01` | <img src="docs/qr/NETOPS-SW-LAB-01.png" alt="SW-LAB-01 QR" width="140"> |
| AP-LAB-01 | `NETOPS:AP-LAB-01` | <img src="docs/qr/NETOPS-AP-LAB-01.png" alt="AP-LAB-01 QR" width="140"> |
| RTR-LAB-01 | `NETOPS:RTR-LAB-01` | <img src="docs/qr/NETOPS-RTR-LAB-01.png" alt="RTR-LAB-01 QR" width="140"> |

Tarama yönergesi: [docs/qr/README.md](docs/qr/README.md)

Gösterim senaryosu: [docs/DEMO.md](docs/DEMO.md)

## Örnek PDF raporları

Kişisel veri içermeyen örnek çıktılar:

- [Arıza raporu — SW-LAB-01](docs/examples/NetOpsField_Ornek_Ariza_SW-LAB-01.pdf)
- [Bakım raporu — SW-LAB-01](docs/examples/NetOpsField_Ornek_Bakim_SW-LAB-01.pdf)

Bu dosyalar laboratuvar demo kayıtlarından üretilmiştir. Gerçek saha arızası veya üretim ağı kaydı değildir.

## Test ve doğrulama

Bu depo hazırlanırken otomatik testler yeniden çalıştırıldı.

| Kontrol | Sonuç |
| --- | --- |
| Otomatik testler | 82 başarılı, 0 başarısız |
| Assertion toplamı | 348 |
| Assertion yöntemi | 295 çalışma zamanı sayacı + 53 kaynak çağrı sayımı |

```text
295 = 61 + 89 + 50 + 43 + 52
53  = 35 + 18
348 = 295 + 53
```

İlk beş test dosyası `[assert-count]` satırı yazar. `report.layout` ve `qr.camera.lifecycle` sayaç yazdırmaz; bu iki dosyadaki assertion sayısı kaynakta `assert.*` çağrılarının sayılmasıyla elde edilir.

Otomatik testler native kamera, bildirim teslimatı veya cihaz PDF motorunu kanıtlamaz. Komut ve kapsam: [tests/README.md](tests/README.md), [docs/TESTING.md](docs/TESTING.md)

Kanıt türleri ve sınırlar: [docs/VERIFICATION.md](docs/VERIFICATION.md)

## Android 1.0.0 akademik ön sürüm notları

`v1.0.0-rc.1` ön sürümü yayımlanmıştır. APK akademik gösterim içindir. Google Play üretim paketi değildir.

- Ön sürüm: [v1.0.0-rc.1](https://github.com/onur-alkan/NetOpsField/releases/tag/v1.0.0-rc.1)
- Doğrudan APK: [NetOpsField-1.0.0-3bd582b-release.apk](https://github.com/onur-alkan/NetOpsField/releases/download/v1.0.0-rc.1/NetOpsField-1.0.0-3bd582b-release.apk)
- Uygulama kaynağı: `3bd582bc640d5378d0b2527bed62538bb895edde`
- Ön sürüm etiketi commit’i: `b49ea5c33426730684bc0bb7a00922d36bfffdb7`
- Boyut: `105014927` bayt
- SHA-256: `673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26`
- İmza: Android Debug, APK Signature Scheme v2

Ayrıntı: [docs/RELEASE-NOTES-v1.0.0.md](docs/RELEASE-NOTES-v1.0.0.md)

APK bu depoda tutulmaz.

## Bilinen sınırlamalar

- Uygulama eğitim amaçlı laboratuvar cihazları kullanır; gerçek üretim ağına bağlı değildir.
- Canlı ağ ölçümü, SSH, SNMP veya otomatik cihaz yönetimi yoktur.
- Yerel demo girişi üretim güvenliği sağlamaz.
- Bağımsız iOS IPA kurulumu doğrulanmamıştır.
- Gerçek iOS bildirim teslimatı ayrıca doğrulanmalıdır.
- Nihai Android APK’nın tam cihaz regresyonu tamamlanmamıştır.
- Expo Doctor sonucu 19/20’dir; bağımlılık hizalaması ertelenmiştir.
- Emülatör QR ekranı sanal kamera önizlemesidir; başarılı eşleşme görseli değildir.
- Taze Android release APK’da arıza ve bakım kayıtları başlangıçta yoktur; Dashboard sayıları ekran görüntülerinden farklı olabilir.
- iPhone kamera 8/8 sonucu, fotoğraf kalıcılığı ve bazı iOS işlemleri kullanıcı bildirimine dayanır.
- Bilinmeyen QR uyarısı için kamuya açık görsel yoktur.
- Müdahale fotoğrafı için kamuya açık saha fotoğrafı yoktur.

## Lisans

Expo başlangıç şablonuna ait MIT bildirimi [LICENSE](LICENSE) dosyasında korunur.

---

Onur Alkan · Bilgisayar Mühendisliği · Mobil Uygulama Geliştirme · 2026
