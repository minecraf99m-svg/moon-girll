import { useEffect, useRef, useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import { chime } from './audio';

/** قفل PIN با کی‌پد نورانی؛ اگر پین تعیین شده باشد، ورودی برنامه قفل می‌ماند 🔐 */
export default function PinLock({ pin, onUnlock }: { pin: string; onUnlock: () => void }) {
  const [code, setCode] = useState('');
  const [shake, setShake] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => { rootRef.current?.focus(); }, []);
  const press = (d: string) => {
    if (code.length >= 4) return;
    const next = code + d;
    setCode(next);
    chime('tap');
    if (next.length === 4) {
      if (next === pin) { chime('win'); setTimeout(onUnlock, 220); }
      else { setShake(true); setTimeout(() => { setShake(false); setCode(''); }, 480); }
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); setCode(code.slice(0, -1)); }
    else if (e.key === 'Escape') e.preventDefault();
  };
  return <div className="fixed inset-0 z-[90] grid place-items-center bg-[#0e0c19]" dir="rtl" onKeyDown={onKey} tabIndex={0} ref={rootRef}>
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <div className={`pin-card glass-card w-[min(320px,calc(100vw-40px))] p-7 text-center ${shake ? 'shake' : ''}`} data-testid="pin-lock">
      <div className="pin-moon">🌙</div>
      <h1 className="mt-3 text-xl font-black">دختر ماه قفل است</h1>
      <p className="mt-2 text-xs leading-6 text-white/50">کلید ۴ رقمی خصوصی‌ات را وارد کن</p>
      <div className="mt-5 flex justify-center gap-3" data-testid="pin-dots">{[0, 1, 2, 3].map(i => <span key={i} className={`pin-dot ${code.length > i ? 'filled' : ''}`}/>)}</div>
      <div className="mt-6 grid grid-cols-3 gap-2.5">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => <button key={d} data-testid={`pin-key-${d}`} className="pin-key" onClick={() => press(String(d))}>{d.toLocaleString('fa-IR')}</button>)}<span/><button data-testid="pin-key-0" className="pin-key" onClick={() => press('0')}>۰</button><button data-testid="pin-del" className="pin-key" aria-label="پاک کردن" onClick={() => setCode(code.slice(0, -1))}><Delete size={20}/></button></div>
      <p className="mt-5 flex items-center justify-center gap-1 text-[10px] text-white/35"><Lock size={11}/> این قفل فقط روی همین دستگاه اعمال می‌شود</p>
    </div>
  </div>;
}
