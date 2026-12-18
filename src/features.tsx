import { useEffect, useRef, useState } from 'react';
import { Flame, Heart, Pause, Play, Plus, RotateCcw, Sparkles, Star, Trash2, Volume2 } from 'lucide-react';
import { QUOTES, FORTUNES } from './quotes';
import { TRACKS, TrackId, chime, currentTrack, spectrum, subscribeAudio, toggleTrack } from './audio';
import { Progress, dayKey, loadProgress, saveProgress, BADGES, BadgeContext, earnedBadges } from './achievements';
import { ProgressRing, celebrate } from './effects';
import { dateFa } from './storage';

const store = {
  get<T>(k: string, d: T): T { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};

/* ---------- نقل‌قول روز و کارت فلیپ ---------- */
export function QuoteCard() {
  const [mood, setMood] = useState<string>('همه');
  const [i, setI] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const [flipped, setFlipped] = useState(false);
  const [favs, setFavs] = useState<number[]>(() => store.get<number[]>('moon-fav-quotes', []));
  const q = QUOTES[i % QUOTES.length];
  const inFav = favs.includes(i);
  const toggleFav = () => {
    const next = inFav ? favs.filter(x => x !== i) : [...favs, i];
    setFavs(next); store.set('moon-fav-quotes', next);
    const p = loadProgress(); saveProgress({ ...p, quotesFaved: next.length });
    if (!inFav) chime('tap');
  };
  const nextQuote = () => { setFlipped(true); setTimeout(() => { setI(v => v + 1); setFlipped(false); }, 340); };
  return <section className="glass-card p-5 sm:p-6" data-testid="quote-card">
    <div className="section-heading mb-4"><div><span className="eyebrow">حالِ دل امروز</span><h2 className="text-lg font-bold">نقل‌قول ماه</h2></div>
      <div className="flex flex-wrap gap-1.5">{['همه', 'عشق', 'انگیزه', 'آرامش', 'رویا', 'شجاعت'].map(m => <button key={m} data-testid={`quote-mood-${m}`} className={`chip ${mood === m ? 'chip-active' : ''}`} onClick={() => { setMood(m); setI(0); }}>{m}</button>)}</div>
    </div>
    <div className={`flip-scene ${flipped ? 'flipped' : ''}`} onClick={nextQuote} role="button" aria-label="نقل‌قول بعدی">
      <div className="flip-card">
        <div className="flip-face front"><Sparkles size={18} className="text-fuchsia-300"/><p className="quote-text">{q.t}</p><small className="mt-3 block text-white/40">دستهٔ {q.m} · برای متن بعدی لمس کن</small></div>
        <div className="flip-face back"><Star size={18} className="text-fuchsia-300"/><p className="quote-text">قلبت را روشن نگه دار؛ این هم قشنگ‌ترین کار دنیاست. 💜</p></div>
      </div>
    </div>
    <div className="mt-4 flex items-center justify-between">
      <button data-testid="quote-fav" className={`small-btn ${inFav ? 'text-rose-300' : ''}`} onClick={toggleFav}><Heart size={16} fill={inFav ? 'currentColor' : 'none'}/> {favs.length.toLocaleString('fa-IR')} علاقه‌مندی</button>
      <button data-testid="quote-next" className="small-btn" onClick={nextQuote}>نقل‌قول بعدی ←</button>
    </div>
  </section>;
}

/* ---------- شیشهٔ آرزوها ---------- */
export function WishJar() {
  const [wishes, setWishes] = useState<string[]>(() => store.get<string[]>('moon-wishes', []));
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const add = () => { const t = draft.trim(); if (!t) return; const next = [...wishes, t]; setWishes(next); store.set('moon-wishes', next); setDraft(''); chime('tap'); };
  const remove = (i: number) => { const next = wishes.filter((_, x) => x !== i); setWishes(next); store.set('moon-wishes', next); };
  const grant = () => {
    if (!wishes.length) return;
    const i = Math.floor(Math.random() * wishes.length);
    setOpen(wishes[i]);
    const p = loadProgress(); saveProgress({ ...p, wishesGranted: p.wishesGranted + 1 });
    chime('win');
  };
  return <section className="glass-card p-5 sm:p-6" data-testid="wish-jar">
    <div className="section-heading mb-4"><div><span className="eyebrow">شیشهٔ جادویی</span><h2 className="text-lg font-bold">شیشهٔ آرزوها 🫙</h2></div><span className="text-xs text-white/45">{fa(wishes.length)} آرزو در شیشه</span></div>
    <div className="flex gap-2"><input data-testid="wish-input" className="field min-w-0 flex-1" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="یک آرزو در شیشه بگذار..."/><button data-testid="wish-add" className="primary-btn" onClick={add} disabled={!draft.trim()}><Plus size={17}/></button></div>
    {open && <div className="wish-reveal mt-5 rounded-2xl border border-fuchsia-300/30 bg-fuchsia-400/10 p-5 text-center" data-testid="wish-reveal"><p className="text-lg leading-9 font-bold text-fuchsia-100">{open}</p><button className="small-btn mt-3" onClick={() => setOpen(null)}>بستن</button></div>}
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button data-testid="wish-grant" className="primary-btn" onClick={grant} disabled={!wishes.length}> یک آرزو را باز کن ✨</button>
      <span className="text-xs text-white/40">هر بار یکی از آرزوهای شیشه‌ات تصادفی باز می‌شود.</span>
    </div>
    {wishes.length > 0 && <ul className="mt-4 space-y-1.5">{wishes.map((w, i) => <li key={i} className="list-row" data-testid={`wish-item-${i}`}><Star size={15} className="text-fuchsia-300"/><span className="min-w-0 flex-1 truncate">{w}</span><button className="icon-btn" aria-label="حذف آرزو" onClick={() => remove(i)}><Trash2 size={15}/></button></li>)}</ul>}
  </section>;
}
const fa = (n: number) => n.toLocaleString('fa-IR');

/* ---------- فال ماه ---------- */
export function Fortune() {
  const today = dayKey();
  const saved = store.get<{ day: string; text: string }>('moon-fortune', { day: '', text: '' });
  const [text, setText] = useState(saved.day === today ? saved.text : '');
  const draw = () => {
    const t = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    setText(t); store.set('moon-fortune', { day: today, text: t });
    chime('win');
  };
  return <section className="glass-card p-5 sm:p-6" data-testid="fortune-card">
    <div className="section-heading mb-4"><div><span className="eyebrow">راز ابرها</span><h2 className="text-lg font-bold">فال ماه 🌙</h2></div></div>
    <div className={`fortune-stage ${text ? 'revealed' : ''}`}>
      <div className="fortune-moon">🌗</div>
      {text ? <p className="fortune-text" data-testid="fortune-text">{text}</p> : <p className="text-sm text-white/50">هر شب یک فالِ تازه؛ ماه امروز چیزی برایت دارد. ✨</p>}
    </div>
    <button data-testid="fortune-draw" className="primary-btn mt-4" onClick={draw}>{text ? 'فال امروز را دوباره ببین' : 'فال بگیر'}</button>
    {text && <small className="mt-3 block text-white/40">فال امروزت را دیدی؛ فردا تازه می‌شود. 💜</small>}
  </section>;
}

/* ---------- شمارش معکوس روزهای خاص ---------- */
type SpecialDay = { id: string; title: string; at: number };
export function Countdown() {
  const [days, setDays] = useState<SpecialDay[]>(() => store.get<SpecialDay[]>('moon-days', []));
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const add = () => {
    const t = title.trim();
    if (!t || !date) return;
    const at = new Date(`${date}T12:00:00`).getTime();
    if (!Number.isFinite(at)) return;
    const next = [...days, { id: crypto.randomUUID(), title: t, at }].sort((a, b) => a.at - b.at);
    setDays(next); store.set('moon-days', next); setTitle(''); setDate(''); chime('tap');
  };
  const remove = (id: string) => { const next = days.filter(d => d.id !== id); setDays(next); store.set('moon-days', next); };
  return <section className="glass-card p-5 sm:p-6" data-testid="countdown-card">
    <div className="section-heading mb-4"><div><span className="eyebrow">شمارش معکوس</span><h2 className="text-lg font-bold">روزهای خاص تو 🎉</h2></div></div>
    <div className="flex flex-wrap gap-2"><input data-testid="countdown-title" className="field min-w-0 flex-1" value={title} onChange={e => setTitle(e.target.value)} placeholder="مثلاً: تولد، سالگرد، قرار مهم..."/><input data-testid="countdown-date" className="field w-40" type="date" value={date} onChange={e => setDate(e.target.value)}/><button data-testid="countdown-add" className="primary-btn" onClick={add} disabled={!title.trim() || !date}><Plus size={17}/></button></div>
    {days.length ? <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{days.map(d => {
      const left = Math.ceil((d.at - Date.now()) / 86400000);
      const passed = left < 0;
      return <div key={d.id} data-testid={`countdown-${d.id}`} className="count-chip relative overflow-hidden rounded-2xl border border-fuchsia-300/20 bg-gradient-to-bl from-fuchsia-400/10 to-purple-500/10 p-4">
        <strong className="block truncate text-sm">{d.title}</strong>
        <div className="mt-2 flex items-baseline gap-2"><span className="flip-num">{fa(Math.abs(left))}</span><small className="text-white/50">{passed ? 'روز گذشته' : 'روز مانده'}</small></div>
        <small className="mt-1 block text-white/40">{dateFa(d.at)}{passed ? ' · مبارک بود 🎂' : ''}</small>
        <button className="icon-btn absolute left-2 top-2" aria-label="حذف" onClick={() => remove(d.id)}><Trash2 size={14}/></button>
      </div>;})}</div> : <p className="empty-small">هنوز روز خاصی اضافه نشده؛ تولد یا سالگرد مهمت را ثبت کن. 🎁</p>}
  </section>;
}

/* ---------- صداساز محیطی + ویژوالایزر ---------- */
export function Soundscapes() {
  const [playing, setPlaying] = useState<TrackId | null>(currentTrack());
  const [err, setErr] = useState('');
  const barsRef = useRef<HTMLDivElement>(null);
  useEffect(() => subscribeAudio(() => setPlaying(currentTrack())), []);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const out = new Uint8Array(32);
    const tick = () => {
      const el = barsRef.current;
      if (el && spectrum(out)) {
        const kids = el.children;
        for (let i = 0; i < kids.length; i++) (kids[i] as HTMLElement).style.setProperty('--h', `${8 + out[i] / 255 * 92}%`);
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  const toggle = (id: TrackId) => toggleTrack(id).catch(() => setErr('پخش صدا روی این دستگاه ممکن نشد.'));
  return <section className="glass-card p-5 sm:p-6" data-testid="soundscape-card">
    <div className="section-heading mb-4"><div><span className="eyebrow">آسایش گوش‌ها</span><h2 className="text-lg font-bold">صداهای آرامش 🎧</h2></div>{playing && <span className="flex items-center gap-1 text-xs text-fuchsia-200"><Volume2 size={14} className="beat"/> در حال پخش</span>}</div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{TRACKS.map(t => <button key={t.id} data-testid={`sound-${t.id}`} className={`sound-btn ${playing === t.id ? 'sound-active' : ''}`} onClick={() => toggle(t.id)}><span className="text-xl">{t.emoji}</span><span className="mt-1 block text-xs font-bold">{t.name}</span></button>)}</div>
    {playing && <div ref={barsRef} className="visualizer mt-4" aria-hidden="true">{Array.from({ length: 32 }, (_, i) => <span key={i}/>)}</div>}
    {err && <p className="mt-3 text-xs text-rose-300">{err}</p>}
    <small className="mt-3 block text-white/40">فایل‌های صوتی کاملاً آفلاین داخل برنامه‌اند؛ صدای امروزِ آرامش را انتخاب کن.</small>
  </section>;
}

/* ---------- تایمر تمرکز ---------- */
export function FocusTimer({ onSession }: { onSession?: () => void }) {
  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [run, setRun] = useState(false);
  const doneRef = useRef(false);
  useEffect(() => { if (!run) { setLeft(minutes * 60); doneRef.current = false; } }, [minutes, run]);
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => {
      setLeft(v => {
        if (v <= 1) {
          clearInterval(t);
          if (!doneRef.current) { doneRef.current = true; chime('done'); onSession?.(); }
          setRun(false);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [run, onSession]);
  const pct = 1 - left / Math.max(1, minutes * 60);
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  return <section className="glass-card p-5 sm:p-6" data-testid="focus-timer">
    <div className="section-heading mb-4"><div><span className="eyebrow">مدار تمرکز</span><h2 className="text-lg font-bold">تایمر تمرکز ⏱</h2></div></div>
    <div className="flex flex-wrap items-center gap-6">
      <div className="focus-orbit" style={{ ['--p' as string]: pct }}>
        <div className="focus-center"><span className="text-2xl font-black tabular-nums ltr">{mm}:{ss}</span><small className="mt-1 block text-white/40">{run ? 'در حال تمرکز...' : 'آمادهٔ شروع'}</small></div>
        <span className="focus-moon">🌙</span>
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap gap-2">{[10, 15, 25, 45].map(m => <button key={m} data-testid={`focus-${m}`} className={`chip ${minutes === m ? 'chip-active' : ''}`} disabled={run} onClick={() => setMinutes(m)}>{fa(m)} دقیقه</button>)}</div>
        <div className="flex gap-2">
          <button data-testid="focus-toggle" className="primary-btn" onClick={() => { setRun(r => !r); chime('tap'); }}>{run ? <><Pause size={16}/> توقف</> : <><Play size={16}/> شروع تمرکز</>}</button>
          <button data-testid="focus-reset" className="small-btn" onClick={() => { setRun(false); setLeft(minutes * 60); }}><RotateCcw size={16}/></button>
        </div>
        <p className="text-xs leading-6 text-white/40">هر جلسهٔ کامل، یک جلسهٔ تمرکز به پیشرفتت اضافه می‌کند و با زنگ آرام خبر می‌دهد.</p>
      </div>
    </div>
  </section>;
}

/* ---------- صفحهٔ لحظه‌های ماه ---------- */
export default function Moments({ onSession }: { onSession?: () => void }) {
  return <>
    <div className="page-heading"><div><span className="eyebrow">لحظه‌های کوچکِ شیرین</span><h1>لحظه‌های ماه ✨</h1><p>نقل‌قول، آرزو، فال، شمارش معکوس و صدای آرامش</p></div></div>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <QuoteCard/><Fortune/><WishJar/><Countdown/><Soundscapes/><FocusTimer onSession={onSession}/>
    </div>
  </>;
}

/* ---------- نمای پیشرفت و آمار ---------- */
export function StatsView({ progress, onGoal, ctx }: { progress: Progress; onGoal: (g: number) => void; ctx: BadgeContext }) {
  const [p, setP] = useState(progress);
  const [st, setSt] = useState(0);
  useEffect(() => setP(progress), [progress]);
  useEffect(() => { import('./achievements').then(m => setSt(m.streak(progress.readDays))); }, [progress.readDays]);
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); const k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; return { k, d, n: p.pagesByDay[k] || 0 }; });
  const maxN = Math.max(10, ...last14.map(x => x.n));
  const todayPages = p.pagesByDay[dayKey()] || 0;
  const totalPages = Object.values(p.pagesByDay).reduce((a, b) => a + b, 0);
  const earned = earnedBadges(p, ctx);
  return <>
    <div className="page-heading"><div><span className="eyebrow">مسیر تو در آسمان</span><h1>پیشرفت من 🚀</h1><p>استریک، هدف روزانه، آمار مطالعه و نشان‌های افتخار</p></div></div>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className="glass-card flex flex-wrap items-center gap-6 p-5 sm:p-6" data-testid="streak-card">
        <div className="streak-flame"><Flame size={30}/></div>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">استریک مطالعه</h2>
          <p className="mt-1 text-4xl font-black text-fuchsia-200">{fa(st)} <span className="text-base font-bold text-white/60">روز پیاپی</span></p>
          <p className="mt-2 text-xs leading-6 text-white/45">{st > 0 ? 'آفرین! هر روز حتی چند صفحه بخوان تا ماهِ پیشرفتت کامل بماند. 🔥' : 'امروز اولین روز استریک می‌تواند باشد؛ یک رمان باز کن.'}</p>
        </div>
        <ProgressRing value={Math.min(1, todayPages / Math.max(1, p.goal))} label={`${fa(todayPages)}/${fa(p.goal)}`}/>
      </section>
      <section className="glass-card p-5 sm:p-6" data-testid="goal-card">
        <div className="section-heading mb-4"><div><span className="eyebrow">هدفِ امروز</span><h2 className="text-lg font-bold">هدف صفحهٔ روزانه 🎯</h2></div></div>
        <div className="flex flex-wrap gap-2">{[5, 10, 20, 30, 50].map(g => <button key={g} data-testid={`goal-${g}`} className={`chip ${p.goal === g ? 'chip-active' : ''}`} onClick={() => { onGoal(g); setP({ ...p, goal: g }); chime('tap'); }}>{fa(g)} صفحه</button>)}</div>
        <p className="mt-4 text-xs leading-6 text-white/45">امروز {fa(todayPages)} صفحه خوانده‌ای{todayPages >= p.goal ? ' و هدفت را پر زدی! 🎉' : `؛ تا هدف ${fa(p.goal)} صفحه‌ای ${fa(Math.max(0, p.goal - todayPages))} صفحه مانده.`}</p>
        <button data-testid="goal-celebrate" className="small-btn mt-3" onClick={e => celebrate(e.clientX, e.clientY)}>جشنِ ذره‌ای ✨</button>
      </section>
      <section className="glass-card p-5 sm:p-6 lg:col-span-2" data-testid="chart-card">
        <div className="section-heading mb-4"><div><span className="eyebrow">دو هفتهٔ گذشته</span><h2 className="text-lg font-bold">نمودار مطالعه 📊</h2></div><span className="text-xs text-white/45">مجموع {fa(totalPages)} صفحه</span></div>
        <div className="flex h-40 items-end justify-between gap-1.5">{last14.map(({ k, d, n }) => <div key={k} className="bar-col" title={`${fa(n)} صفحه`}><span className="bar" style={{ height: `${Math.max(4, n / maxN * 100)}%` }}/><small>{new Intl.DateTimeFormat('fa-IR', { weekday: 'narrow' }).format(d)}</small></div>)}</div>
      </section>
      <section className="glass-card p-5 sm:p-6 lg:col-span-2" data-testid="badges-card">
        <div className="section-heading mb-4"><div><span className="eyebrow">گنجینهٔ نشان‌ها</span><h2 className="text-lg font-bold">نشان‌های افتخار 🏅</h2></div><span className="text-xs text-white/45">{fa(earned.length)} از {fa(BADGES.length)} نشان</span></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">{BADGES.map(b => <div key={b.id} data-testid={`badge-${b.id}`} className={`badge ${earned.includes(b.id) ? 'badge-on' : ''}`}><span className="text-2xl">{b.emoji}</span><strong className="mt-1 block text-xs">{b.name}</strong><small className="mt-0.5 block text-[10px] leading-4 text-white/40">{b.desc}</small></div>)}</div>
      </section>
    </div>
  </>;
}
