# NetOps Field v1.0.0 — akademik Android ön sürümü

Bu not, GitHub ön sürümü yayımlanmadan önce hazırlanmıştır. Bu çalışma etiket, sürüm veya APK yüklemesi yapmaz.

## Özet

NetOps Field 1.0.0, QR ile laboratuvar cihazı tanıma, dallanan arıza kontrolü, bakım kaydı ve yerel PDF raporu sunan akademik Android ön sürümüdür.

## Kaynak ve paket kimliği

| Alan | Değer |
| --- | --- |
| Uygulama sürümü | 1.0.0 |
| Kaynak commit | `3bd582bc640d5378d0b2527bed62538bb895edde` |
| Paket adı | `com.onuralkan.netopsfield` |
| APK boyutu | `105014927` bayt |
| SHA-256 | `673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26` |
| İmza | Android Debug |
| İmza şeması | APK Signature Scheme v2 |

APK bu depoda tutulmaz. Yayımlanırsa dosya bütünlüğü yukarıdaki boyut ve SHA-256 ile denetlenmelidir.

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

GitHub’da yayımlanırsa bu sürüm **pre-release** olarak işaretlenmelidir. Kararlı mağaza sürümü değildir.
