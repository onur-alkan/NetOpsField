/**
 * Renders A4-width inspection shots and high-resolution PNG previews.
 * Uses Microsoft Edge headless and crops away browser chrome.
 * Documentation only.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const OUT = dirname(fileURLToPath(import.meta.url));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const TMP = join(tmpdir(), 'netopsfield-diagram-previews');
mkdirSync(TMP, { recursive: true });

const FIGURES = [
  '01-is-akisi',
  '02-katmanli-mimari',
  '03-sqlite-er',
  '04-port-baglanti-karar-agaci',
  '05-bakim-bildirim-yasam-dongusu',
  '06-qr-kamera-yasam-dongusu',
];

function svgSize(name) {
  const svg = readFileSync(join(OUT, `${name}.svg`), 'utf8');
  const match = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  return { width: Number(match[1]), height: Number(match[2]) };
}

function writePreviewHtml(fileName, svgUrl, cssWidth) {
  writeFileSync(
    fileName,
    `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <style>
    html, body { margin: 0; background: #fff; overflow: hidden; }
    img { display: block; width: ${cssWidth}; height: auto; }
  </style>
</head>
<body>
  <img src="${svgUrl}" alt="" />
</body>
</html>
`,
    'utf8'
  );
}

function screenshot(htmlPath, pngPath, width, height) {
  const url = `file:///${htmlPath.replace(/\\/g, '/')}`;
  execFileSync(
    EDGE,
    [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      `--window-size=${width + 80},${height + 80}`,
      `--screenshot=${pngPath}`,
      url,
    ],
    { stdio: 'ignore' }
  );
}

function cropPng(source, target, width, height) {
  const ps = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${source.replace(/\\/g, '\\\\')}')
$dst = New-Object System.Drawing.Bitmap ${width}, ${height}
$g = [System.Drawing.Graphics]::FromImage($dst)
$g.DrawImage($src, 0, 0, (New-Object System.Drawing.Rectangle 0, 0, ${width}, ${height}), [System.Drawing.GraphicsUnit]::Pixel)
$dst.Save('${target.replace(/\\/g, '\\\\')}', [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $dst.Dispose(); $src.Dispose()
`;
  execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' });
}

if (!existsSync(EDGE)) {
  throw new Error('Microsoft Edge was not found.');
}

for (const name of FIGURES) {
  const { width, height } = svgSize(name);
  const hiW = 1831;
  const hiH = Math.round((height / width) * hiW);
  const a4W = 586;
  const a4H = Math.round((height / width) * a4W);
  const svgUrl = `file:///C:/Projects/NetOpsField/docs/diagrams/${name}.svg`;

  const hiHtml = join(TMP, `${name}-hires.html`);
  const a4Html = join(TMP, `${name}-a4.html`);
  const hiRaw = join(TMP, `${name}-hires-raw.png`);
  const a4Raw = join(TMP, `${name}-a4-raw.png`);

  writePreviewHtml(hiHtml, svgUrl, `${hiW}px`);
  writePreviewHtml(a4Html, svgUrl, `${a4W}px`);
  screenshot(hiHtml, hiRaw, hiW, hiH);
  screenshot(a4Html, a4Raw, a4W, a4H);
  cropPng(hiRaw, join(OUT, `${name}.png`), hiW, hiH);
  cropPng(a4Raw, join(TMP, `a4-${name}.png`), a4W, a4H);
  unlinkSync(hiRaw);
  unlinkSync(a4Raw);
  console.log(`${name}: hires ${hiW}x${hiH}, a4 ${a4W}x${a4H}`);
}

console.log('A4 inspection shots:', TMP);
