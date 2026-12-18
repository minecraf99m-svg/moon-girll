export type Progress = {
  readDays: string[];          // کلید روزهایی که مطالعه happened (YYYY-M-D)
  pagesByDay: Record<string, number>; // صفحه‌های خوانده‌شده در هر روز
  goal: number;                // هدف صفحه در روز
  focusSessions: number;       // جلسه‌های تمرکز
  wishesGranted: number;       // آرزوهای باز شده
  quotesFaved: number;
};
const KEY = 'moon-progress';
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const lastNDays = (n: number) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return dayKey(d); });

export function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') return {
      readDays: Array.isArray(raw.readDays) ? raw.readDays.filter((x: unknown) => typeof x === 'string') : [],
      pagesByDay: raw.pagesByDay && typeof raw.pagesByDay === 'object' ? raw.pagesByDay : {},
      goal: typeof raw.goal === 'number' && raw.goal > 0 ? raw.goal : 10,
      focusSessions: typeof raw.focusSessions === 'number' ? raw.focusSessions : 0,
      wishesGranted: typeof raw.wishesGranted === 'number' ? raw.wishesGranted : 0,
      quotesFaved: typeof raw.quotesFaved === 'number' ? raw.quotesFaved : 0,
    };
  } catch { /* ignore */ }
  return { readDays: [], pagesByDay: {}, goal: 10, focusSessions: 0, wishesGranted: 0, quotesFaved: 0 };
}
export function saveProgress(p: Progress) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } }

export function touchDay(p: Progress): Progress {
  const k = dayKey();
  if (p.readDays.includes(k)) return p;
  return { ...p, readDays: [...p.readDays, k].slice(-400) };
}
export function addPages(p: Progress, n: number): Progress {
  if (n <= 0) return p;
  const k = dayKey();
  const today = p.pagesByDay[k] || 0;
  const next = { ...p, readDays: p.readDays.includes(k) ? p.readDays : [...p.readDays, k].slice(-400), pagesByDay: { ...p.pagesByDay, [k]: today + n } };
  return next;
}

/** استریکِ پیوستهٔ امروز-به-عقب */
export function streak(readDays: string[]): number {
  const set = new Set(readDays);
  let n = 0;
  const d = new Date();
  // اگر امروز نیست، دیروز را مبنا بگذار (استریک هنوز زنده حساب می‌شود)
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export type Badge = { id: string; name: string; emoji: string; desc: string };
export const BADGES: Badge[] = [
  { id: 'first-read', name: 'اولین قدم', emoji: '🌱', desc: 'اولین روز مطالعه را ثبت کن' },
  { id: 'streak-3', name: 'سه‌روزه', emoji: '🔥', desc: '۳ روز پیاپی مطالعه' },
  { id: 'streak-7', name: 'هفتهٔ کامل', emoji: '⭐', desc: '۷ روز پیاپی مطالعه' },
  { id: 'streak-30', name: 'ماه‌ساز', emoji: '🌙', desc: '۳۰ روز پیاپی مطالعه' },
  { id: 'pages-100', name: 'صدصفحه‌ای', emoji: '📖', desc: '۱۰۰ صفحه خوانده‌شده' },
  { id: 'pages-500', name: 'نیم‌هزار', emoji: '📚', desc: '۵۰۰ صفحه خوانده‌شده' },
  { id: 'goal-hit', name: 'هدف‌رسیده', emoji: '🎯', desc: 'هدف صفحهٔ روزانه برسد' },
  { id: 'owl', name: 'شب‌زنده‌دار', emoji: '🦉', desc: 'بعد از نیمه‌شب مطالعه کنی' },
  { id: 'first-art', name: 'هنرمند', emoji: '🎨', desc: 'اولین اثر هنری‌ات را بساز' },
  { id: 'first-note', name: 'نویسنده', emoji: '✍️', desc: 'اولین یادداشت را بنویس' },
  { id: 'first-book', name: 'کتاب‌دار', emoji: '📕', desc: 'اولین PDF را اضافه کن' },
  { id: 'focus-5', name: 'متمرکز', emoji: '⏱', desc: '۵ جلسهٔ تمرکز کامل' },
  { id: 'wish-1', name: 'آرزوبین', emoji: '🌠', desc: 'اولین آرزو را از شیشه بیرون بیاور' },
  { id: 'quiz-ace', name: 'کوییزبر', emoji: '🏆', desc: 'کوییز ویدا را کامل درست جواب بده' },
];

export type BadgeContext = { books: number; notes: number; arts: number; midnightRead: boolean };
export function earnedBadges(p: Progress, ctx: BadgeContext): string[] {
  const st = streak(p.readDays);
  const totalPages = Object.values(p.pagesByDay).reduce((a, b) => a + b, 0);
  const hitGoal = (p.pagesByDay[dayKey()] || 0) >= p.goal;
  const out: string[] = [];
  if (p.readDays.length >= 1) out.push('first-read');
  if (st >= 3) out.push('streak-3');
  if (st >= 7) out.push('streak-7');
  if (st >= 30) out.push('streak-30');
  if (totalPages >= 100) out.push('pages-100');
  if (totalPages >= 500) out.push('pages-500');
  if (hitGoal) out.push('goal-hit');
  if (ctx.midnightRead) out.push('owl');
  if (ctx.arts >= 1) out.push('first-art');
  if (ctx.notes >= 1) out.push('first-note');
  if (ctx.books >= 1) out.push('first-book');
  if (p.focusSessions >= 5) out.push('focus-5');
  if (p.wishesGranted >= 1) out.push('wish-1');
  if (p.quotesFaved >= 0 && localStorage.getItem('moon-quiz-ace') === '1') out.push('quiz-ace');
  return out;
}
