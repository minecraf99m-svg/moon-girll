import { ReactNode, useEffect, useRef, useState } from 'react';
import { fa } from './storage';

/** آیا حرکت‌های پرهزینه مجازند؟ (امکان‌سنجی فقط یک‌بار در هر نمونه) */
export const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hoverOK = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** کارت سه‌بعدی 4D: با حرکت موس می‌چرخد، خیرگی نور و لایهٔ عمق دارد.
 *  بدون state و بدون رندر مجدد؛ فقط CSS var ها از طریق ref به‌روز می‌شوند (بدون لگ). */
export function Tilt({ children, className = '', max = 9, glare = true }: { children: ReactNode; className?: string; max?: number; glare?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hoverOK() || !motionOK()) return;
    const el = ref.current;
    if (!el) return;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', `${(py - .5) * -2 * max}deg`);
      el.style.setProperty('--ry', `${(px - .5) * 2 * max}deg`);
      el.style.setProperty('--gx', `${px * 100}%`);
      el.style.setProperty('--gy', `${py * 100}%`);
    });
  };
  const reset = () => {
    const el = ref.current;
    if (el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); }
  };
  return <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} className={`tilt-3d ${className}`}>
    <div className="tilt-inner">{children}{glare && <span className="tilt-glare" aria-hidden="true"/>}</div>
  </div>;
}

/** عدد شمارندهٔ متحرک (فارسی)؛ فقط transform/opacity، با rAF */
export function CountUp({ value, className = '' }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (!motionOK()) { setShown(value); return; }
    const start = performance.now(), a = from.current, b = value, dur = Math.min(900, 250 + Math.abs(b - a) * 12);
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(a + (b - a) * eased));
      if (t < 1) raf = requestAnimationFrame(tick); else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [value]);
  return <span className={className}>{fa(shown)}</span>;
}

/** خرده‌های ستارهٔ جادویی: با هر لمس چند ذرهٔ درخشان می‌پاشد. سبک، throttle شده، خودپاک‌کن */
export function TapDust() {
  const last = useRef(0);
  useEffect(() => {
    if (!motionOK()) return;
    const COLORS = ['#f2b6ff', '#e871ec', '#b9a8ff', '#f39dd9', '#fff'];
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const now = performance.now();
      if (now - last.current < 240) return;
      last.current = now;
      const host = document.createElement('div');
      host.className = 'tap-dust';
      host.style.left = `${e.clientX}px`;
      host.style.top = `${e.clientY}px`;
      for (let i = 0; i < 6; i++) {
        const p = document.createElement('span');
        const angle = (i / 6) * Math.PI * 2 + Math.random();
        const dist = 18 + Math.random() * 26;
        p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        p.style.background = COLORS[i % COLORS.length];
        p.style.animationDelay = `${Math.random() * .08}s`;
        host.appendChild(p);
      }
      document.body.appendChild(host);
      setTimeout(() => host.remove(), 750);
    };
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => { window.removeEventListener('pointerdown', onDown); };
  }, []);
  return null;
}

/** جشن ذره‌ای در محل مشخص (برای نشان افتخار و رسیدن به هدف) */
export function celebrate(x: number, y: number) {
  if (!motionOK()) return;
  const COLORS = ['#f2b6ff', '#e871ec', '#b9a8ff', '#f39dd9', '#fff', '#ffd98a'];
  const host = document.createElement('div');
  host.className = 'confetti-burst';
  host.style.left = `${x}px`;
  host.style.top = `${y}px`;
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('span');
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 110;
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 40}px`);
    p.style.background = COLORS[i % COLORS.length];
    p.style.animationDuration = `${.9 + Math.random() * .8}s`;
    p.style.animationDelay = `${Math.random() * .15}s`;
    host.appendChild(p);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 2000);
}

/** حلقهٔ پیشرفت SVG با درخشش */
export function ProgressRing({ value, size = 92, stroke = 9, label, className = '' }: { value: number; size?: number; stroke?: number; label?: string; className?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return <div className={`progress-ring ${className}`} style={{ width: size, height: size }}>
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-track"/>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-value" strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - v)}/>
    </svg>
    <span className="ring-label">{label}</span>
  </div>;
}
