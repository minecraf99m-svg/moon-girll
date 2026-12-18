import { Book, Note, Artwork, Stroke, downloadBlob } from './storage';

const LS_KEYS = ['moon-conversations', 'moon-active-chat', 'moon-v-position', 'moon-progress', 'moon-wishes', 'moon-days', 'moon-diary', 'moon-fav-quotes', 'moon-fortune', 'vida-vip', 'vida-vip-at', 'vida-user-name'];

export type Backup = { app: 'moon-girl'; version: 3; at: number; books: Book[]; notes: Note[]; artworks: Artwork[]; prefs: Record<string, unknown>; local: Record<string, unknown> };

/** خروجی گرفتن از همهٔ داده‌ها (فایل‌های بزرگ PDF و تصاویر نقاشی جداگانه‌اند). کلید PIN هرگز در پشتیبان نوشته نمی‌شود. */
export async function exportBackup(books: Book[], notes: Note[], artworks: Artwork[], prefs: Record<string, unknown>): Promise<void> {
  const local: Record<string, unknown> = {};
  for (const k of LS_KEYS) { const v = localStorage.getItem(k); if (v != null) { try { local[k] = JSON.parse(v); } catch { local[k] = v.slice(0, 1000); } } }
  const { pin: _pin, ...safePrefs } = prefs as { pin?: string };
  const data: Backup = { app: 'moon-girl', version: 3, at: Date.now(), books: books.map(sanitizeBook).filter(Boolean) as Book[], notes: notes.map(sanitizeNote).filter(Boolean) as Note[], artworks: artworks.map(sanitizeArt).filter(Boolean) as Artwork[], prefs: safePrefs, local };
  downloadBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), `moon-girl-backup-${new Date().toISOString().slice(0, 10)}.json`);
}

/* اعتبارسنجی و پاک‌سازی ورودی‌های نامعتبر (برای امنیت و جلوگیری از خرابی برنامه) */
const str = (v: unknown, max = 300) => typeof v === 'string' && v.length <= max ? v : undefined;
const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined;

export function sanitizeBook(b: unknown): Book | null {
  if (!b || typeof b !== 'object') return null;
  const o = b as Record<string, unknown>;
  const id = str(o.id, 100), title = str(o.title, 300);
  if (!id || !title) return null;
  const bookmarks = Array.isArray(o.bookmarks) ? o.bookmarks.filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0 && n < 1e6).slice(0, 500) : [];
  let pageNotes: Record<number, string> = {};
  if (o.pageNotes && typeof o.pageNotes === 'object') {
    for (const [k, v] of Object.entries(o.pageNotes as Record<string, unknown>)) {
      const n = Number(k);
      if (Number.isInteger(n) && n > 0 && n < 1e6 && typeof v === 'string') pageNotes[n] = v.slice(0, 2000);
    }
  }
  return {
    id, title,
    category: str(o.category, 60) || 'رمان',
    pages: num(o.pages, 1, 200000) || 1,
    lastPage: num(o.lastPage, 1, 200000) || 1,
    updatedAt: num(o.updatedAt, 0, 8.64e15) || 0,
    addedAt: num(o.addedAt, 0, 8.64e15) || 0,
    bookmarks, pageNotes,
  };
}

export function sanitizeNote(n: unknown): Note | null {
  if (!n || typeof n !== 'object') return null;
  const o = n as Record<string, unknown>;
  const id = str(o.id, 100);
  if (!id) return null;
  return { id, text: typeof o.text === 'string' ? o.text.slice(0, 20000) : '', bookId: str(o.bookId, 100) || '', createdAt: num(o.createdAt, 0, 8.64e15) || 0, updatedAt: num(o.updatedAt, 0, 8.64e15) || 0 };
}

export function sanitizeStroke(s: unknown): Stroke | null {
  if (!s || typeof s !== 'object') return null;
  const o = s as Record<string, unknown>;
  const points = Array.isArray(o.points)
    ? o.points.filter((p): p is { x: number; y: number } => p && typeof p === 'object' && typeof (p as Record<string, unknown>).x === 'number' && typeof (p as Record<string, unknown>).y === 'number' && Number.isFinite((p as Record<string, unknown>).x) && Number.isFinite((p as Record<string, unknown>).y)).slice(0, 5000).map(p => ({ x: Math.max(-2000, Math.min(3200, p.x)), y: Math.max(-2000, Math.min(2200, p.y)) }))
    : [];
  if (!points.length) return null;
  const color = typeof o.color === 'string' && /^#[0-9a-f]{3,8}|^hsl\(|^rgb\(/i.test(o.color) ? o.color : '#e871ec';
  const brush = ['plain', 'neon', 'rainbow', 'glitter', 'stamp'].includes(o.brush as string) ? (o.brush as Stroke['brush']) : undefined;
  const stamp = brush === 'stamp' && typeof o.stamp === 'string' && o.stamp.length <= 8 ? o.stamp : undefined;
  return { color, size: num(o.size, 1, 200) || 5, eraser: o.eraser === true, points, brush, symmetry: num(o.symmetry, 1, 12) || undefined, stamp };
}

