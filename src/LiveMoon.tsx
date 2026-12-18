import { useEffect, useId, useState } from 'react';
const SYNODIC = 29.530588853;
// رنگ ماه و درخشش آن بر اساس ساعت: شب بنفش، سپیده‌دم صورتی، روز طلایی، غروب نارنجی
const TINTS: [number, string, string, string][] = [[5, '#f3e6ff', '#cfa6ff', '#c58bff'], [8, '#fff0f4', '#ffb3cf', '#ff9ec4'], [17, '#fffbe6', '#ffd98a', '#ffcf6b'], [20, '#fff1e6', '#ffa98a', '#ff9a76'], [24, '#f3e6ff', '#cfa6ff', '#c58bff']];
export function moonState(d: Date) {
  const p = ((((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % SYNODIC) + SYNODIC) / SYNODIC % 1;
  const h = d.getHours() + d.getMinutes() / 60;
  const [, core, edge, glow] = TINTS.find(t => h < t[0]) ?? TINTS[0];
  return { p, core, edge, glow };
}
function litPath(p: number, r = 44, c = 50) {
  const k = Math.cos(2 * Math.PI * p); const rx = (r * Math.abs(k)).toFixed(2); const waxing = p < 0.5;
  if ((1 - k) / 2 < 0.015) return '';
  const s1 = waxing ? 1 : 0; const s2 = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  return `M ${c} ${c - r} A ${r} ${r} 0 0 ${s1} ${c} ${c + r} A ${rx} ${r} 0 0 ${s2} ${c} ${c - r} Z`;
}
export default function LiveMoon({ size = 36 }: { size?: number }) {
  const [now, setNow] = useState(() => new Date());
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const { p, core, edge, glow } = moonState(now);
  const d = litPath(p);
  return <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="ماه امشب" style={{ filter: `drop-shadow(0 0 ${Math.max(4, size / 6)}px ${glow}aa)`, transform: 'rotate(-18deg)' }}>
    <defs>
      <radialGradient id={`g${id}`} cx="40%" cy="38%" r="75%"><stop offset="0" stopColor={core}/><stop offset="1" stopColor={edge}/></radialGradient>
      <clipPath id={`c${id}`}><circle cx="50" cy="50" r="44"/></clipPath>
    </defs>
    <circle cx="50" cy="50" r="44" fill="#2a2145"/>
    <g clipPath={`url(#c${id})`}>
      {d && <path d={d} fill={`url(#g${id})`}/>}
      <g fill="#000" opacity=".14"><circle cx="38" cy="36" r="7"/><circle cx="60" cy="58" r="9"/><circle cx="44" cy="66" r="4.5"/><circle cx="64" cy="34" r="4"/></g>
    </g>
    <circle cx="50" cy="50" r="44" fill="none" stroke={glow} strokeOpacity=".55" strokeWidth="1.6"/>
  </svg>;
}
