import { useEffect, useState } from 'react';
import { DAILY, QUIZ } from './knowledge';
import { PEOPLE } from './vidaBrain';
const fa = (n: number) => n.toLocaleString('fa-IR');
const store = { get: (k: string, d = '') => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
const PHASES = [['🌑', 'ماه نو'], ['🌒', 'هلال رو به رشد'], ['🌓', 'تربیع اول'], ['🌔', 'بدر در حال رشد'], ['🌕', 'ماه کامل'], ['🌖', 'بدر در حال کاهش'], ['🌗', 'تربیع آخر'], ['🌘', 'هلال رو به پایان']];
function moon(d = new Date()) { const age = (((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588853 + 29.530588853) % 29.530588853; return { age, ...(() => { const [e, n] = PHASES[Math.floor((age / 29.530588853) * 8 + 0.5) % 8]; return { e, n }; })() }; }
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const MOODS = ['😍', '😊', '😐', '😔', '😢'];
const DEFAULT_LETTER = 'برای تو که ماه این قصه‌ای 🌙\nاین برنامه را با عشق ساختم تا کنار کتاب‌ها، نقاشی‌ها و خیال‌هایت باشد.\nهرجا که بودی، یادت باشد خیلی خاصی. 💜';

export default function Discover() {
  const today = new Date(); const m = moon(today);
  const msg = DAILY[(today.getFullYear() * 400 + today.getMonth() * 31 + today.getDate()) % DAILY.length];
  const [moods, setMoods] = useState<Record<string, string>>(() => { try { return JSON.parse(store.get('vida-moods', '{}')); } catch { return {}; } });
  const [letter, setLetter] = useState(() => store.get('vida-letter', DEFAULT_LETTER));
  const [qi, setQi] = useState(0); const [picked, setPicked] = useState<number | null>(null); const [score, setScore] = useState(0);
  const since = Number(store.get('vida-vip-at', '0')); const days = since ? Math.max(1, Math.ceil((Date.now() - since) / 86400000)) : 1;
  useEffect(() => { store.set('vida-letter', letter); }, [letter]);
  const setMood = (e: string) => { const next = { ...moods, [dayKey()]: e }; setMoods(next); store.set('vida-moods', JSON.stringify(next)); };
  const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 86400000); return { k: dayKey(d), d }; });
  const q = QUIZ[qi % QUIZ.length]; const done = qi >= QUIZ.length;
  if (done && score === QUIZ.length) { try { localStorage.setItem('moon-quiz-ace', '1'); } catch { /* ignore */ } }
  const card = 'glass-card p-5 sm:p-6';
  return <>
    <div className="page-heading"><div><span className="eyebrow">دنیای کوچک تو</span><h1>دنیای ماه 🌙</h1><p>پیام روزانه، فاز ماه، حال‌وهوا، خاطره و بازی</p></div></div>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className={card} data-testid="moon-card"><h2 className="font-bold">ماه امشب</h2><div className="mt-4 flex items-center gap-4"><span className="text-6xl">{m.e}</span><div><strong className="block">{m.n}</strong><small className="text-white/50">سن ماه: {fa(Math.round(m.age))} روز · {fa(days)}‌مین روز هدیه 🎁</small></div></div><p className="mt-5 rounded-2xl bg-fuchsia-400/10 p-4 text-sm leading-7 text-fuchsia-100">✨ {msg}</p></section>
      <section className={card} data-testid="mood-card"><h2 className="font-bold">امروز حالت چطوره؟</h2><div className="mt-4 flex justify-between">{MOODS.map(e => <button key={e} data-testid={`mood-${e}`} onClick={() => setMood(e)} className={`h-12 w-12 rounded-full text-2xl ${moods[dayKey()] === e ? 'bg-fuchsia-400/30 ring-2 ring-fuchsia-300' : 'bg-white/5'}`}>{e}</button>)}</div><div className="mt-5 flex justify-between text-center text-xs text-white/50">{last7.map(({ k, d }) => <div key={k}><div className="text-xl">{moods[k] || '·'}</div>{new Intl.DateTimeFormat('fa-IR', { weekday: 'short' }).format(d)}</div>)}</div></section>
      <section className={`${card} lg:col-span-2`} data-testid="people-card"><h2 className="font-bold">دو آدم خاص 💜</h2><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{PEOPLE.map(p => <div key={p.names[0]} className="rounded-2xl border border-white/10 bg-white/5 p-4"><strong className="text-fuchsia-200">{p.names[0]}</strong><p className="mt-2 text-sm leading-7 text-white/70">{p.text}</p></div>)}</div></section>
      <section className={card} data-testid="letter-card"><h2 className="font-bold">نامهٔ خاص ✉️</h2><textarea data-testid="letter-text" className="mt-3 min-h-[160px] w-full resize-none rounded-2xl bg-white/5 p-4 text-sm leading-8 outline-none" value={letter} onChange={e => setLetter(e.target.value)}/><small className="text-white/40">هر وقت خواستی عوضش کن؛ خودکار ذخیره می‌شود.</small></section>
      <section className={card} data-testid="quiz-card"><h2 className="font-bold">کوییز ویدا 🎮</h2>{done ? <div className="mt-4 text-center"><div className="text-4xl">🏆</div><p className="mt-2 text-sm">امتیاز تو: {fa(score)} از {fa(QUIZ.length)}</p><button className="primary-btn mt-4" onClick={() => { setQi(0); setScore(0); setPicked(null); }}>دوباره</button></div> : <><p className="mt-3 text-sm">{fa(qi + 1)}. {q.q}</p><div className="mt-3 space-y-2">{q.o.map((o, i) => <button key={o} disabled={picked !== null} onClick={() => { setPicked(i); if (i === q.a) setScore(s => s + 1); }} className={`list-row w-full ${picked !== null && i === q.a ? 'ring-2 ring-emerald-300' : picked === i ? 'ring-2 ring-rose-300' : ''}`}>{o}</button>)}</div>{picked !== null && <button className="small-btn mt-3" onClick={() => { setQi(qi + 1); setPicked(null); }}>بعدی ←</button>}</>}</section>
    </div>
  </>;
}
