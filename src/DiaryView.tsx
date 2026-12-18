import { useState } from 'react';
import { Moon, Notebook, Plus, Trash2 } from 'lucide-react';
import { dateFa } from './storage';

type Entry = { id: string; at: number; mood: string; title: string; text: string };
const MOODS = [
  { e: '😴', label: 'خواب عمیق' }, { e: '💭', label: 'رویایی' }, { e: '✨', label: 'معجزه‌آسا' },
  { e: '😐', label: 'معمولی' }, { e: '🌧', label: 'دلتنگ' }, { e: '🔥', label: 'پرالطوشه' },
];
const store = {
  load(): Entry[] { try { const v = JSON.parse(localStorage.getItem('moon-diary') || 'null'); return Array.isArray(v) ? v.filter((x: Entry) => x && typeof x.id === 'string') : []; } catch { return []; } },
  save(list: Entry[]) { try { localStorage.setItem('moon-diary', JSON.stringify(list)); } catch { /* ignore */ } },
};
const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** دفتر خواب و خاطره‌ها با تقویم ۳۰ روزهٔ شمسی و حال‌وهوا */
export default function DiaryView() {
  const [entries, setEntries] = useState<Entry[]>(store.load);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [mood, setMood] = useState('💭');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const commit = () => {
    const t = title.trim() || text.trim();
    if (!t) return;
    const entry: Entry = { id: editing?.id || crypto.randomUUID(), at: editing?.at || Date.now(), mood, title: title.trim(), text: text.trim() };
    const next = [entry, ...entries.filter(e => e.id !== entry.id)];
    setEntries(next); store.save(next);
    setEditing(null); setTitle(''); setText('');
  };
  const remove = (id: string) => { const next = entries.filter(e => e.id !== id); setEntries(next); store.save(next); };
  const last30 = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (29 - i)); return d; });
  const byDay = new Map(entries.map(e => [dayKey(e.at), e]));
  return <>
    <div className="page-heading"><div><span className="eyebrow">قله‌های نیمه‌شب</span><h1>دفتر خواب و خاطره 🌃</h1><p>رویاها و لحظه‌هایت را با حال‌وهوا ثبت کن</p></div></div>
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_360px]">
      <section className="glass-card p-5 sm:p-6" data-testid="diary-editor">
        <h2 className="font-bold">{editing ? 'ویرایش خاطره' : 'خاطرهٔ تازه'}</h2>
        <div className="mt-4 flex flex-wrap gap-2">{MOODS.map(m => <button key={m.e} data-testid={`diary-mood-${m.e}`} title={m.label} className={`h-11 w-11 rounded-full text-xl transition ${mood === m.e ? 'bg-fuchsia-400/30 ring-2 ring-fuchsia-300' : 'bg-white/5'}`} onClick={() => setMood(m.e)}>{m.e}</button>)}</div>
        <input data-testid="diary-title" className="field mt-4 w-full" value={title} onChange={e => setTitle(e.target.value)} placeholder="عنوان؛ مثلاً: پرواز با بالون ستاره‌ها"/>
        <textarea data-testid="diary-text" className="field mt-3 min-h-36 w-full resize-none leading-8" value={text} onChange={e => setText(e.target.value)} placeholder="خوابت را تعریف کن یا لحظهٔ امروزت را نگه دار..."/>
        <div className="mt-3 flex gap-2"><button data-testid="diary-save" className="primary-btn" onClick={commit} disabled={!title.trim() && !text.trim()}><Plus size={17}/> ذخیره در دفتر</button>{editing && <button className="small-btn" onClick={() => { setEditing(null); setTitle(''); setText(''); }}>انصراف</button>}</div>
      </section>
      <section className="glass-card p-5 sm:p-6" data-testid="diary-calendar">
        <h2 className="mb-4 flex items-center gap-2 font-bold"><Moon size={19} className="text-fuchsia-300"/> ماهِ گذشتهٔ تو</h2>
        <div className="grid grid-cols-6 gap-2">{last30.map(d => {
          const k = dayKey(d.getTime());
          const e = byDay.get(k);
          const isToday = k === dayKey(Date.now());
          return <button key={k} className={`day-cell ${isToday ? 'today' : ''} ${e ? 'has-entry' : ''}`} data-testid={`diary-day-${k}`} onClick={() => e && setEditing(e)} title={e ? `${e.mood} ${e.title}` : undefined}><span className="text-xs">{e ? e.mood : '·'}</span><small>{new Intl.DateTimeFormat('fa-IR', { day: 'numeric' }).format(d)}</small></button>;
        })}</div>
        <p className="mt-4 text-xs leading-6 text-white/40">هر خانه یک روز است؛ روزهای دارای خاطره با درخشش مشخص‌اند و با لمس باز می‌شوند. ✨</p>
      </section>
    </div>
    {entries.length > 0 && <section className="glass-card mt-5 p-5 sm:p-6" data-testid="diary-list">
      <h2 className="mb-4 flex items-center gap-2 font-bold"><Notebook size={19} className="text-fuchsia-300"/> {entries.length.toLocaleString('fa-IR')} خاطرهٔ ثبت‌شده</h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{[...entries].sort((a, b) => b.at - a.at).map(e => <div key={e.id} data-testid={`diary-entry-${e.id}`} className="diary-entry rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-start justify-between gap-2"><strong className="min-w-0 flex-1 truncate text-sm">{e.mood} {e.title || 'بی‌عنوان'}</strong><span className="shrink-0 text-[11px] text-white/40">{dateFa(e.at)}</span></div>
        <p className="mt-2 line-clamp-3 text-sm leading-7 text-white/65">{e.text}</p>
        <div className="mt-3 flex gap-2"><button className="small-btn" onClick={() => { setEditing(e); setMood(e.mood); setTitle(e.title); setText(e.text); }}>ویرایش</button><button className="small-btn text-rose-300" onClick={() => remove(e.id)}><Trash2 size={15}/> حذف</button></div>
      </div>)}</div>
    </section>}
  </>;
}
