# Otomatik testler

Kalıcı paket `tests/` altındadır. Ayrıntılı mimari ve sınırlar için [../tests/README.md](../tests/README.md) dosyasını kullanın. Bu sayfa kamuya açık özet ve assertion yöntemini belgeler.

## Komut

Node.js 24.19.0 ile, depo kökünde:

```powershell
node --import ./tests/helpers/registerResolve.mjs --experimental-test-module-mocks --test tests/auth.guards.test.mjs tests/fault.repository.test.mjs tests/photo.uri.test.mjs tests/dashboard.date.test.mjs tests/maintenance.notifications.test.mjs tests/report.layout.test.mjs tests/qr.camera.lifecycle.test.mjs
```

Bu depo sunumu hazırlanırken komut yeniden çalıştırıldı:

- 82 test
- 82 başarılı
- 0 başarısız
- çıkış kodu `0`

## Assertion yöntemi

Toplam **348** assertion iki kaynaktan gelir.

### 295 çalışma zamanı sayacı

İlk beş dosya çalışma sırasında `[assert-count]` satırı yazar:

| Dosya | Test | Assertion |
| --- | --- | --- |
| `auth.guards.test.mjs` | 21 | 61 |
| `fault.repository.test.mjs` | 18 | 89 |
| `photo.uri.test.mjs` | 17 | 50 |
| `dashboard.date.test.mjs` | 7 | 43 |
| `maintenance.notifications.test.mjs` | 11 | 52 |
| **Ara toplam** | **74** | **295** |

### 53 kaynak çağrı sayımı

Son iki dosya sayaç yazdırmaz. Assertion sayısı, ilgili test dosyasında `assert.*` çağrılarının sayılmasıyla elde edilir:

| Dosya | Test | Assertion |
| --- | --- | --- |
| `report.layout.test.mjs` | 5 | 35 |
| `qr.camera.lifecycle.test.mjs` | 3 | 18 |
| **Ara toplam** | **8** | **53** |

```text
82  = 74 + 8
348 = 295 + 53
```

Aynı 348 değeri yedi test dosyasındaki `assert.*` çağrılarının kaynak sayımıyla da doğrulanmıştır.

## Testlerin kapsamı

- Eğitim demosu giriş kuralları
- Onay ve çıkış diyaloğu kilitleri
- Arıza oluşturma, okuma, not güncelleme, silme
- SQLite exclusive transaction / foreign key gerilemeleri
- Fotoğraf URI sahipliği ve temizlik kararları
- Dashboard ve yerel tarih hesapları
- Bakım hatırlatma yaşam döngüsü; bildirim katmanı taklit edilir
- PDF HTML sayfalama korumaları
- QR kamera bağlama / sökme kuralları

## Testlerin kanıtlamadığı konular

Otomatik testler şunların yerine geçmez:

- Android veya iOS çalışma zamanı kabulü
- Gerçek kamera, galeri veya QR donanımı
- Gerçek işletim sistemi bildirim teslimatı
- Cihaz üzerinde PDF görüntüleyici davranışı
- APK derleme veya mağaza imzası

Bu sınırlar [VERIFICATION.md](VERIFICATION.md) içinde ayrıca listelenir.
