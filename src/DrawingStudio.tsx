import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Eraser, Heart, Pencil, Redo2, RotateCcw, Save, Sparkles, Star, Stamp, Undo2, Wand2 } from 'lucide-react';
import { Artwork, Stroke, downloadBlob, fa, saveLocalFile } from './storage';

const W = 1100, H = 700;
type Brush = 'plain' | 'neon' | 'rainbow' | 'glitter' | 'stamp';
const STAMPS = ['⭐', '🌙', '💜', '✨', '🌸', '🦋', '☁️', '💫'];

/** نقاط تقارنی برای حالت مندلا: دور مرکز می‌چرخند و قرینه هم می‌شوند */
function symmetricPoints(p: { x: number; y: number }, s: number) {
  if (s <= 1) return [p];
  if (s === 2) return [p, { x: W - p.x, y: p.y }];
  if (s === 4) return [p, { x: W - p.x, y: p.y }, { x: p.x, y: H - p.y }, { x: W - p.x, y: H - p.y }];
  const cx = W / 2, cy = H / 2, out: { x: number; y: number }[] = [];
  for (let k = 0; k < s; k++) {
    const a = 2 * Math.PI * k / s;
    const dx = p.x - cx, dy = p.y - cy;
    out.push({ x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) });
    out.push({ x: cx - (dx * Math.cos(a) - dy * Math.sin(a)), y: cy + dx * Math.sin(a) + dy * Math.cos(a) });
  }
  return out;
}

function strokeStyleFor(ctx: CanvasRenderingContext2D, stroke: Stroke, i = 0) {
  ctx.strokeStyle = stroke.brush === 'rainbow' ? `hsl(${(i * 4) % 360} 85% 68%)` : stroke.color;
  ctx.fillStyle = ctx.strokeStyle;
}

function drawSegment(ctx: CanvasRenderingContext2D, stroke: Stroke, a: { x: number; y: number }, b: { x: number; y: number }, i: number) {
  ctx.save();
  ctx.globalCompositeOperation = stroke.eraser ? 'destination-out' : 'source-over';
  strokeStyleFor(ctx, stroke, i);
  ctx.lineWidth = stroke.size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!stroke.eraser && stroke.brush === 'neon') { ctx.shadowColor = stroke.color; ctx.shadowBlur = stroke.size * 1.6; }
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.restore();
}

