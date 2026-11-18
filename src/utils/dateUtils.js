export function parseNextDueDate(text) {
  const trimmed = (text || '').trim();

  if (!trimmed) {
    return { ok: true, date: null, iso: null };
  }

  const match = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);

  if (!match) {
    return {
      ok: false,
      error: 'Tarih GG.AA.YYYY biçiminde olmalıdır.',
    };
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      ok: false,
      error: 'Geçersiz tarih girdiniz.',
    };
  }

  const date = new Date(year, month - 1, day, 9, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return {
      ok: false,
      error: 'Geçersiz tarih girdiniz.',
    };
  }

  if (date.getTime() <= Date.now()) {
    return {
      ok: false,
      error: 'Sonraki bakım tarihi gelecekte olmalıdır.',
    };
  }

  return {
    ok: true,
    date,
    iso: date.toISOString(),
  };
}

export function formatDateTime(isoString) {
  if (!isoString) {
    return '-';
  }

  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleString('tr-TR');
}

export function formatDateOnly(isoString) {
  if (!isoString) {
    return 'Planlanmadı.';
  }

  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleDateString('tr-TR');
}
