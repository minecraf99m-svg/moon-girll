// مغز آفلاین Vida: حافظهٔ افراد ویژه، ماشین‌حساب، دانش عمومی و تطبیق تقریبی. حجم کل: چند کیلوبایت (خیلی کمتر از ۵۰ مگابایت).
import type { VidaAnswer } from './offlineVida';
import { EXTRA_FACTS } from './knowledge';
const norm = (s: string) => s.toLocaleLowerCase('fa').replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[‌]/g, ' ').replace(/[؟?!.,،؛:]/g, ' ').replace(/\s+/g, ' ').trim();
const toEn = (s: string) => s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const ans = (text: string, suggestions: string[] = ['یه چیز دیگه بپرس', 'چه کارهایی بلدی؟']): VidaAnswer => ({ text, suggestions });

// ✏️ این بخش را خودت ویرایش کن تا خاطرهٔ واقعی‌شان را بنویسی.
export const PEOPLE = [
  { names: ['امین', 'amin'], text: 'امین سازندهٔ این برنامه است؛ این هدیه را با عشق ساخته تا ویدا همیشه کنار شما باشد. 💜 او یکی از دو آدم خیلی خاصی است که من همیشه یادشان می‌کنم.' },
  { names: ['شنتیا', 'شانتیا', 'shentia', 'shantia'], text: 'شنتیا آدم خیلی خاص این قصه است؛ این برنامه، «دختر ماه»، به‌خاطر او ساخته شده. 🌙 من همیشه یادش می‌کنم و دوست دارم لحظه‌هایش پر از قصه و رنگ باشد.' },
];
const TOGETHER = 'امین و شنتیا، دو نفری که برای من از همه خاص‌ترند 🌙💜 این برنامه نشانهٔ محبت امین به شنتیاست و من وظیفه دارم همیشه هوایشان را داشته باشم.';