function paint(ctx: CanvasRenderingContext2D, strokes: Stroke[], background: 'light' | 'dark', includeBackground: boolean) {
  ctx.clearRect(0, 0, W, H);
  if (includeBackground) { ctx.fillStyle = background === 'dark' ? '#181326' : '#ffffff'; ctx.fillRect(0, 0, W, H); }
  for (const stroke of strokes) {
    const first = stroke.points[0];
    if (!first) continue;
    const sym = stroke.symmetry || 1;
    const spots = symmetricPoints(first, sym);
    // مهر (استمپ): یک ایموجی در نقطه
    if (stroke.brush === 'stamp' && stroke.stamp) {
      for (const s of spots) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = `${stroke.size * 6}px serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = '#d66cf5aa'; ctx.shadowBlur = stroke.size;
        ctx.fillText(stroke.stamp, s.x, s.y);
        ctx.restore();
      }
      continue;
    }
    if (stroke.points.length === 1) {
      for (const s of spots) {
        ctx.save();
        ctx.globalCompositeOperation = stroke.eraser ? 'destination-out' : 'source-over';
        strokeStyleFor(ctx, stroke, 0);
        ctx.beginPath(); ctx.arc(s.x, s.y, stroke.size / 2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      continue;
    }
    for (let i = 1; i < stroke.points.length; i++) {
      const a = stroke.points[i - 1], b = stroke.points[i];
      for (const sa of symmetricPoints(a, sym)) for (const sb of symmetricPoints(b, sym)) drawSegment(ctx, stroke, sa, sb, i);
    }
    // برق‌انداز: خرده‌های درخشان کنار خط
    if (!stroke.eraser && stroke.brush === 'glitter') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of stroke.points) {
        if (Math.random() > .12) continue;
        for (const s of symmetricPoints(p, sym)) {
          ctx.fillStyle = ['#fff', '#f2b6ff', '#ffd98a'][Math.floor(Math.random() * 3)];
          ctx.beginPath(); ctx.arc(s.x + (Math.random() - .5) * stroke.size * 3, s.y + (Math.random() - .5) * stroke.size * 3, Math.random() * 1.6 + .4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
  }
}
export default function DrawingStudio({ type, saved, onClose, onSave, onError }: { type: 'drawing' | 'signature'; saved?: Artwork | null; onClose: () => void; onSave: (art: Artwork) => void; onError: (message: string) => void }) {
  const [strokes, setStrokes] = useState<Stroke[]>(saved?.strokes || []);
  const [redo, setRedo] = useState<Stroke[]>([]);
  const [color, setColor] = useState(type === 'signature' ? '#dc5aab' : '#e871ec');
  const [size, setSize] = useState(5);
  const [eraser, setEraser] = useState(false);
  const [brush, setBrush] = useState<Brush>('plain');
  const [symmetry, setSymmetry] = useState(1);
  const [stamp, setStamp] = useState(STAMPS[0]);
  const [background, setBackground] = useState<'light' | 'dark'>(saved?.background || 'light');
  const [title, setTitle] = useState(saved?.title || (type === 'signature' ? 'امضای Vida' : 'نقاشی تازه'));
  const [dirty, setDirty] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const active = useRef<Stroke | null>(null);
  const redraw = useCallback(() => { const ctx = canvas.current?.getContext('2d'); if (ctx) paint(ctx, strokes, background, false); }, [strokes, background]);
  useEffect(() => { redraw(); }, [redraw]);
  const point = (event: React.PointerEvent<HTMLCanvasElement>) => { const rect = event.currentTarget.getBoundingClientRect(); return { x: (event.clientX - rect.left) / rect.width * W, y: (event.clientY - rect.top) / rect.height * H }; };
  function start(event: React.PointerEvent<HTMLCanvasElement>) {
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); drawing.current = true;
    active.current = { color, size, eraser, points: [point(event)], brush, symmetry, stamp: brush === 'stamp' ? stamp : undefined };
    setDirty(true);
    if (brush === 'stamp') { end(); }
  }
  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !active.current || !canvas.current || brush === 'stamp') return;
    const next = point(event), stroke = active.current, prev = stroke.points.at(-1)!;
    stroke.points.push(next);
    const ctx = canvas.current.getContext('2d');
    if (!ctx) return;
    const i = stroke.points.length - 1;
    for (const sa of symmetricPoints(prev, stroke.symmetry || 1)) for (const sb of symmetricPoints(next, stroke.symmetry || 1)) drawSegment(ctx, stroke, sa, sb, i);
  }
  function end() {
    if (!drawing.current || !active.current) return;
    drawing.current = false;
    const finished = active.current;
    active.current = null;
    if (finished.points.length) { setStrokes(current => [...current, finished]); setRedo([]); }
  }
  function undo() { if (!strokes.length) return; setRedo(r => [...r, strokes.at(-1)!]); setStrokes(s => s.slice(0, -1)); setDirty(true); }
  function redoStroke() { if (!redo.length) return; setStrokes(s => [...s, redo.at(-1)!]); setRedo(r => r.slice(0, -1)); setDirty(true); }
  async function imageBlob(): Promise<Blob> {
    const output = document.createElement('canvas'); output.width = W; output.height = H;
    const ctx = output.getContext('2d')!;
    paint(ctx, strokes, background, false);
    ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = background === 'dark' ? '#181326' : '#ffffff'; ctx.fillRect(0, 0, W, H);
    return new Promise((resolve, reject) => output.toBlob(blob => blob ? resolve(blob) : reject(new Error('خروجی نقاشی آماده نشد.')), 'image/png'));
  }
  async function save() {
    try {
      const id = saved?.id || crypto.randomUUID();
      const blob = await imageBlob();
      await saveLocalFile(`art-${id}.png`, blob);
      onSave({ id, title: title.trim() || 'بدون عنوان', strokes, background, type, updatedAt: Date.now() });
      setDirty(false);
    } catch (error) { onError(error instanceof Error ? error.message : 'ذخیره‌سازی ممکن نشد.'); }
  }
  async function exportImage() { try { downloadBlob(await imageBlob(), `${title.trim() || 'Vida'}.png`); } catch { onError('ساخت تصویر ممکن نشد.'); } }
  const brushChip = (id: Brush, label: string, Icon: typeof Pencil) => <button data-testid={`brush-${id}`} className={`small-btn ${!eraser && brush === id ? 'tool-active' : ''}`} onClick={() => { setBrush(id); setEraser(false); }}><Icon size={16}/> {label}</button>;
  return <div className="fixed inset-0 z-40 flex flex-col bg-[#12101d] text-white" data-testid="drawing-studio">
    <header className="reader-top flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-8"><button data-testid="close-studio" className="icon-btn" onClick={() => { if (!dirty || confirm('تغییرات ذخیره‌نشده کنار گذاشته شوند؟')) onClose(); }} aria-label="بازگشت"><ArrowRight size={21}/></button><div className="min-w-0 flex-1"><h2 className="font-bold">{type === 'signature' ? 'امضای Vida ❤️' : 'استودیوی نقاشی'}</h2><p className="text-xs text-white/50">{type === 'signature' ? 'ردی از عشق، به خط خودت' : 'قلم‌های جادویی، تقارن مندلا و مهر ستاره‌ای'}</p></div>{type === 'signature' && <Heart size={22} className="text-pink-400" fill="currentColor"/>}</header>
    <div className="flex-1 overflow-auto px-4 py-5 sm:px-8"><div className="mx-auto max-w-5xl"><div className="mb-4 flex flex-wrap items-center gap-2"><input data-testid="art-title" className="field min-w-0 flex-1 sm:max-w-xs" value={title} onChange={e => { setTitle(e.target.value); setDirty(true); }} aria-label="نام اثر"/><span className="text-xs text-white/40">{fa(W)} × {fa(H)}</span></div><div className={`overflow-hidden rounded-2xl border border-white/15 shadow-[0_16px_70px_#0008] ${background === 'light' ? 'bg-white' : 'bg-[#181326]'}`}><canvas data-testid="paint-canvas" ref={canvas} width={W} height={H} className="block w-full touch-none cursor-crosshair" style={{ aspectRatio: `${W}/${H}` }} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/></div></div></div>
    <div className="reader-bottom border-t border-white/10 bg-[#211a31] px-3 py-3 sm:px-8"><div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
      <button data-testid="pen-tool" className={`small-btn ${!eraser && brush === 'plain' ? 'tool-active' : ''}`} onClick={() => { setBrush('plain'); setEraser(false); }}><Pencil size={17}/> {type === 'drawing' ? 'قلم' : 'امضا'}</button>
      {brushChip('neon', 'نئون', Wand2)}
      {brushChip('rainbow', 'رنگین‌کمان', Star)}
      {brushChip('glitter', 'برق‌انداز', Sparkles)}
      {brushChip('stamp', 'مهر', Stamp)}
      <input data-testid="paint-color" type="color" className="h-11 w-11 cursor-pointer rounded-xl border border-white/20 bg-transparent p-1" value={color} onChange={e => { setColor(e.target.value); setEraser(false); }} aria-label="رنگ قلم"/>
      <label className="flex items-center gap-2 text-xs text-white/70">ضخامت <input data-testid="paint-size" type="range" min="2" max="48" value={size} onChange={e => setSize(Number(e.target.value))} className="w-20 accent-fuchsia-400"/></label>
      {brush === 'stamp' && <div className="flex flex-wrap gap-1">{STAMPS.map(s => <button key={s} data-testid={`stamp-${s}`} className={`h-9 w-9 rounded-lg text-lg ${stamp === s ? 'bg-fuchsia-400/30 ring-2 ring-fuchsia-300' : 'bg-white/5'}`} onClick={() => setStamp(s)}>{s}</button>)}</div>}
      <button data-testid="eraser-tool" className={`small-btn ${eraser ? 'tool-active' : ''}`} onClick={() => { setEraser(true); setBrush('plain'); }}><Eraser size={17}/> پاک‌کن</button>
      <div className="flex flex-wrap items-center gap-1"><span className="text-[10px] text-white/40">تقارن</span>{[1, 2, 4, 6, 8].map(s => <button key={s} data-testid={`symmetry-${s}`} className={`chip ${symmetry === s ? 'chip-active' : ''}`} onClick={() => setSymmetry(s)}>{s === 1 ? 'خاموش' : fa(s)}</button>)}</div>
      <button data-testid="undo-stroke" className="icon-btn" disabled={!strokes.length} onClick={undo} aria-label="بازگشت"><Undo2 size={18}/></button>
      <button data-testid="redo-stroke" className="icon-btn" disabled={!redo.length} onClick={redoStroke} aria-label="انجام دوباره"><Redo2 size={18}/></button>
      <button data-testid="clear-canvas" className="icon-btn" onClick={() => { if (strokes.length && confirm('بوم پاک شود؟')) { setStrokes([]); setRedo([]); setDirty(true); } }} aria-label="پاک کردن بوم"><RotateCcw size={18}/></button>
      <button data-testid="canvas-background" className="small-btn" onClick={() => { setBackground(b => b === 'light' ? 'dark' : 'light'); setDirty(true); }}>{background === 'light' ? 'بوم تیره' : 'بوم روشن'}</button>
      <div className="flex-1"/><button data-testid="export-art" className="small-btn" onClick={exportImage}><Download size={17}/> PNG</button><button data-testid="save-art" className="primary-btn" onClick={save}><Save size={17}/> ذخیره</button>
    </div></div>
  </div>;
}
