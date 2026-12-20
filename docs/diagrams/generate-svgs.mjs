/**
 * Reproducible SVG generator for NetOps Field academic diagrams.
 * Documentation only. Does not modify application source.
 *
 * Print target: 15.5 cm content width.
 * Canvas width 860 with 18 px type yields about 9.2 pt when printed.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));
const W = 860;

const C = {
  navy: '#0F2744',
  blue: '#1D4ED8',
  soft: '#E8F0FE',
  fill: '#F8FAFC',
  white: '#FFFFFF',
  text: '#0F172A',
};

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgDoc(width, height, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <rect width="${width}" height="${height}" fill="${C.white}"/>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${C.navy}"/>
    </marker>
  </defs>
  <style>
    .t { font: 700 18px Arial, Helvetica, sans-serif; fill: ${C.navy}; }
    .b { font: 400 18px Arial, Helvetica, sans-serif; fill: ${C.text}; }
    .l { font: 700 18px Arial, Helvetica, sans-serif; fill: ${C.blue}; }
    .h { font: 700 18px Arial, Helvetica, sans-serif; fill: ${C.white}; }
    .k { font: 700 18px Arial, Helvetica, sans-serif; fill: ${C.navy}; }
    .d { font: 400 18px Arial, Helvetica, sans-serif; fill: ${C.text}; }
  </style>
  ${body}
</svg>
`;
}

function box(x, y, w, h, lines, fill = C.fill) {
  const start = y + h / 2 - ((lines.length - 1) * 22) / 2 + 6;
  const text = lines
    .map((line, i) => {
      const cls = i === 0 ? 't' : 'b';
      return `<text class="${cls}" x="${x + w / 2}" y="${start + i * 22}" text-anchor="middle">${esc(line)}</text>`;
    })
    .join('\n');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${C.navy}" stroke-width="1.6"/>\n${text}`;
}

function diamond(cx, cy, w, h, lines) {
  const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
  const start = cy - ((lines.length - 1) * 20) / 2 + 6;
  const text = lines
    .map((line, i) => `<text class="b" x="${cx}" y="${start + i * 20}" text-anchor="middle">${esc(line)}</text>`)
    .join('\n');
  return `<polygon points="${pts}" fill="${C.soft}" stroke="${C.navy}" stroke-width="1.6"/>\n${text}`;
}

function line(x1, y1, x2, y2) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.navy}" stroke-width="1.7" marker-end="url(#arrow)"/>`;
}

function poly(points) {
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
  return `<path d="${d}" fill="none" stroke="${C.navy}" stroke-width="1.7" marker-end="url(#arrow)"/>`;
}

function dashPoly(points) {
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
  return `<path d="${d}" fill="none" stroke="${C.navy}" stroke-width="1.7" stroke-dasharray="7 5" marker-end="url(#arrow)"/>`;
}

function label(x, y, text) {
  return `<text class="l" x="${x}" y="${y}" text-anchor="middle">${esc(text)}</text>`;
}

function write(name, content) {
  writeFileSync(join(OUT, name), content, 'utf8');
}

function diagramWorkflow() {
  const H = 1220;
  let b = '';

  b += box(300, 28, 260, 50, ['Yerel demo giriş']);
  b += line(430, 78, 430, 112);
  b += label(478, 102, 'başarılı');
  b += box(300, 112, 260, 50, ['Dashboard']);
  b += box(620, 112, 216, 50, ['Çıkış Yap']);
  b += line(560, 137, 620, 137);
  b += label(590, 104, 'isteğe bağlı');
  b += poly([[836, 137], [848, 137], [848, 12], [430, 12], [430, 28]]);
  b += label(640, 28, 'veriler silinmez');

  b += box(16, 112, 250, 56, ['Dashboard odaklanınca', 'yenilenir']);
  b += line(300, 137, 266, 137);
  b += label(282, 104, 'odak');

  b += box(16, 248, 188, 56, ['Arıza kayıtları']);
  b += box(228, 248, 176, 56, ['QR Tara']);
  b += box(428, 248, 176, 56, ['Cihaz listesi']);
  b += box(648, 248, 196, 56, ['Bakım listesi']);
  b += poly([[430, 162], [430, 220], [110, 220], [110, 248]]);
  b += poly([[430, 220], [316, 220], [316, 248]]);
  b += poly([[430, 220], [516, 220], [516, 248]]);
  b += poly([[430, 220], [746, 220], [746, 248]]);

  b += box(250, 380, 360, 64, ['Cihaz detayı', 'Port / VLAN bilgisi']);
  b += poly([[316, 304], [316, 356], [430, 356], [430, 380]]);
  b += poly([[516, 304], [516, 356], [430, 356]]);
  b += label(372, 328, 'eşleşirse');
  b += poly([[348, 304], [348, 328], [300, 328], [300, 304]]);
  b += label(228, 322, 'eşleşmezse');

  b += box(16, 508, 240, 56, ['Arıza türü ve kontrol']);
  b += box(540, 508, 230, 56, ['Bakım formu']);
  b += poly([[430, 444], [430, 480], [136, 480], [136, 508]]);
  b += poly([[430, 480], [655, 480], [655, 508]]);
  b += label(200, 472, 'arıza');
  b += label(600, 472, 'bakım');

  b += box(16, 596, 240, 64, ['Sonuç, fotoğraf', 'SQLite arıza kaydı']);
  b += box(540, 596, 230, 64, ['SQLite bakım', 've hatırlatma']);
  b += line(136, 564, 136, 596);
  b += line(655, 564, 655, 596);

  b += box(250, 700, 360, 56, ['Cihaz detayına dönüş']);
  b += poly([[136, 660], [136, 728], [250, 728]]);
  b += poly([[655, 660], [655, 728], [610, 728]]);

  b += box(270, 800, 320, 56, ['Cihaz geçmişi']);
  b += poly([[610, 412], [800, 412], [800, 828], [590, 828]]);
  b += label(720, 404, 'geçmiş');
  b += dashPoly([[136, 660], [136, 784], [330, 784], [330, 800]]);
  b += dashPoly([[655, 660], [655, 784], [530, 784], [530, 800]]);
  b += label(220, 772, 'kayıt görünür');
  b += label(728, 772, 'kayıt görünür');

  b += box(16, 920, 240, 56, ['Arıza detayı']);
  b += box(540, 920, 230, 56, ['Bakım detayı']);
  b += poly([[110, 304], [8, 304], [8, 948], [16, 948]]);
  b += poly([[746, 304], [848, 304], [848, 948], [770, 948]]);
  b += poly([[270, 828], [136, 828], [136, 920]]);
  b += poly([[590, 828], [655, 828], [655, 920]]);

  b += box(16, 1024, 240, 56, ['PDF arıza raporu']);
  b += box(540, 1024, 230, 56, ['PDF bakım raporu']);
  b += line(136, 976, 136, 1024);
  b += line(655, 976, 655, 1024);

  write('01-is-akisi.svg', svgDoc(W, H, b));
}

function diagramArchitecture() {
  const H = 780;
  let b = '';

  b += box(230, 24, 400, 56, ['Ekranlar ve AppNavigator']);

  b += box(20, 180, 230, 96, ['JavaScript katalog', 've kurallar']);
  b += box(320, 180, 230, 96, ['Repository katmanı', 'fault / maintenance', 'dashboard']);
  b += box(610, 180, 230, 96, ['Servisler', 'photoStorage, reminder', 'notification, report']);

  b += poly([[330, 80], [135, 80], [135, 180]]);
  b += label(200, 72, 'okur');
  b += line(430, 80, 435, 180);
  b += label(500, 140, 'okur/yazar');
  b += poly([[530, 80], [725, 80], [725, 180]]);
  b += label(660, 72, 'çağırır');

  b += line(320, 228, 250, 228);
  b += label(285, 292, 'cihaz adı');

  b += line(610, 228, 550, 228);
  b += label(580, 292, 'hatırlatma');

  b += box(320, 380, 230, 88, ['SQLite', 'kayıt ve fotoğraf URI']);
  b += box(610, 380, 230, 88, ['Dosya sistemi', 'görüntü dosyaları']);
  b += line(435, 276, 435, 380);
  b += label(500, 336, 'okur / yazar');
  b += line(725, 276, 725, 380);
  b += label(778, 336, 'dosya');
  b += line(550, 424, 610, 424);
  b += label(580, 412, 'URI');

  b += box(20, 560, 820, 64, ['İşletim sistemi: yerel bildirim ve PDF paylaşımı']);
  b += poly([[725, 276], [848, 276], [848, 532], [430, 532], [430, 560]]);
  b += label(760, 524, 'bildirim / PDF');

  write('02-katmanli-mimari.svg', svgDoc(W, H, b));
}

function table(x, y, w, title, rows) {
  const rowH = 26;
  const h = 42 + rows.length * rowH + 10;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C.white}" stroke="${C.navy}" stroke-width="1.6"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="36" fill="${C.navy}"/>`;
  s += `<text class="h" x="${x + 12}" y="${y + 25}">${esc(title)}</text>`;
  rows.forEach((row, i) => {
    const cls = row.startsWith('PK') || row.startsWith('FK') ? 'k' : 'd';
    s += `<text class="${cls}" x="${x + 12}" y="${y + 62 + i * rowH}">${esc(row)}</text>`;
  });
  return { svg: s, h };
}

function diagramEr() {
  const H = 1120;
  let b = '';

  const faults = table(20, 20, 360, 'faults', [
    'PK id INTEGER',
    'device_id TEXT',
    'fault_type_id TEXT',
    'fault_type_title TEXT',
    'result_id TEXT',
    'result_title TEXT',
    'result_description TEXT',
    'recommendation TEXT',
    'intervention_note TEXT',
    'status TEXT',
    'started_at TEXT',
    'completed_at TEXT',
  ]);
  const answers = table(500, 20, 340, 'fault_answers', [
    'PK id INTEGER',
    'FK fault_id INTEGER',
    'step_id TEXT',
    'question TEXT',
    'answer TEXT',
    'sequence_no INTEGER',
  ]);
  const photos = table(20, 486, 360, 'photos', [
    'PK id INTEGER',
    'device_id TEXT',
    'FK fault_id INTEGER',
    'uri TEXT',
    'created_at TEXT',
  ]);
  const logs = table(20, 700, 360, 'maintenance_logs', [
    'PK id INTEGER',
    'device_id TEXT',
    'completed_at TEXT',
    'next_due_at TEXT',
    'notes TEXT',
    'notification_id TEXT',
  ]);
  const checks = table(500, 700, 340, 'maintenance_checks', [
    'PK id INTEGER',
    'FK maintenance_id INTEGER',
    'item_key TEXT',
    'item_label TEXT',
    'is_completed INTEGER',
    'sequence_no INTEGER',
  ]);

  b += faults.svg + answers.svg + photos.svg + logs.svg + checks.svg;

  b += line(380, 150, 500, 150);
  b += label(400, 138, '1');
  b += label(468, 138, '0..N');
  b += label(440, 178, 'CASCADE');

  b += line(200, 384, 200, 486);
  b += label(228, 414, '1');
  b += label(248, 474, '0..N');
  b += label(310, 444, 'CASCADE');

  b += line(380, 790, 500, 790);
  b += label(400, 778, '1');
  b += label(468, 778, '0..N');
  b += label(440, 818, 'CASCADE');

  b += box(500, 486, 340, 120, [
    'device_id metin anahtardır.',
    'devices / ports tablosu yoktur.',
  ]);

  write('03-sqlite-er.svg', svgDoc(W, H, b));
}

function diagramTree() {
  const H = 900;
  let b = '';

  b += diamond(430, 70, 420, 92, ['p1', 'Ethernet kablosu bağlı mı?']);
  b += box(20, 176, 280, 64, ['p-cable', 'Kablo bağlantısı kontrolü'], C.white);
  b += diamond(640, 210, 360, 88, ['p2', 'Link LED yanıyor mu?']);
  b += poly([[220, 70], [160, 70], [160, 176]]);
  b += label(188, 62, 'Hayır');
  b += poly([[640, 70], [640, 166]]);
  b += label(688, 120, 'Evet');

  b += diamond(220, 360, 300, 92, ['p3', 'Alternatif kablo', 'denendi mi?']);
  b += diamond(640, 380, 380, 100, ['p5', 'VLAN / uplink bilgileri', 'kontrol edildi mi?']);
  b += poly([[460, 210], [460, 292], [220, 292], [220, 314]]);
  b += label(330, 284, 'Hayır');
  b += line(640, 254, 640, 330);
  b += label(678, 300, 'Evet');

  b += box(20, 500, 250, 64, ['p-alt-cable', 'Alternatif kablo denemesi'], C.white);
  b += diamond(310, 640, 360, 140, ['p4', 'Alternatif portta', 'bağlantı sağlandı mı?']);
  b += poly([[70, 360], [8, 360], [8, 532], [20, 532]]);
  b += label(42, 404, 'Hayır');
  b += poly([[220, 406], [220, 470], [310, 470], [310, 570]]);
  b += label(252, 462, 'Evet');

  b += box(20, 800, 320, 64, ['p-port-fault', 'Fiziksel port sorunu olasılığı'], C.white);
  b += poly([[310, 710], [310, 750], [180, 750], [180, 800]]);
  b += label(250, 742, 'Evet');

  b += poly([[490, 640], [530, 640], [530, 468], [424, 468], [424, 380], [450, 380]]);
  b += label(496, 548, 'Hayır');

  b += box(500, 700, 170, 80, ['p-further', 'İleri teknik', 'inceleme'], C.white);
  b += box(690, 700, 160, 80, ['p-vlan', 'VLAN / uplink', 'doğrulaması'], C.white);
  b += poly([[640, 430], [585, 430], [585, 700]]);
  b += label(620, 560, 'Evet');
  b += poly([[830, 380], [848, 380], [848, 660], [770, 660], [770, 700]]);
  b += label(800, 412, 'Hayır');

  write('04-port-baglanti-karar-agaci.svg', svgDoc(W, H, b));
}

function diagramMaintenance() {
  const H = 1220;
  let b = '';

  b += box(280, 16, 300, 44, ['Bakım formu']);
  b += line(430, 60, 430, 84);
  b += diamond(430, 124, 250, 68, ['Tarih geçerli mi?']);
  b += box(28, 104, 200, 44, ['Formda kalır']);
  b += line(305, 124, 228, 124);
  b += label(266, 116, 'Hayır');
  b += poly([[128, 104], [128, 38], [280, 38]]);

  b += line(430, 158, 430, 182);
  b += label(468, 176, 'Evet');
  b += box(280, 182, 300, 44, ['saveMaintenance']);
  b += diamond(430, 278, 250, 68, ['Kayıt başarılı mı?']);
  b += line(430, 226, 430, 244);
  b += box(28, 258, 200, 44, ['Hata, kayıt yok']);
  b += line(305, 278, 228, 278);
  b += label(266, 270, 'Hayır');
  b += poly([[128, 302], [128, 326], [12, 326], [12, 38], [280, 38]]);

  b += line(430, 312, 430, 336);
  b += label(468, 328, 'Evet');
  b += box(240, 336, 380, 48, ['Cihaz kapsamlı uzlaştırma']);
  b += diamond(430, 436, 270, 68, ['Uzlaştırma başarılı mı?']);
  b += line(430, 384, 430, 402);
  b += box(28, 412, 230, 56, ['Bakım kaydı korunur', 'yeni hatırlatma yok']);
  b += line(295, 436, 258, 436);
  b += label(276, 404, 'Hayır');

  b += line(430, 470, 430, 494);
  b += label(468, 486, 'Evet');
  b += diamond(430, 534, 250, 68, ['next_due_at var mı?']);
  b += box(630, 506, 210, 56, ['Bakım kaydı korunur', 'yeni hatırlatma yok']);
  b += line(555, 534, 630, 534);
  b += label(592, 526, 'Hayır');

  b += line(430, 568, 430, 592);
  b += label(468, 584, 'Evet');
  b += diamond(430, 632, 250, 68, ['Bildirim izni var mı?']);
  b += box(28, 608, 230, 56, ['Bakım kaydı korunur', 'yeni hatırlatma yok']);
  b += line(305, 632, 258, 632);
  b += label(282, 600, 'Hayır');

  b += line(430, 666, 430, 690);
  b += label(468, 682, 'Evet');
  b += box(250, 690, 360, 56, ['getReminderDate', '1 gün önce veya vade 09:00']);
  b += diamond(430, 798, 230, 68, ['Zaman bulundu mu?']);
  b += line(430, 746, 430, 764);
  b += box(28, 774, 230, 56, ['Bakım kaydı korunur', 'yeni hatırlatma yok']);
  b += line(315, 798, 258, 798);
  b += label(286, 766, 'Hayır');

  b += line(430, 832, 430, 856);
  b += label(468, 848, 'Evet');
  b += box(280, 856, 300, 44, ['Bildirimi planla']);
  b += diamond(430, 952, 250, 68, ['Planlama başarılı mı?']);
  b += line(430, 900, 430, 918);
  b += box(28, 928, 230, 56, ['Bakım kaydı korunur', 'yeni hatırlatma yok']);
  b += line(305, 952, 258, 952);
  b += label(282, 920, 'Hayır');

  b += line(430, 986, 430, 1014);
  b += label(468, 1002, 'Evet');
  b += diamond(430, 1050, 320, 72, ['notification_id yazıldı mı?']);
  b += box(640, 1022, 200, 56, ['Telafi iptali denenir', 'garanti edilmez']);
  b += line(590, 1050, 640, 1050);
  b += label(615, 1018, 'Hayır');

  b += box(250, 1136, 360, 48, ['Cihaz detayına dönüş']);
  b += line(430, 1086, 430, 1136);
  b += poly([[28, 440], [12, 440], [12, 1160], [250, 1160]]);
  b += poly([[28, 636], [12, 636]]);
  b += poly([[28, 802], [12, 802]]);
  b += poly([[28, 956], [12, 956]]);
  b += poly([[840, 534], [848, 534], [848, 1160], [610, 1160]]);
  b += poly([[840, 1050], [848, 1050]]);

  write('05-bakim-bildirim-yasam-dongusu.svg', svgDoc(W, H, b));
}

function diagramQr() {
  const H = 1240;
  let b = '';

  b += box(300, 16, 280, 44, ['QR Tara açılır']);
  b += line(440, 60, 440, 84);
  b += diamond(440, 124, 240, 68, ['İzin var mı?']);
  b += box(88, 102, 176, 44, ['İzin iste / ayar']);
  b += line(320, 124, 264, 124);
  b += label(292, 116, 'Hayır');
  b += poly([[176, 146], [176, 168], [72, 168], [72, 38], [300, 38]]);

  b += line(440, 158, 440, 182);
  b += label(478, 176, 'Evet');
  b += diamond(440, 222, 250, 68, ['Ekran odaklı mı?']);
  b += box(630, 190, 196, 60, ['Blur: scanLock', 'true, kamera yok']);
  b += line(565, 222, 630, 222);
  b += label(598, 214, 'Hayır');

  b += line(440, 256, 440, 280);
  b += label(478, 272, 'Evet');
  b += diamond(440, 320, 270, 68, ['AppState active mi?']);
  b += box(630, 292, 196, 60, ['Arka plan:', 'kamera sökülür']);
  b += line(575, 320, 630, 320);
  b += label(602, 312, 'Hayır');

  b += line(440, 354, 440, 378);
  b += label(478, 370, 'Evet');
  b += box(270, 378, 340, 52, ['CameraView bağlanır', 'izin + odak + active']);
  b += diamond(440, 486, 270, 68, ['Tarama işlenebilir mi?']);
  b += line(440, 430, 440, 452);
  b += box(64, 464, 216, 52, ['Yok sayılır', 'kamera koşulu aynı']);
  b += line(305, 486, 280, 486);
  b += label(318, 452, 'Hayır');

  b += line(440, 520, 440, 544);
  b += label(478, 536, 'Evet');
  b += box(270, 544, 340, 44, ['Kilitlenir ve QR eşlenir']);
  b += diamond(440, 644, 250, 68, ['Cihaz bulundu mu?']);
  b += line(440, 588, 440, 610);
  b += box(88, 620, 176, 56, ['Bulunamadı', 'Tekrar Tara']);
  b += line(315, 644, 264, 644);
  b += label(290, 636, 'Hayır');
  b += box(630, 622, 196, 44, ['DeviceDetail']);
  b += line(565, 644, 630, 644);
  b += label(598, 636, 'Evet');

  b += poly([[176, 676], [40, 676], [40, 404], [270, 404]]);
  b += label(118, 700, 'odaklıysa kilit açılır');

  b += box(250, 740, 380, 52, ['Odak temizliği: scanLock = true']);
  b += poly([[728, 666], [728, 716], [440, 716], [440, 740]]);
  b += poly([[826, 220], [842, 220], [842, 766], [630, 766]]);
  b += label(800, 176, 'blur');

  b += box(250, 828, 380, 60, ['Odak kazanımı: kilit, scanned', 've notFound sıfırlanır']);
  b += line(440, 792, 440, 828);
  b += poly([[250, 858], [24, 858], [24, 222], [315, 222]]);
  b += label(150, 850, 'odak kazanımı');

  b += box(250, 928, 380, 60, ['Active dönüşü: kilit değişmez', 'izin ve odak yeniden bakılır']);
  b += poly([[728, 352], [728, 368], [854, 368], [854, 958], [630, 958]]);
  b += label(790, 400, 'arka plan');
  b += poly([[250, 958], [56, 958], [56, 196], [374, 196], [374, 141]]);
  b += label(160, 950, 'active dönüşü');

  write('06-qr-kamera-yasam-dongusu.svg', svgDoc(W, H, b));
}

diagramWorkflow();
diagramArchitecture();
diagramEr();
diagramTree();
diagramMaintenance();
diagramQr();
console.log('SVG diagrams written to', OUT);
