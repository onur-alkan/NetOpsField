# Android emülatör ekran görüntüleri

18 Aralık 2026 tarihinde Android Emulator (`Pixel_8`, 1080×2400) üzerinde ADB `screencap` ile alınmıştır.
Kaynak uygulama, `3bd582bc640d5378d0b2527bed62538bb895edde` kaynak commit’inden üretilmiş ve SHA-256 değeri doğrulanmış Android release APK’dır:

`673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26`

Bu klasördeki görüntüler emülatör yakalamasıdır. Fiziksel iPhone 17 Pro / Expo Go kabul görüntüleri `docs/screenshots/` altındadır ve bu setin yerine geçmez.

## Yakalama yöntemi

- Gerçek uygulama, emülatör ve ADB ile çalıştırıldı.
- Görüntüler özgün, kayıpsız PNG dosyalarıdır; cihaz maketi, sahte arayüz veya sonradan eklenmiş süsleme yoktur.
- Açık tema kullanıldı. Uygulama içi ekranlarda release temasının saydam durum çubuğu nedeniyle saat/pil simgeleri düşük kontrastlı kalabilir.
- QR ekranı emülatör sanal kamera önizlemesidir. Başarılı QR eşleşmesi veya fiziksel kamera testi iddia edilmez.
- Mevcut emülatör kayıtları silinmedi. Eğitim amaçlı saha senaryoları uygulamadaki gerçek kayıtlardan görüntülendi.
- Arıza kayıtlarında müdahale fotoğrafı bulunmadığı için 8. görüntü fotoğrafsız gerçek arıza detayıdır. Fotoğraf kanıtı üretilmedi.
- PDF raporları uygulama içinden üretildi, yerel İndirilenler klasörüne kaydedildi ve emülatördeki PDF görüntüleyicide açıldı.

Yerel demo girişi eğitim amaçlıdır; üretim kimlik doğrulaması değildir.

## Dosyalar

| Dosya | Özellik | Açıklama |
| --- | --- | --- |
| `01-login.png` | Giriş | Eğitim amaçlı yerel demo giriş ekranı |
| `02-dashboard.png` | Dashboard | Operasyon özeti, gecikmiş ve yaklaşan bakım kartları |
| `03-qr-scanner.png` | QR tarayıcı | Kamera önizlemesi ve tarama yönergesi; eşleşme gösterilmez |
| `04-device-inventory.png` | Cihaz envanteri | SW-LAB-01, AP-LAB-01 ve RTR-LAB-01 listesi |
| `05-switch-detail-port-vlan.png` | Switch detayı ve Port/VLAN | SW-LAB-01 bilgileri ile Port 1 VLAN/mod/uç nokta kaydı |
| `06-troubleshooting-questions.png` | Dallanmalı kontrol | Portta bağlantı yok akışında Kontrol 2 sorusu |
| `07-troubleshooting-result.png` | Kontrol sonucu | Olası neden / doğrulama önerisi diliyle sonuç, not ve özet |
| `08-fault-detail.png` | Arıza detayı | Açık SW-LAB-01 kaydı, müdahale notu ve kontrol cevapları; fotoğraf yok |
| `09-maintenance-checklist.png` | Bakım kontrol listesi | SW-LAB-01 bakım formunda işaretlenmiş kontrol maddeleri |
| `10-device-history.png` | Cihaz geçmişi | SW-LAB-01 arıza ve bakım zaman çizelgesi |
| `11-maintenance-upcoming.png` | Yaklaşan bakım filtresi | Sonraki bakım tarihi gelmemiş kayıt |
| `11-maintenance-overdue.png` | Gecikmiş bakım filtresi | Sonraki bakım tarihi geçmiş AP-LAB-01 kaydı |
| `12-fault-pdf-report.png` | Arıza PDF raporu | Uygulamanın ürettiği Ağ Arıza Müdahale Raporu |
| `13-maintenance-pdf-report.png` | Bakım PDF raporu | Uygulamanın ürettiği Periyodik Bakım Raporu |

## Görsel inceleme notları

- Kaydırılabilir ekranlarda listenin devamı ekran dışında kalabilir; bu, uygulama kaydırma davranışıdır.
- PDF görüntülerinde Android PDF görüntüleyici araç çubuğu görünür.
- Görüntülerde parola, kişisel hesap veya üretim ağı kimlik bilgisi yoktur.