export function sanitizeArt(a: unknown): Artwork | null {
  if (!a || typeof a !== 'object') return null;
  const o = a as Record<string, unknown>;
  const id = str(o.id, 100);
  if (!id) return null;
  const strokes = Array.isArray(o.strokes) ? o.strokes.map(sanitizeStroke).filter(Boolean) as Stroke[] : [];
  return { id, title: str(o.title, 200) || 'بدون عنوان', type: o.type === 'signature' ? 'signature' : 'drawing', strokes: strokes.slice(0, 3000), background: o.background === 'dark' ? 'dark' : 'light', updatedAt: num(o.updatedAt, 0, 8.64e15) || 0 };
}

/** بازیابی فایل پشتیبان؛ داده‌ها قبل از نوشتن اعتبارسنجی و پاک‌سازی می‌شوند. */
export async function importBackup(file: File, putter: { books: (b: Book) => void; notes: (n: Note) => void; artworks: (a: Artwork) => void; prefs: (p: Record<string, unknown>) => void; }): Promise<string> {
  const text = await file.text();
  if (text.length > 60 * 1024 * 1024) throw new Error('فایل پشتیبان بیش از حد بزرگ است.');
  let data: Backup;
  try { data = JSON.parse(text); } catch { throw new Error('این فایل خوانا نیست؛ فایل پشتیبان معتبر انتخاب کن.'); }
  if (data.app !== 'moon-girl' || !Array.isArray(data.books)) throw new Error('این فایل پشتیبان دختر ماه نیست.');
  const books = data.books.map(sanitizeBook).filter(Boolean) as Book[];
  const notes = (Array.isArray(data.notes) ? data.notes : []).map(sanitizeNote).filter(Boolean) as Note[];
  const arts = (Array.isArray(data.artworks) ? data.artworks : []).map(sanitizeArt).filter(Boolean) as Artwork[];
  for (const b of books) putter.books(b);
  for (const n of notes) putter.notes(n);
  for (const a of arts) putter.artworks(a);
  // فقط کلیدهای شناخته‌شدهٔ تنظیمات را می‌پذیریم (بدون pin)
  const rawPrefs = (data.prefs && typeof data.prefs === 'object' ? data.prefs : {}) as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  if (rawPrefs.theme === 'dark' || rawPrefs.theme === 'light') safe.theme = rawPrefs.theme;
  if (typeof rawPrefs.accent === 'string' && /^#[0-9a-f]{6}$/i.test(rawPrefs.accent)) safe.accent = rawPrefs.accent;
  if (num(rawPrefs.fontScale, .5, 2)) safe.fontScale = rawPrefs.fontScale;
  if (num(rawPrefs.animation, 0, 3)) safe.animation = rawPrefs.animation;
  if (typeof rawPrefs.glow === 'boolean') safe.glow = rawPrefs.glow;
  if (typeof rawPrefs.particles === 'boolean') safe.particles = rawPrefs.particles;
  if (typeof rawPrefs.tilt3d === 'boolean') safe.tilt3d = rawPrefs.tilt3d;
  if (num(rawPrefs.brightness, .3, 2)) safe.brightness = rawPrefs.brightness;
  if (typeof rawPrefs.background === 'string' && rawPrefs.background.length <= 40) safe.background = rawPrefs.background;
  if (Object.keys(safe).length) putter.prefs(safe);
  if (data.local && typeof data.local === 'object') {
    for (const k of LS_KEYS) {
      const v = (data.local as Record<string, unknown>)[k];
      if (v === undefined) continue;
      try { localStorage.setItem(k, typeof v === 'string' ? v.slice(0, 500000) : JSON.stringify(v).slice(0, 500000)); } catch { /* ignore */ }
    }
  }
  return `پشتیبان بازیابی شد: ${books.length.toLocaleString('fa-IR')} رمان، ${notes.length.toLocaleString('fa-IR')} یادداشت و ${arts.length.toLocaleString('fa-IR')} اثر.`;
}
