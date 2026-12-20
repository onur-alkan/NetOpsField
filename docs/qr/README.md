# Demo QR örnekleri

Bu görseller, uygulamadaki üç laboratuvar cihazı için hazırlanmıştır. Yükler `src/data/demoDevices.js` ile aynıdır.

Uygulama, taranan metnin başındaki ve sonundaki boşlukları kırpar; ardından `qrCode` alanı ile tam eşleşme arar.

| Dosya | Cihaz | QR içeriği |
| --- | --- | --- |
| [NETOPS-SW-LAB-01.png](NETOPS-SW-LAB-01.png) | SW-LAB-01 | `NETOPS:SW-LAB-01` |
| [NETOPS-AP-LAB-01.png](NETOPS-AP-LAB-01.png) | AP-LAB-01 | `NETOPS:AP-LAB-01` |
| [NETOPS-RTR-LAB-01.png](NETOPS-RTR-LAB-01.png) | RTR-LAB-01 | `NETOPS:RTR-LAB-01` |

<p>
  <img src="NETOPS-SW-LAB-01.png" alt="SW-LAB-01 QR" width="180">
  <img src="NETOPS-AP-LAB-01.png" alt="AP-LAB-01 QR" width="180">
  <img src="NETOPS-RTR-LAB-01.png" alt="RTR-LAB-01 QR" width="180">
</p>

## Doğrulama

Bu üç PNG, proje bağımlılıkları değiştirilmeden üretildi ve OpenCV `QRCodeDetector` ile çözüldü. Çözülen metinler yukarıdaki yüklerle birebir eşleşti.

Bu yazılım çözümü, fiziksel telefon kamerasının her ortamda aynı sonucu vereceğini kanıtlamaz. Gösterimde fiziksel cihaz veya uyumlu kamera kullanın.

## Kullanım

1. Görseli başka bir ekranda veya basılı kâğıtta açın.
2. NetOps Field içinde **QR ile Cihaz Tara** seçin.
3. İlgili cihaz detayının açıldığını kontrol edin.

Bilinmeyen bir içerik taranırsa uygulama cihaz bulamaz ve yeniden tarama sunar. Bu uyarı için kamuya açık ekran görüntüsü yoktur.
