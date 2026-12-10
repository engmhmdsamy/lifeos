export const uid = (p = 'id') =>
  p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export const cls = (...a) => a.filter(Boolean).join(' ');

export const pad = (n) => String(n).padStart(2, '0');

export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayISO = () => isoDate(new Date());

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

export const parseISO = (s) => (s ? new Date(s.length <= 10 ? s + 'T00:00:00' : s) : null);

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const addMonths = (d, n) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
};

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const startOfWeek = (d, weekStart = 6) => {
  const x = startOfDay(d);
  const diff = (x.getDay() - weekStart + 7) % 7;
  return addDays(x, -diff);
};

export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

export const isSameDay = (a, b) => isoDate(a) === isoDate(b);

export const WEEKDAYS_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
export const WEEKDAYS_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
export const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const numFmt = (n, opts = {}) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, ...opts }).format(Number(n) || 0);

export const fmtNum = (n) => numFmt(n);

export const fmtMoney = (n, currency = 'EGP', lang = 'ar') => {
  const v = numFmt(n);
  if (lang === 'ar') return `${v} ${currency === 'EGP' ? 'ج.م' : currency}`;
  return `${v} ${currency}`;
};

export const fmtDate = (iso, lang = 'ar') => {
  const d = parseISO(iso);
  if (!d || isNaN(d)) return '';
  const months = lang === 'ar' ? MONTHS_AR : MONTHS_EN;
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

export const fmtDateShort = (iso, lang = 'ar') => {
  const d = parseISO(iso);
  if (!d || isNaN(d)) return '';
  const months = lang === 'ar' ? MONTHS_AR : MONTHS_EN;
  return `${d.getDate()} ${months[d.getMonth()]}`;
};

export const fmtTime = (iso) => {
  const d = parseISO(iso);
  if (!d || isNaN(d)) return '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const relativeDay = (iso, lang = 'ar') => {
  const d = parseISO(iso);
  if (!d) return '';
  const t = startOfDay(new Date());
  const x = startOfDay(d);
  const diff = Math.round((x - t) / 864e5);
  if (diff === 0) return lang === 'ar' ? 'اليوم' : 'Today';
  if (diff === 1) return lang === 'ar' ? 'غدًا' : 'Tomorrow';
  if (diff === -1) return lang === 'ar' ? 'أمس' : 'Yesterday';
  if (diff > 1 && diff < 7) {
    const wd = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;
    return wd[(x.getDay() + 1) % 7];
  }
  return fmtDateShort(iso, lang);
};

export const monthMatrix = (year, month, weekStart = 6) => {
  const first = new Date(year, month, 1);
  const start = startOfWeek(first, weekStart);
  const cells = [];
  for (let i = 0; i < 42; i++) cells.push(addDays(start, i));
  return cells;
};

export const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);

export const groupBy = (arr, f) =>
  arr.reduce((acc, x) => {
    const k = f(x);
    (acc[k] = acc[k] || []).push(x);
    return acc;
  }, {});

export const sortBy = (arr, f, dir = 1) =>
  [...arr].sort((a, b) => {
    const av = f(a);
    const bv = f(b);
    if (av === bv) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return av > bv ? dir : -dir;
  });

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export const downloadJSON = (data, filename) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
