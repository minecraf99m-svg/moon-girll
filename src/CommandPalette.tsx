import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { fa } from './storage';

export type PaletteAction = { id: string; label: string; hint?: string; run: () => void };

/** پالت جست‌وجوی سریع: همه‌جا با Ctrl+K باز می‌شود؛ مسیرها، رمان‌ها و کارهای پرکاربرد ⌘ */
export default function CommandPalette({ actions, open, onClose }: { actions: PaletteAction[]; open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const matches = useMemo(() => {
    const t = q.trim().toLocaleLowerCase('fa');
    if (!t) return actions.slice(0, 12);
    return actions.filter(a => `${a.label} ${a.hint || ''}`.toLocaleLowerCase('fa').includes(t)).slice(0, 12);
  }, [q, actions]);
  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(matches.length - 1, s + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)); }
      else if (e.key === 'Enter' && matches[sel]) { e.preventDefault(); matches[sel].run(); onClose(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, matches, sel, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-sm" dir="rtl" onClick={onClose}>
    <div className="cmd-palette glass-card mx-auto mt-[12vh] w-[min(560px,calc(100vw-32px))] overflow-hidden p-0" data-testid="command-palette" onClick={e => e.stopPropagation()}>
      <div className="flex items-center gap-2 border-b border-white/10 p-4"><Search size={18} className="text-fuchsia-300"/><input ref={input} data-testid="palette-input" className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={q} onChange={e => setQ(e.target.value)} placeholder="جست‌وجوی سریع؛ مثلاً «رمان» یا «آرزو»..."/><button className="icon-btn" onClick={onClose} aria-label="بستن"><X size={17}/></button></div>
      <div className="max-h-[46vh] overflow-y-auto p-2">{matches.length ? matches.map((a, i) => <button key={a.id} data-testid={`palette-item-${i}`} className={`cmd-item ${i === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => { a.run(); onClose(); }}><span className="min-w-0 flex-1 truncate text-right text-sm">{a.label}</span>{a.hint && <small className="shrink-0 text-[11px] text-white/35">{a.hint}</small>}<CornerDownLeft size={14} className="shrink-0 text-white/25"/></button>) : <p className="p-6 text-center text-sm text-white/45">چیزی پیدا نشد؛ عبارت دیگری امتحان کن. 🌙</p>}</div>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[10px] text-white/35"><span>{fa(matches.length)} نتیجه</span><span>با ↑↓ انتخاب، با Enter اجرا، با Esc بستن</span></div>
    </div>
  </div>;
}