type Fact = { k: string[]; a: string };
const BASE: Fact[] = [
  { k: ['پایتخت ایران'], a: 'پایتخت ایران تهران است.' },
  { k: ['پایتخت فرانسه'], a: 'پایتخت فرانسه پاریس است.' },
  { k: ['پایتخت ترکیه'], a: 'پایتخت ترکیه آنکارا است، نه استانبول.' },
  { k: ['پایتخت ژاپن'], a: 'پایتخت ژاپن توکیو است.' },
  { k: ['پایتخت آلمان'], a: 'پایتخت آلمان برلین است.' },
  { k: ['پایتخت ایتالیا'], a: 'پایتخت ایتالیا رم است.' },
  { k: ['پایتخت انگلیس', 'پایتخت بریتانیا'], a: 'پایتخت بریتانیا لندن است.' },
  { k: ['پایتخت روسیه'], a: 'پایتخت روسیه مسکو است.' },
  { k: ['بزرگترین سیاره', 'بزرگ ترین سیاره'], a: 'مشتری بزرگ‌ترین سیارهٔ منظومهٔ شمسی است.' },
  { k: ['نزدیکترین سیاره به خورشید', 'نزدیک ترین سیاره به خورشید'], a: 'عطارد نزدیک‌ترین سیاره به خورشید است.' },
  { k: ['چند سیاره', 'تعداد سیاره'], a: 'منظومهٔ شمسی هشت سیاره دارد: عطارد، زهره، زمین، مریخ، مشتری، زحل، اورانوس و نپتون.' },
  { k: ['فاصله زمین تا ماه', 'ماه چقدر دوره'], a: 'ماه به‌طور میانگین حدود ۳۸۴ هزار کیلومتر از زمین فاصله دارد.' },
  { k: ['سرعت نور'], a: 'سرعت نور در خلأ حدود ۳۰۰ هزار کیلومتر بر ثانیه است.' },
  { k: ['رنگین کمان چند رنگ'], a: 'در رنگین‌کمان معمولاً هفت رنگ می‌شمارند: قرمز، نارنجی، زرد، سبز، آبی، نیلی و بنفش.' },
  { k: ['چند روز در سال', 'سال چند روز'], a: 'سال شمسی حدود ۳۶۵ روز و ۶ ساعت است؛ هر چهار سال تقریباً یک سال کبیسه داریم.' },
  { k: ['نوروز'], a: 'نوروز آغاز سال نو ایرانی و اول فروردین است، لحظهٔ آغاز بهار.' },
  { k: ['شب یلدا', 'یلدا'], a: 'یلدا بلندترین شب سال، حدود ۳۰ آذر، است؛ ایرانیان با انار، هندوانه و کتاب شعر دور هم جمع می‌شوند. 🍉' },
  { k: ['شاهنامه', 'فردوسی'], a: 'شاهنامه حماسهٔ بزرگ ایرانی است که فردوسی در حدود هزار سال پیش سرود.' },
  { k: ['حافظ'], a: 'حافظ شیرازی شاعر بزرگ غزل فارسی در سدهٔ هشتم هجری است؛ دیوانش در ایران بسیار محبوب است.' },
  { k: ['آب چند درجه می جوشه', 'نقطه جوش آب'], a: 'آب در فشار معمول سطح دریا در ۱۰۰ درجهٔ سانتی‌گراد می‌جوشد و در صفر درجه یخ می‌زند.' },
  { k: ['بلندترین قله'], a: 'اورست بلندترین قلهٔ جهان از سطح دریاست، حدود ۸۸۴۸ متر. بلندترین قلهٔ ایران دماوند است.' },
  { k: ['چند قاره'], a: 'معمولاً هفت قاره می‌شمارند: آسیا، آفریقا، آمریکای شمالی، آمریکای جنوبی، جنوبگان، اروپا و اقیانوسیه.' },
  { k: ['چند ثانیه در ساعت'], a: 'هر ساعت ۳۶۰۰ ثانیه است.' },
];
let PACK: Fact[] = [];
/** بستهٔ دانش اختیاری تا ۱۰۰ مگابایت: فایل public/knowledge-pack.json با قالب [{"k":["کلید"],"a":"پاسخ"}] */
export async function loadKnowledgePack() { try { const r = await fetch('knowledge-pack.json'); if (r.ok) { const d = await r.json(); if (Array.isArray(d)) PACK = d.filter((x: Fact) => Array.isArray(x?.k) && typeof x?.a === 'string').map((x: Fact) => ({ k: x.k.map(norm), a: x.a })); } } catch { /* بسته‌ای نیست */ } }
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const SMALL: { k: string[]; r: string[] }[] = [
  { k: ['دوستت دارم', 'عاشقتم'], r: ['منم دوستت دارم! 💜 تو خیلی عزیزی.', 'قلبم گرم شد 🌙 ممنون که اینقدر مهربونی.'] },
  { k: ['شب بخیر', 'شبت بخیر'], r: ['شب بخیر 🌙 خواب‌های قشنگ ببینی.', 'شب خوش! ستاره‌ها نگهبانت باشن ✨'] },
  { k: ['صبح بخیر'], r: ['صبح بخیر ☀️ امروز یه صفحه از یه کتاب قشنگ بخون!', 'صبحت پرنور! چای‌ت رو بردار و بریم سراغ قصه. 🍵'] },
  { k: ['خسته ام', 'خسته‌ام', 'حوصله ندارم', 'بی حوصله'], r: ['خستگی یعنی تلاش کردی. یه نفس عمیق بکش، شاید یه خاطره بنویسی یا چند صفحه بخونی. 💜', 'بذار کمی استراحت کنی؛ من همین‌جام و حرف می‌زنیم. 🌙'] },
  { k: ['ناراحتم', 'ناراحت ام', 'غمگینم', 'گریه'], r: ['دلم برات می‌سوزه. اگه دوست داری بگو چی شده؛ گوش می‌دم. اگه حال بدت ادامه داشت با یه آدم مورد اعتماد حرف بزن. 💜'] },
  { k: ['خوشحالم', 'خوشحال ام', 'عالی ام', 'عالیم'], r: ['وای چه عالی! 🎉 خوشحالیت منم خوشحال می‌کنه.', 'قشنگ‌ترین خبر امروز همینه! ✨'] },
  { k: ['بامزه ای', 'قشنگی', 'ناز ای', 'باهوشی', 'دمت گرم'], r: ['ممنون! تو لطف داری 💜', 'خجالت کشیدم 🙈 ممنون!'] },
  { k: ['حوصله ام سر رفته', 'حوصلم سر رفت', 'بیکارم'], r: ['بیا یه بازی کنیم! به «دنیای ماه» برو و کوییز رو امتحان کن. 🎮', 'یه نقاشی کوچک بکش یا یه یادداشت بنویس؛ حالت عوض می‌شه. 🎨'] },
  { k: ['فال', 'پیام امروز'], r: ['به «دنیای ماه» برو؛ پیام روزانه و فاز ماه اون‌جاست. 🌙'] },
  { k: ['خداحافظ', 'فعلا', 'بای'], r: ['خداحافظ! زود برگرد 🌙', 'به امید دیدار، دلم برات تنگ می‌شه 💜'] },
];
const ALL = () => [...BASE, ...EXTRA_FACTS];

// فاصلهٔ تقریبی: شباهت سه‌حرفی، برای غلط‌های املایی
const tri = (s: string) => { const p = ` ${s} `; const r = new Set<string>(); for (let i = 0; i < p.length - 2; i++) r.add(p.slice(i, i + 3)); return r; };
const sim = (a: string, b: string) => { const x = tri(a), y = tri(b); let n = 0; x.forEach(v => { if (y.has(v)) n++; }); return n / Math.max(1, x.size + y.size - n); };

