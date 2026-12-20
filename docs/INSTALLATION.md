# Kurulum ve çalıştırma

Bu yönergeler, dondurulmuş uygulama kaynağını değiştirmeden yerel çalıştırma içindir.

Metro / Expo Go geliştirme ile bağımsız Android APK kullanımı ayrıdır.

## Depoyu klonlama

```bash
git clone https://github.com/onur-alkan/NetOpsField.git
cd NetOpsField
```

## Gereksinimler

- Node.js 24.x önerilir. Otomatik testler Node.js 24.19.0 ile doğrulanmıştır.
- npm
- Expo Go veya Android emülatör / fiziksel cihaz
- Git

Bağımlılıkları değiştirmeyin. `package-lock.json` kilitli sürümleri kullanır.

## Metro / Expo Go geliştirme kurulumu

Depo kökünde:

```bash
npm ci
npx expo start
```

`npm ci`, `package-lock.json` dosyasındaki sürümleri kurar.

1. `npx expo start` çalıştırın. Bu komut Metro paketleyicisini başlatır.
2. Expo Go ile terminaldeki QR kodunu tarayın veya emülatörü açın.
3. Eğitim demosu hesabıyla giriş yapın.

Bu geliştirme yolunda `__DEV__` açıktır. Boş bir veritabanına eğitim amaçlı arıza ve bakım kayıtları eklenebilir.

## Bağımsız Android APK

Akademik Android ön sürümü yayımlanmıştır:

- Ön sürüm sayfası: [v1.0.0-rc.1](https://github.com/onur-alkan/NetOpsField/releases/tag/v1.0.0-rc.1)
- Doğrudan APK: [NetOpsField-1.0.0-3bd582b-release.apk](https://github.com/onur-alkan/NetOpsField/releases/download/v1.0.0-rc.1/NetOpsField-1.0.0-3bd582b-release.apk)

1. APK’yı doğrudan bağlantıdan veya ön sürüm sayfasından indirin.
2. Boyutun `105014927` bayt, SHA-256 değerinin `673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26` olduğunu denetleyin.
3. APK’yı Android cihaza kurun ve uygulamayı doğrudan açın.

APK Android Debug imzalıdır. Akademik gösterim ve cihaz testi içindir; Google Play üretim paketi değildir. Bilinmeyen kaynak kurulumu cihaz ayarlarından ayrıca gerekebilir.

Uygulama kaynağı `3bd582bc640d5378d0b2527bed62538bb895edde` commit’idir. Ön sürüm etiketi `v1.0.0-rc.1`, belge commit’i `b49ea5c33426730684bc0bb7a00922d36bfffdb7` üzerindedir.

Bağımsız APK Metro veya Expo Go gerektirmez. Taze bir Android release APK üç statik demo cihazı (`SW-LAB-01`, `AP-LAB-01`, `RTR-LAB-01`) içerir; başlangıçta arıza veya bakım kaydı yoktur. Demo operasyon kayıtlarının eklenmesi `__DEV__` ile sınırlıdır. Dashboard sayıları bu nedenle README’deki ekran görüntülerinden farklı olabilir.

Nihai Android APK’nın tam cihaz regresyonu tamamlanmamıştır.

## Eğitim demosu girişi

| Alan | Değer |
| --- | --- |
| Kullanıcı adı | `teknisyen` |
| Şifre | `netops123` |

Bu giriş yerel eğitim demosudur.

## Cihaz QR taraması

Uygulama içindeki **QR ile Cihaz Tara** ekranını kullanın. Demo yükleri:

- `NETOPS:SW-LAB-01`
- `NETOPS:AP-LAB-01`
- `NETOPS:RTR-LAB-01`

Hazır görseller: [qr/README.md](qr/README.md)

Emülatör sanal kamerası her ortamda gerçek QR taraması sağlamayabilir. Fiziksel kamera denemesi ayrı kabul adımıdır.

## Otomatik testler

Windows PowerShell, depo kökü:

```powershell
node --import ./tests/helpers/registerResolve.mjs --experimental-test-module-mocks --test tests/auth.guards.test.mjs tests/fault.repository.test.mjs tests/photo.uri.test.mjs tests/dashboard.date.test.mjs tests/maintenance.notifications.test.mjs tests/report.layout.test.mjs tests/qr.camera.lifecycle.test.mjs
```

Beklenen özet:

- 82 test başarılı
- 0 başarısız
- çıkış kodu `0`

Ayrıntı: [TESTING.md](TESTING.md) ve [../tests/README.md](../tests/README.md)

## Yeniden üretilebilirlik notları

- `npm ci` ve test komutu uygulama kaynağını değiştirmez.
- Operasyon veritabanı ve fotoğraflar depoya eklenmez.
- Android APK bu depoda tutulmaz; yayımlanan akademik ön sürüm kimliği [RELEASE-NOTES-v1.0.0.md](RELEASE-NOTES-v1.0.0.md) içindedir.
- Taze Android release APK üç statik demo cihazı gösterir; arıza ve bakım kayıtları başlangıçta yoktur.
- iOS için bu belgeler Expo Go kabulünü anlatır. Bağımsız IPA kurulumu doğrulanmış sayılmaz.
