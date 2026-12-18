import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, mock } from 'node:test';

import { assert, getAssertionCount } from './helpers/assertCount.mjs';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

mock.module('react-native', {
  exports: {
    Alert: { alert() {} },
    Platform: { OS: 'android' },
  },
});

mock.module('expo-file-system', {
  exports: {
    File: class File {},
    Paths: { cache: 'file:///cache' },
  },
});

mock.module('expo-print', {
  exports: {
    async printToFileAsync() {
      return { uri: 'file:///tmp/report.pdf' };
    },
  },
});

mock.module('expo-sharing', {
  exports: {
    async isAvailableAsync() {
      return false;
    },
    async shareAsync() {},
  },
});

mock.module('expo-haptics', {
  exports: {
    NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
    async notificationAsync() {},
    async selectionAsync() {},
  },
});

const {
  buildFaultReportHtml,
  buildMaintenanceReportHtml,
} = await import('../src/services/reportService.js');

function sampleDevice() {
  return {
    id: 'sw-lab-01',
    name: 'SW-LAB-01',
    type: 'Switch',
    brand: 'Demo',
    model: 'S1',
    managementIp: '10.0.0.1',
    location: 'Lab',
    rack: 'R1',
  };
}

function sampleFault(note = 'KABUL-001-V2 notu') {
  return {
    device_id: 'sw-lab-01',
    fault_type_title: 'Portta bağlantı yok',
    status: 'resolved',
    started_at: '2026-12-10T10:00:00.000Z',
    completed_at: '2026-12-10T11:00:00.000Z',
    result_title: 'Kablo yenilendi',
    result_description: 'Port yeniden bağlandı.',
    recommendation: 'Kontrol edilmesi önerilir.',
    intervention_note: note,
  };
}

function sampleAnswers(count) {
  return Array.from({ length: count }, (_, index) => ({
    sequence_no: index + 1,
    question: `Kontrol sorusu ${index + 1}?`,
    answer: index % 2 === 0 ? 'Evet' : 'Hayır',
  }));
}

function sampleMaintenance() {
  return {
    device_id: 'sw-lab-01',
    completed_at: '2026-12-15T09:00:00.000Z',
    next_due_at: '2026-12-24',
    notes: 'KABUL-BAKIM-001',
  };
}

function sampleChecks() {
  return Array.from({ length: 6 }, (_, index) => ({
    item_label: `Kontrol ${index + 1}`,
    is_completed: true,
  }));
}

describe('report HTML layout (pagination safeguards)', () => {
  it('keeps shared footer CSS from orphaning onto a footer-only page', () => {
    const html = buildFaultReportHtml({
      device: sampleDevice(),
      fault: sampleFault(),
      answers: sampleAnswers(4),
    });

    assert.match(html, /\.footer\s*\{[^}]*page-break-inside:\s*avoid/s);
    assert.match(html, /\.footer\s*\{[^}]*break-inside:\s*avoid/s);
    assert.match(html, /\.footer\s*\{[^}]*page-break-before:\s*avoid/s);
    assert.match(html, /\.footer\s*\{[^}]*break-before:\s*avoid/s);
    assert.match(html, /\.section\s*\{[^}]*page-break-inside:\s*avoid/s);
    assert.match(html, /NetOps Field tarafından oluşturuldu\./);
    assert.match(html, /Oluşturulma:/);
    assert.match(html, /@page\s*\{[^}]*margin:\s*0/s);
    assert.match(html, /padding:\s*16px 20px 14px 20px/);
    assert.match(html, /class="section allow-break"/);
    void getAssertionCount;
  });

  it('preserves Turkish content escaping and fault report fields', () => {
    const html = buildFaultReportHtml({
      device: sampleDevice(),
      fault: sampleFault('Not <script>alert(1)</script> & "özel"'),
      answers: [
        {
          sequence_no: 1,
          question: 'Port LED yanıyor mu?',
          answer: 'Hayır',
        },
      ],
    });

    assert.match(html, /Ağ Arıza Müdahale Raporu/);
    assert.match(html, /SW-LAB-01/);
    assert.match(html, /Portta bağlantı yok/);
    assert.match(html, /Port LED yanıyor mu\?/);
    assert.match(
      html,
      /Not &lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;özel&quot;/
    );
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  });

  it('preserves maintenance report design and checklist content', () => {
    const html = buildMaintenanceReportHtml({
      device: sampleDevice(),
      maintenance: sampleMaintenance(),
      checks: sampleChecks(),
    });

    assert.match(html, /Periyodik Bakım Raporu/);
    assert.match(html, /KABUL-BAKIM-001/);
    assert.match(html, /6\/6 tamamlandı/);
    assert.match(html, /\[X\] Tamamlandı/);
    assert.match(html, /NetOps Field tarafından oluşturuldu\./);
    assert.match(html, /\.footer\s*\{[^}]*break-before:\s*avoid/s);
    assert.match(html, /class="section allow-break"/);
    assert.match(html, /padding:\s*16px 20px 14px 20px/);
  });

  it('keeps long fault reports multi-section without dropping content', () => {
    const answers = sampleAnswers(24);
    const longNote = `Uzun müdahale notu ${'x'.repeat(400)}`;
    const html = buildFaultReportHtml({
      device: sampleDevice(),
      fault: sampleFault(longNote),
      answers,
    });

    assert.match(html, /Kontrol sorusu 1\?/);
    assert.match(html, /Kontrol sorusu 24\?/);
    assert.match(html, /Uzun müdahale notu/);
    assert.match(html, /NetOps Field tarafından oluşturuldu\./);
    assert.doesNotMatch(html, /page-break-after:\s*always/);
    assert.match(html, /class="section allow-break"/);
  });

  it('keeps A4 print size and modest iOS print margins', () => {
    const source = readFileSync(
      join(projectRoot, 'src/services/reportService.js'),
      'utf8'
    );

    assert.match(source, /width:\s*595/);
    assert.match(source, /height:\s*842/);
    assert.match(source, /top:\s*18/);
    assert.match(source, /bottom:\s*18/);
    assert.match(source, /NetOpsField_\$\{kindPart\}/);
  });
});
