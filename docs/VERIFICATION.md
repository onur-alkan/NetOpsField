# Doğrulama sınırları

Bu sayfa, kamuya açık sunumda hangi kanıtın neyi gösterdiğini ayırır. Bir maddenin listelenmesi, o maddenin bu depo hazırlığı sırasında yeniden cihazda çalıştırıldığı anlamına gelmez.

Uygulama kaynağı: `3bd582bc640d5378d0b2527bed62538bb895edde`

## Otomatik doğrulama

| Kontrol | Durum |
| --- | --- |
| 82 otomatik test | Bu hazırlık sırasında yeniden çalıştırıldı; 82 başarılı, 0 başarısız |
| 348 assertion | 295 çalışma zamanı sayacı + 53 kaynak çağrı sayımı |
| QR örneklerinin yazılımla çözülmesi | Üç PNG, OpenCV ile ilgili demo yüküne çözüldü |

Otomatik testler native kabul testi değildir.

## Emülatör görsel kanıtı

[screenshots-academic/](screenshots-academic/README.md) içindeki görüntüler Android Emulator `Pixel_8` üzerinde alınmıştır. Kaynak APK kimliği:

- boyut `105014927` bayt
- SHA-256 `673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26`

Bu görseller seçili ekran örnekleridir. Tam uçtan uca tek senaryo kaydı değildir. QR ekranı sanal kamera önizlemesidir; başarılı eşleşme göstermez.

## Fiziksel iPhone görsel kanıtı

[screenshots/](screenshots/README.md) içindeki görüntüler fiziksel iPhone 17 Pro üzerinde Expo Go ile alınmıştır. Expo Go sistem öğeleri görünebilir.

Bu galeri bağımsız iOS IPA kurulumu kanıtı değildir.

## Kullanıcı bildirimine dayanan maddeler

Aşağıdakiler kullanıcı bildirimi olarak ele alınır; bu depoda bağımsız video veya yeniden çalıştırılmış cihaz tutanağı olarak sunulmaz:

- iOS kamera yaşam döngüsü 8/8 sonucu
- Müdahale fotoğrafının eklenmesi ve kalıcılığı
- Bazı iOS not güncelleme, silme ve Vazgeç denemeleri
- İlk iPhone oturumunda bilinmeyen QR uyarısının görülmesi

Bilinmeyen QR uyarısı ve müdahale fotoğrafı için kamuya açık görsel yoktur.

## Bu hazırlıkta yeniden doğrulanan APK kimliği

Yerel yedek APK okunarak doğrulandı:

- boyut `105014927` bayt
- SHA-256 `673711526729F418C0C2403E5D62629388057CD904DB74F9D3A98A132BB06D26`
- `apksigner`: v2 doğrulandı, v1/v3 yok
- sertifika: `CN=Android Debug`

APK depoya eklenmez. Debug imza akademik / cihaz testi içindir.

## Doğrulanmamış veya tamamlanmamış maddeler

Aşağıdakiler doğrulanmış kabul edilmez:

- Bağımsız iOS IPA üretimi ve kurulumu
- Gerçek iOS bildirim teslimatı
- Nihai Android APK’nın tam cihaz regresyonu
- Expo Doctor 20/20; kayıtlı sonuç 19/20’dir ve bağımlılık hizalaması ertelenmiştir
- Demo cihazların gerçek üretim ağına bağlı olduğu
- Canlı ağ ölçümü veya otomatik teşhis doğruluğu

## Expo Doctor

Kayıtlı sonuç 19/20’dir. Başarısız kontrol, kurulu Expo SDK ile paket sürümlerinin birebir eşleşmesidir. Bu sunum çalışması bağımlılık güncellemesi yapmaz.

## Akademik teslim raporu

Akademik teslim raporu ve öğrenci numarası bu depoda yayımlanmaz. Kamuya açık belgeler, raporun yerine geçen sadeleştirilmiş proje sunumudur.
