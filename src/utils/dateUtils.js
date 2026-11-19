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

export function startOfLocalDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toLocalDateKey(value) {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function diffLocalCalendarDays(targetValue, baseValue = new Date()) {
  const targetKey = toLocalDateKey(targetValue);
  const baseKey = toLocalDateKey(baseValue);

  if (!targetKey || !baseKey) {
    return null;
  }

  const [targetYear, targetMonth, targetDay] = targetKey.split('-').map(Number);
  const [baseYear, baseMonth, baseDay] = baseKey.split('-').map(Number);

  const target = new Date(targetYear, targetMonth - 1, targetDay);
  const base = new Date(baseYear, baseMonth - 1, baseDay);

  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - base.getTime()) / msPerDay);
}

export function isWithinLastLocalDays(isoString, dayCount = 7, now = new Date()) {
  const eventKey = toLocalDateKey(isoString);
  const todayKey = toLocalDateKey(now);

  if (!eventKey || !todayKey) {
    return false;
  }

  const daysAgo = diffLocalCalendarDays(isoString, now);

  if (daysAgo === null) {
    return false;
  }

  return daysAgo <= 0 && daysAgo >= -(dayCount - 1);
}

export function getLocalDaysAgoStartIso(dayCount, now = new Date()) {
  const start = startOfLocalDay(now);
  start.setDate(start.getDate() - (dayCount - 1));
  return start.toISOString();
}

export function getMaintenanceDueState(nextDueAt, now = new Date()) {
  if (!nextDueAt) {
    return {
      kind: 'none',
      days: null,
      label: 'Planlanmadı.',
      chipVariant: 'neutral',
    };
  }

  const days = diffLocalCalendarDays(nextDueAt, now);

  if (days === null) {
    return {
      kind: 'none',
      days: null,
      label: 'Geçersiz tarih',
      chipVariant: 'neutral',
    };
  }

  if (days < 0) {
    const overdueDays = Math.abs(days);
    return {
      kind: 'overdue',
      days: overdueDays,
      label:
        overdueDays === 1
          ? '1 gün gecikti'
          : `${overdueDays} gün gecikti`,
      chipVariant: 'danger',
    };
  }

  if (days === 0) {
    return {
      kind: 'today',
      days: 0,
      label: 'Bugün',
      chipVariant: 'warning',
    };
  }

  return {
    kind: 'upcoming',
    days,
    label: days === 1 ? '1 gün kaldı' : `${days} gün kaldı`,
    chipVariant: 'warning',
  };
}
