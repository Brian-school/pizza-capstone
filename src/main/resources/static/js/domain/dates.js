// The backend's orderTime is a LocalDateTime: no time zone. Text is sliced, never run through
// Date, so no time-zone conversion can shift the clock reading.
// Accepts the ISO string form ("2026-12-01T14:30:55.123456") and, defensively, the array form
// ([2026, 12, 1, 14, 30, 55, 123456000]) some Jackson setups produce.

const pad = (n, width = 2) => String(n).padStart(width, '0');

export function parseOrderTime(value) {
  if (Array.isArray(value) && value.length >= 5) {
    const [y, mo, d, h, mi, s = 0] = value.map(Number);
    return { y, mo, d, h, mi, s };
  }
  if (typeof value === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
    if (m) {
      return { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: m[6] ? +m[6] : 0 };
    }
  }
  return null;
}

/** "2026-12-01 14:30:55" - or an em dash when the time is missing. */
export function displayTime(value) {
  const t = parseOrderTime(value);
  if (!t) return '—';
  return `${pad(t.y, 4)}-${pad(t.mo)}-${pad(t.d)} ${pad(t.h)}:${pad(t.mi)}:${pad(t.s)}`;
}

/** "20261201-143055" */
export function stampForFilename(value) {
  const t = parseOrderTime(value);
  if (!t) return null;
  return `${pad(t.y, 4)}${pad(t.mo)}${pad(t.d)}-${pad(t.h)}${pad(t.mi)}${pad(t.s)}`;
}

/** Sortable number for newest-first ordering; 0 when the time is missing. */
export function sortKey(value) {
  const t = parseOrderTime(value);
  if (!t) return 0;
  return Number(`${pad(t.y, 4)}${pad(t.mo)}${pad(t.d)}${pad(t.h)}${pad(t.mi)}${pad(t.s)}`);
}
