import { useMemo, useState } from 'react';
import { Palette, StickyNote, BookOpen } from 'lucide-react';
import { Book, Note, Artwork, fa } from './storage';

type SkyItem = { id: string; kind: 'book' | 'note' | 'art'; label: string; x: number; y: number; size: number };

/** موقعیت ثابتِ ستاره بر اساس شناسه (بدون تفاوت بین رندرها) */
function spot(id: string, salt: number) {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const x = 8 + (h % 84), y = 10 + ((h >>> 8) % 76);
  return { x, y };
}

/** آسمان قصه‌ها: کتاب‌ها، یادداشت‌ها و آثارت به شکل صورت فلکی درخشان 🌌 */
export default function SkyView({ books, notes, arts, onOpenBook, onOpenNotes, onOpenArts }: { books: Book[]; notes: Note[]; arts: Artwork[]; onOpenBook: (b: Book) => void; onOpenNotes: () => void; onOpenArts: () => void }) {
  const [tip, setTip] = useState<SkyItem | null>(null);
  const [layer, setLayer] = useState<'all' | 'book' | 'note' | 'art'>('all');
  const items = useMemo<SkyItem[]>(() => [
    ...books.map(b => ({ id: b.id, kind: 'book' as const, label: b.title, ...spot(b.id, 7), size: 3.4 })),
    ...notes.map(n => ({ id: n.id, kind: 'note' as const, label: (n.text.split('\n')[0] || 'یادداشت').slice(0, 40), ...spot(n.id, 13), size: 2.4 })),
    ...arts.map(a => ({ id: a.id, kind: 'art' as const, label: a.title, ...spot(a.id, 29), size: 2.8 })),
  ], [books, notes, arts]);
  const shown = layer === 'all' ? items : items.filter(i => i.kind === layer);
  const booksShown = shown.filter(i => i.kind === 'book');
  const open = (item: SkyItem) => {
    if (item.kind === 'book') { const b = books.find(x => x.id === item.id); if (b) onOpenBook(b); }
    else if (item.kind === 'note') onOpenNotes();
    else onOpenArts();
  };
  return <>
    <div className="page-heading"><div><span className="eyebrow">نقشهٔ آسمان شخصی تو</span><h1>آسمان قصه‌ها 🌌</h1><p>هر کتاب، یادداشت و اثرِ تو یک ستاره است</p></div>
      <div className="flex flex-wrap gap-2">
        {[['all', 'همه'], ['book', 'کتاب‌ها'], ['note', 'یادداشت‌ها'], ['art', 'آثار']].map(([id, label]) => <button key={id} data-testid={`sky-layer-${id}`} className={`chip ${layer === id ? 'chip-active' : ''}`} onClick={() => setLayer(id as typeof layer)}>{label}</button>)}
      </div>
    </div>
    <section className="glass-card sky-map relative overflow-hidden p-2" data-testid="sky-map">
      <div className="sky-nebula" aria-hidden="true"/>
      <svg viewBox="0 0 100 100" className="sky-svg" role="img" aria-label="صورت فلکی قصه‌های من">
        {booksShown.length > 1 && booksShown.slice(0, -1).map((a, i) => { const b = booksShown[i + 1]; return <line key={a.id} className="sky-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>; })}
        {shown.map(item => <g key={item.id} className="sky-star" onClick={() => open(item)} onMouseEnter={() => setTip(item)} onMouseLeave={() => setTip(null)} style={{ cursor: 'pointer' }}>
          <circle cx={item.x} cy={item.y} r={item.size * 1.7} className="sky-halo" style={{ animationDelay: `${(parseInt(item.id.slice(0, 4), 36) % 30) / 10}s` }}/>
          <circle cx={item.x} cy={item.y} r={item.size * .62} className="sky-dot"/>
        </g>)}
      </svg>
      {tip && <div className="sky-tip" data-testid="sky-tip">{tip.kind === 'book' ? <BookOpen size={14}/> : tip.kind === 'note' ? <StickyNote size={14}/> : <Palette size={14}/>}{tip.label}</div>}
      {!items.length && <div className="empty-state"><span className="empty-icon">✦</span><h3>آسمانت هنوز خالی است</h3><p>رمان، یادداشت یا نقاشی اضافه کن تا ستاره‌هایش روشن شوند.</p></div>}
      <div className="flex flex-wrap items-center gap-4 border-t border-white/10 p-4 text-xs text-white/50">
        <span className="flex items-center gap-1"><BookOpen size={15} className="text-fuchsia-300"/> {fa(books.length)} ستارهٔ کتاب</span>
        <span className="flex items-center gap-1"><StickyNote size={15} className="text-fuchsia-300"/> {fa(notes.length)} ستارهٔ یادداشت</span>
        <span className="flex items-center gap-1"><Palette size={15} className="text-fuchsia-300"/> {fa(arts.length)} ستارهٔ اثر</span>
        <span className="ms-auto">روی هر ستاره بزن تا قصه‌اش باز شود. ✨</span>
      </div>
    </section>
  </>;
}