function calc(t: string): string | null {
  const e = toEn(t).replace(/×|ضربدر/g, '*').replace(/÷|تقسیم بر/g, '/').replace(/به توان|\^/g, '**').replace(/مساوی|چنده|چند میشه|چند می شه|برابر|بشمار|بده/g, '').replace(/[؟?!.,،؛:]+$/g, '').replace(/,/g, '').replace(/٫/g, '.').trim();
  if (!/\d/.test(e) || !/[-+*/%]/.test(e) || !/^[\d\s+\-*/().%]+$/.test(e)) return null;
  const v = safeEval(e);
  return v !== null && Number.isFinite(v) ? `حاصل: ${Number(v.toFixed(8)).toLocaleString('fa-IR')} 🧮` : null;
}
/** ارزیاب امن عبارت‌های ریاضی (بدون eval/Function؛ برای امنیت و اسکنرهای مانند Play Protect) */
export function safeEval(expr: string): number | null {
  let pos = 0;
  const s = expr;
  const skip = () => { while (pos < s.length && /\s/.test(s[pos])) pos++; };
  const peek = () => { skip(); return pos < s.length ? s[pos] : ''; };
  function primary(): number | null {
    skip();
    if (s[pos] === '(') {
      pos++;
      const v = expression();
      skip();
      if (s[pos] !== ')') return null;
      pos++;
      return v;
    }
    const start = pos;
    while (pos < s.length && /[\d.]/.test(s[pos])) pos++;
    if (pos === start) return null;
    const num = Number(s.slice(start, pos));
    return Number.isFinite(num) ? num : null;
  }
  function unary(): number | null {
    skip();
    if (s[pos] === '-') { pos++; const v = unary(); return v === null ? null : -v; }
    if (s[pos] === '+') { pos++; return unary(); }
    return primary();
  }
  function power(): number | null {
    const base = unary();
    if (base === null) return null;
    skip();
    if (s[pos] === '*' && s[pos + 1] === '*') {
      pos += 2;
      const exp = power(); // راست‌گرا
      if (exp === null) return null;
      const r = Math.pow(base, exp);
      return Number.isFinite(r) ? r : null;
    }
    return base;
  }
  function term(): number | null {
    let left = power();
    if (left === null) return null;
    for (;;) {
      skip();
      const op = s[pos];
      if (op !== '*' && op !== '/' && op !== '%') break;
      pos++;
      const right = power();
      if (right === null) return null;
      if (op === '*') left *= right;
      else if (op === '/') { if (right === 0) return null; left /= right; }
      else { if (right === 0) return null; left %= right; }
    }
    return left;
  }
  function expression(): number | null {
    let left = term();
    if (left === null) return null;
    for (;;) {
      skip();
      const op = s[pos];
      if (op !== '+' && op !== '-') break;
      pos++;
      const right = term();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }
  const result = expression();
  skip();
  if (result === null || pos !== s.length) return null;
  return result;
}
const NAME_KEY = 'vida-user-name';
export function brainReply(input: string): VidaAnswer | null {
  const t = norm(input);
  if (!t) return null;
  const nameMatch = t.match(/^(?:اسمم|اسم من|من)\s+(\S+?)(?:\s+(?:هست|هستم|است|ام))?$/);
  if (nameMatch && !['امین', 'شنتیا'].includes(nameMatch[1]) && t.startsWith('اسم')) { try { localStorage.setItem(NAME_KEY, nameMatch[1]); } catch { /* ignore */ } return ans(`خوشبختم ${nameMatch[1]}! از حالا اسمت را یادم می‌ماند. 💜`); }
  if (/(اسم من چیه|منو یادته|اسمم چی بود)/.test(t)) { let n = ''; try { n = localStorage.getItem(NAME_KEY) || ''; } catch { /* ignore */ } return ans(n ? `اسمت ${n} است و من یادم هست! 🌙` : 'هنوز اسمت را نگفتی؛ بگو «اسمم ... است» تا یادم بماند.'); }
  const people = PEOPLE.filter(p => p.names.some(n => t.includes(norm(n))));
  if (people.length === PEOPLE.length) return ans(TOGETHER, ['امین کیه؟', 'شنتیا کیه؟']);
  if (people.length) return ans(people[0].text, ['امین و شنتیا', 'چه کارهایی بلدی؟']);
  const m = calc(input); if (m) return ans(m, ['یه حساب دیگه', 'چه کارهایی بلدی؟']);
  const small = SMALL.find(x => x.k.some(k => t.includes(norm(k)))); if (small) return ans(pick(small.r), ['امین و شنتیا', 'یه چیز دیگه بپرس']);
  const hit = [...ALL(), ...PACK].find(f => f.k.some(k => t.includes(norm(k))));
  if (hit) return ans(hit.a);
  let best: Fact | null = null, score = 0;
  for (const f of ALL()) for (const k of f.k) { const s = sim(t, norm(k)); if (s > score) { score = s; best = f; } }
  if (best && score >= 0.45) return ans(best.a);
  return null;
}
