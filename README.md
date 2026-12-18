# NetOps Field

Ağ Saha Operasyon Merkezi

Offline-first mobile application for network device operations, fault management and preventive maintenance.

**Geliştirici:** Onur Alkan  
**Üniversite:** Afyon Kocatepe Üniversitesi  
**Bölüm:** Bilgisayar Mühendisliği  
**Ders:** Mobil Uygulama Geliştirme  
**Sürüm:** 1.0.0

## Projenin Amacı

NetOps Field, ağ altyapısında görev yapan saha teknisyenlerinin cihaz
bilgilerine erişmelerini, arıza müdahalelerini kayıt altına almalarını ve
periyodik bakım süreçlerini yönetmelerini sağlayan mobil bir uygulamadır.

Uygulama, temel saha operasyonlarının internet bağlantısı olmadan
gerçekleştirilmesine yönelik olarak tasarlanmıştır.

## Temel Özellikler

- Operasyon özeti ve durum göstergeleri
- QR kod ile ağ cihazı tanımlama
- Switch, router ve access point envanteri
- Port ve VLAN bilgilerinin görüntülenmesi
- Kural tabanlı arıza kontrol adımları
- Arıza kaydı oluşturma, düzenleme ve silme
- Kamera ve galeriden müdahale fotoğrafı ekleme
- Cihaz işlem geçmişi
- Periyodik bakım kontrol listeleri
- Yerel bakım hatırlatmaları
- Yaklaşan ve gecikmiş bakım filtreleri
- PDF arıza müdahale ve bakım raporları
- SQLite tabanlı yerel veri saklama

## Ekran Görüntüleri

Fiziksel iPhone 17 Pro üzerinde Expo Go ile gerçekleştirilen kabul testleri.

| Giriş | Dashboard |
| --- | --- |
| <img src="docs/screenshots/01-login.png" width="240"> | <img src="docs/screenshots/02-dashboard.png" width="240"> |

| Arıza Kontrol Sonucu | Bakım Kayıtları |
| --- | --- |
| <img src="docs/screenshots/03-fault-result.png" width="240"> | <img src="docs/screenshots/04-maintenance.png" width="240"> |

| Arıza PDF Raporu | Bakım PDF Raporu |
| --- | --- |
| <img src="docs/screenshots/05-fault-report.png" width="240"> | <img src="docs/screenshots/06-maintenance-report.png" width="240"> |

## Kullanılan Teknolojiler

| Teknoloji | Kullanım Alanı |
| --- | --- |
| React Native 0.88.1 | Mobil uygulama |
| Expo SDK 58 | Çok platformlu geliştirme |
| React 19.3.0 | Kullanıcı arayüzü |
| React Navigation | Ekranlar arası gezinme |
| Expo SQLite | Yerel veritabanı |
| Expo Camera | QR kod tarama |
| Expo Image Picker | Fotoğraf ekleme |
| Expo Notifications | Yerel bildirim |
| Expo Print / Sharing | PDF raporlama ve paylaşım |
| Node.js Test Runner | Otomatik testler |

## Yazılım Mimarisi

```text
src/
├── components/     Yeniden kullanılabilir arayüz bileşenleri
├── config/         Uygulama yapılandırması
├── data/           Demo cihazlar ve kontrol kuralları
├── database/       SQLite ve repository katmanı
├── navigation/     Navigasyon yönetimi
├── screens/        Uygulama ekranları
├── services/       Bildirim ve PDF servisleri
├── theme/          Görsel tasarım sistemi
└── utils/          Yardımcı işlevler
```

## Kurulum ve Çalıştırma

Proje dizininde:

```bash
npm ci
npx expo start
```

QR kodunu uyumlu Expo Go uygulaması ile taratarak geliştirme
ortamında uygulamayı açabilirsiniz.

## Eğitim Amaçlı Demo Hesabı

| Alan | Değer |
| --- | --- |
| Kullanıcı adı | teknisyen |
| Şifre | netops123 |

Bu hesap yerel eğitim demosu içindir.
Üretim düzeyinde kimlik doğrulama sağlamaz.

## QR Kod Test Verileri

| Cihaz | QR içeriği |
| --- | --- |
| Switch | NETOPS:SW-LAB-01 |
| Access Point | NETOPS:AP-LAB-01 |
| Router | NETOPS:RTR-LAB-01 |

## Test ve Doğrulama

| Kontrol | Sonuç |
| --- | --- |
| Otomatik testler | 82 başarılı, 0 başarısız |
| Toplam assertion | 348 |
| Android JS export | Başarılı |
| iOS JS export | Başarılı |
| Android önceki sürüm manuel kabul | Gerçekleştirildi |
| Fiziksel iPhone 17 Pro / Expo Go | Temel kabul testleri başarılı |
| iOS kamera yaşam döngüsü | 8/8 başarılı |
| iOS standart PDF raporları | Görsel olarak doğrulandı |
| Nihai Android release derlemesi | Başarılı |

Testlerin kapsamı ve çalıştırma komutları için
[tests/README.md](tests/README.md) dosyasını inceleyiniz.

## Android Release Candidate

- Sürüm: 1.0.0
- Kaynak commit: 3bd582bc640d5378d0b2527bed62538bb895edde
- APK boyutu: 105014927 bayt
- SHA-256: 673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26
- İmza: Android Debug, APK Signature Scheme v2

APK, akademik gösterim ve cihaz testi amaçlıdır.
Google Play üretim dağıtımı için hazırlanmış değildir.

## Bilinen Sınırlamalar

- Uygulama eğitim amaçlı örnek cihaz envanteri kullanır.
- Canlı ağ ölçümü veya otomatik ağ cihazı yönetimi yapmaz.
- Yerel demo kimlik doğrulaması üretim güvenliği sağlamaz.
- iOS bağımsız IPA kurulumu henüz gerçekleştirilmemiştir.
- Gerçek iOS bildirim teslimatı ayrıca doğrulanmalıdır.
- Nihai Android APK'nın son cihaz regresyon testi beklemektedir.
- Expo Doctor bağımlılık uyumu kontrolü 19/20 sonucundadır.

## Lisans Bildirimi

Projede kullanılan Expo başlangıç şablonuna ait mevcut MIT lisans
bildirimi LICENSE dosyasında korunmaktadır.

---

Onur Alkan | Bilgisayar Mühendisliği | 2026

