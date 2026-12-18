import { Alert } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { formatDateOnly, formatDateTime } from '../utils/dateUtils';
import { successHaptic, warningHaptic } from '../utils/haptics';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function displayValue(value, fallback = '-') {
  if (value === null || value === undefined) {
    return fallback;
  }

  const text = String(value).trim();
  return text ? text : fallback;
}

function statusLabel(status) {
  if (status === 'resolved') {
    return 'Çözüldü';
  }

  if (status === 'open') {
    return 'Açık';
  }

  return displayValue(status);
}

function buildDeviceSection(device) {
  return `
    <div class="section">
      <h2>Cihaz Bilgileri</h2>
      <table>
        <tr><th>Cihaz ID</th><td>${escapeHtml(displayValue(device?.name || device?.id))}</td></tr>
        <tr><th>Tür</th><td>${escapeHtml(displayValue(device?.type))}</td></tr>
        <tr><th>Marka / Model</th><td>${escapeHtml(
          displayValue(
            device?.brand && device?.model
              ? `${device.brand} ${device.model}`
              : null
          )
        )}</td></tr>
        <tr><th>Yönetim IP</th><td>${escapeHtml(displayValue(device?.managementIp))}</td></tr>
        <tr><th>Konum</th><td>${escapeHtml(displayValue(device?.location))}</td></tr>
        <tr><th>Rack</th><td>${escapeHtml(displayValue(device?.rack))}</td></tr>
      </table>
    </div>
  `;
}

function buildReportShell({ title, subtitle, bodyHtml, generatedAt }) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #0F172A;
      background: #ffffff;
      margin: 0;
      padding: 16px 20px 14px 20px;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      border-bottom: 3px solid #2563EB;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .brand {
      color: #2563EB;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.8px;
      margin: 0 0 6px 0;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      color: #0F172A;
    }
    .subtitle {
      margin: 6px 0 0 0;
      color: #64748B;
      font-size: 12px;
    }
    .section {
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 8px;
      background: #F8FAFC;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .section.allow-break {
      page-break-inside: auto;
      break-inside: auto;
    }
    h2 {
      margin: 0 0 6px 0;
      font-size: 14px;
      color: #1D4ED8;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      text-align: left;
      vertical-align: top;
      padding: 4px 0;
      border-bottom: 1px solid #E2E8F0;
    }
    th {
      width: 34%;
      color: #64748B;
      font-weight: 600;
    }
    td {
      color: #0F172A;
      font-weight: 500;
    }
    tr:last-child th,
    tr:last-child td {
      border-bottom: none;
    }
    .answer {
      border-top: 1px solid #E2E8F0;
      padding: 5px 0;
    }
    .answer:first-child {
      border-top: none;
      padding-top: 0;
    }
    .answer-q {
      color: #0F172A;
      font-weight: 600;
      margin-bottom: 2px;
    }
    .answer-a {
      color: #2563EB;
      font-weight: 700;
    }
    .check-row {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #E2E8F0;
      padding: 5px 0;
    }
    .check-row:last-child {
      border-bottom: none;
    }
    .check-ok {
      color: #16A34A;
      font-weight: 700;
    }
    .check-missing {
      color: #DC2626;
      font-weight: 700;
    }
    .footer {
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px solid #E2E8F0;
      color: #64748B;
      font-size: 11px;
      line-height: 1.35;
      page-break-inside: avoid;
      break-inside: avoid;
      page-break-before: avoid;
      break-before: avoid;
    }
  </style>
</head>
<body>
  <div class="header">
    <p class="brand">NETOPS FIELD</p>
    <h1>${escapeHtml(title)}</h1>
    <p class="subtitle">${escapeHtml(subtitle)}</p>
  </div>
  ${bodyHtml}
  <div class="footer">
    <div>Oluşturulma: ${escapeHtml(generatedAt)}</div>
    <div>NetOps Field tarafından oluşturuldu.</div>
  </div>
