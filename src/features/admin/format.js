/**
 * Shared formatters. The invoice list and the printed invoice used to format
 * money independently and disagreed on spacing; there is one function now.
 */

const MONEY = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "PKR 36,750.00" — the single money format for the whole application. */
export const money = (value, currency = 'PKR') => {
  const n = Number(String(value ?? 0).replace(/[^0-9.-]/g, '')) || 0;
  return `${currency} ${MONEY.format(n)}`;
};

/** Numeric value of anything that might be "PKR 1,200" or "$50" or 50. */
export const toNumber = (value) => Number(String(value ?? 0).replace(/[^0-9.-]/g, '')) || 0;

export const date = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const dateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

/** "2 hours ago" for inbox-style lists. */
export const relative = (value) => {
  if (!value) return '—';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return String(value);
  const secs = Math.round((Date.now() - then) / 1000);
  if (secs < 60) return 'just now';
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return date(value);
};

/** Digits-only phone for a wa.me link. Returns null when there is no number. */
export const whatsappLink = (phone, text) => {
  const clean = String(phone || '').replace(/[^0-9]/g, '');
  if (clean.length < 8) return null;
  return `https://wa.me/${clean}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

export const truncate = (text, max = 80) => {
  const s = String(text ?? '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};
