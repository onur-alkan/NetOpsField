# NetOps Field v1.0.0 — akademik Android ön sürümü

GitHub ön sürümü `v1.0.0-rc.1` yayımlanmıştır.

- Ön sürüm sayfası: [https://github.com/onur-alkan/NetOpsField/releases/tag/v1.0.0-rc.1](https://github.com/onur-alkan/NetOpsField/releases/tag/v1.0.0-rc.1)
- Doğrudan APK: [NetOpsField-1.0.0-3bd582b-release.apk](https://github.com/onur-alkan/NetOpsField/releases/download/v1.0.0-rc.1/NetOpsField-1.0.0-3bd582b-release.apk)

## Özet

NetOps Field 1.0.0, QR ile laboratuvar cihazı tanıma, dallanan arıza kontrolü, bakım kaydı ve yerel PDF raporu sunan akademik Android ön sürümüdür.

## Kaynak ve paket kimliği

| Alan | Değer |
| --- | --- |
| Uygulama sürümü | 1.0.0 |
| Ön sürüm etiketi | `v1.0.0-rc.1` |
| Uygulama kaynağı | `3bd582bc640d5378d0b2527bed62538bb895edde` |
| Ön sürüm etiketi commit’i | `b49ea5c33426730684bc0bb7a00922d36bfffdb7` |
| Paket adı | `com.onuralkan.netopsfield` |
| APK dosyası | `NetOpsField-1.0.0-3bd582b-release.apk` |
| APK boyutu | `105014927` bayt |
| SHA-256 | `673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26` |
| İmza | Android Debug |
| İmza şeması | APK Signature Scheme v2 |

Uygulama kaynağı `3bd582b` commit’inde dondurulmuştur. `v1.0.0-rc.1` etiketi, kamuya açık belge commit’i `b49ea5c` üzerindedir. Bu iki kimlik aynı değildir.

APK bu depoda tutulmaz. İndirilen dosyanın bütünlüğü yukarıdaki boyut ve SHA-256 ile denetlenmelidir.

## Bu sürümde bulunanlar

- Yerel eğitim demosu girişi
- Dashboard
- Cihaz listesi ve detay
- QR tarama
- Port / VLAN görünümü
- Dallanmalı arıza kontrolü
- Arıza kaydı, not düzenleme ve silme
- İsteğe bağlı arıza fotoğrafı
- Bakım kontrol listesi ve yerel hatırlatma
- Cihaz geçmişi
- PDF arıza ve bakım raporu
- SQLite çevrimdışı saklama

Taze kurulum üç demo cihazı içerir; başlangıçta arıza veya bakım kaydı yoktur.

## Kurulum notu

Debug imzalı APK, akademik gösterim ve cihaz testi içindir. Google Play üretim dağıtımı için hazırlanmış değildir. Bilinmeyen kaynak kurulumu cihaz ayarlarından ayrıca gerekebilir.

## Doğrulama özeti

- Otomatik testler: 82 başarılı, 0 başarısız
- Assertion: 348 = 295 çalışma zamanı sayacı + 53 kaynak çağrı sayımı
- Android ve iOS JavaScript dışa aktarımı daha önce başarılı kaydedilmiştir; bu, native IPA veya tam cihaz regresyonu değildir

## Açık sınırlar

- Bağımsız iOS IPA yoktur
- Gerçek iOS bildirim teslimatı doğrulanmamıştır
- Nihai Android APK tam cihaz regresyonu tamamlanmamıştır
- Expo Doctor 19/20
- Demo giriş üretim güvenliği sağlamaz
- Demo cihazlar gerçek üretim ağı değildir

## Ön sürüm işareti

`v1.0.0-rc.1` GitHub’da **pre-release** olarak yayımlanmıştır. Kararlı mağaza sürümü değildir.