</body>
</html>`;
}

export function buildFaultReportHtml({ device, fault, answers }) {
  const generatedAt = formatDateTime(new Date().toISOString());
  const answerRows =
    answers && answers.length > 0
      ? answers
          .map(
            (item) => `
              <div class="answer">
                <div class="answer-q">${escapeHtml(item.sequence_no)}. ${escapeHtml(
                  displayValue(item.question)
                )}</div>
                <div class="answer-a">${escapeHtml(displayValue(item.answer))}</div>
              </div>
            `
          )
          .join('')
      : `<div>${escapeHtml('Kontrol cevabı bulunmuyor.')}</div>`;

  const bodyHtml = `
    ${buildDeviceSection(device)}
    <div class="section">
      <h2>Arıza Bilgileri</h2>
      <table>
        <tr><th>Arıza türü</th><td>${escapeHtml(displayValue(fault.fault_type_title))}</td></tr>
        <tr><th>Durum</th><td>${escapeHtml(statusLabel(fault.status))}</td></tr>
        <tr><th>Başlangıç</th><td>${escapeHtml(formatDateTime(fault.started_at))}</td></tr>
        <tr><th>Tamamlanma</th><td>${escapeHtml(formatDateTime(fault.completed_at))}</td></tr>
      </table>
    </div>
    <div class="section allow-break">
      <h2>Kontrol Adımları</h2>
      ${answerRows}
    </div>
    <div class="section">
      <h2>Sonuç ve Müdahale</h2>
      <table>
        <tr><th>Sonuç</th><td>${escapeHtml(displayValue(fault.result_title))}</td></tr>
        <tr><th>Açıklama</th><td>${escapeHtml(displayValue(fault.result_description))}</td></tr>
        <tr><th>Öneri</th><td>${escapeHtml(displayValue(fault.recommendation))}</td></tr>
        <tr><th>Teknisyen notu</th><td>${escapeHtml(
          displayValue(fault.intervention_note, 'Not girilmedi.')
        )}</td></tr>
      </table>
    </div>
  `;

  return buildReportShell({
    title: 'Ağ Arıza Müdahale Raporu',
    subtitle: 'Saha müdahale kaydı',
    bodyHtml,
    generatedAt,
  });
}

export function buildMaintenanceReportHtml({ device, maintenance, checks }) {
  const generatedAt = formatDateTime(new Date().toISOString());
  const completedCount = (checks || []).filter((item) => !!item.is_completed)
    .length;
  const totalCount = (checks || []).length;

  const checklistRows =
    checks && checks.length > 0
      ? checks
          .map((item) => {
            const done = !!item.is_completed;
            return `
              <div class="check-row">
                <span>${escapeHtml(displayValue(item.item_label))}</span>
                <span class="${done ? 'check-ok' : 'check-missing'}">
                  ${done ? '[X] Tamamlandı' : '[ ] Tamamlanmadı'}
                </span>
              </div>
            `;
          })
          .join('')
      : `<div>${escapeHtml('Kontrol listesi bulunmuyor.')}</div>`;

  const checklistStatusLabel = `${completedCount}/${totalCount} tamamlandı`;

  const bodyHtml = `
    ${buildDeviceSection(device)}
    <div class="section">
      <h2>Bakım Bilgileri</h2>
      <table>
        <tr><th>Tamamlanma</th><td>${escapeHtml(
          formatDateTime(maintenance.completed_at)
        )}</td></tr>
        <tr><th>Sonraki bakım</th><td>${escapeHtml(
          formatDateOnly(maintenance.next_due_at)
        )}</td></tr>
        <tr><th>Kontrol durumu</th><td>${escapeHtml(checklistStatusLabel)}</td></tr>
        <tr><th>Notlar</th><td>${escapeHtml(
          displayValue(maintenance.notes, 'Not girilmedi.')
        )}</td></tr>
      </table>
    </div>
    <div class="section allow-break">
      <h2>Kontrol Listesi</h2>
      ${checklistRows}
    </div>
  `;

  return buildReportShell({
    title: 'Periyodik Bakım Raporu',
    subtitle: 'Saha bakım kaydı',
    bodyHtml,
    generatedAt,
  });
}

function sanitizeFilenamePart(value) {
  const text = String(value || '')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
    .replace(/\s+/g, '-')
    .replace(/_+/g, '_')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');

  return text || 'Cihaz';
}

function getLocalDateStamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildReportFileName({ kind, device }) {
  const devicePart = sanitizeFilenamePart(device?.name || device?.id || 'Cihaz');
  const datePart = getLocalDateStamp();
  const kindPart = kind === 'maintenance' ? 'Bakim' : 'Ariza';
  return `NetOpsField_${kindPart}_${devicePart}_${datePart}.pdf`;
}

async function resolveShareablePdfUri(tempUri, fileName) {
  try {
    const source = new File(tempUri);
    const destination = new File(Paths.cache, fileName);
    await source.copy(destination, { overwrite: true });
    return destination.uri;
  } catch (error) {
    return tempUri;
  }
}

export async function shareReport({ html, dialogTitle, fileName }) {
  const printed = await Print.printToFileAsync({
    html,
    width: 595,
    height: 842,
    // iOS print adds default sheet margins on top of CSS padding; keep them modest.
    margins: {
      top: 18,
      right: 18,
      bottom: 18,
      left: 18,
    },
  });
  const shareUri = fileName
    ? await resolveShareablePdfUri(printed.uri, fileName)
    : printed.uri;

  const sharingAvailable = await Sharing.isAvailableAsync();

  if (!sharingAvailable) {
    warningHaptic();
    Alert.alert(
      'Paylaşım desteklenmiyor',
      'Bu cihazda PDF paylaşımı kullanılamıyor.'
    );
    return { success: false, reason: 'sharing_unavailable', uri: shareUri };
  }

  await Sharing.shareAsync(shareUri, {
    mimeType: 'application/pdf',
    dialogTitle: dialogTitle || 'NetOps Field Raporu',
    UTI: 'com.adobe.pdf',
  });

  successHaptic();
  return { success: true, uri: shareUri };
}

export async function generateFaultReport({ device, fault, answers }) {
  const html = buildFaultReportHtml({ device, fault, answers });
  const deviceLabel = device?.name || fault.device_id || 'Cihaz';

  return shareReport({
    html,
    dialogTitle: `NetOps Field Arıza Raporu - ${deviceLabel}`,
    fileName: buildReportFileName({ kind: 'fault', device }),
  });
}

export async function generateMaintenanceReport({
  device,
  maintenance,
  checks,
}) {
  const html = buildMaintenanceReportHtml({ device, maintenance, checks });
  const deviceLabel = device?.name || maintenance.device_id || 'Cihaz';

  return shareReport({
    html,
    dialogTitle: `NetOps Field Bakım Raporu - ${deviceLabel}`,
    fileName: buildReportFileName({ kind: 'maintenance', device }),
  });
}
