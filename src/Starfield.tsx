import { useEffect, useRef } from 'react';
import { motionOK } from './effects';

type Star = { x: number; y: number; r: number; layer: number; tw: number; hue: string };

/** آسمان زندهٔ ۴بعدی: سه لایهٔ پارالاکس با موس/لمس، چشمک‌زدن ستاره‌ها و شهاب‌های تصادفی.
 *  فقط وقتی دیده می‌شود رندر می‌شود (rAF)، با پنهان‌شدن تب متوقف می‌شود. */
export default function Starfield({ glow = true }: { glow?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    let raf = 0, running = true, W = 0, H = 0, dpr = 1;
    let stars: Star[] = [];
    let meteor: { x: number; y: number; vx: number; vy: number; life: number; max: number } | null = null;
    let nextMeteor = performance.now() + 4000 + Math.random() * 6000;
    const pointer = { x: .5, y: .5, tx: .5, ty: .5 };
    const reduced = !motionOK();

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      el.width = Math.floor(W * dpr); el.height = Math.floor(H * dpr);
      el.style.width = `${W}px`; el.style.height = `${H}px`;
      const count = Math.min(150, Math.floor(W * H / 12000));
      const hues = ['#e8b4fa', '#fff', '#cfc0ff', '#f6c8e6'];
      stars = Array.from({ length: count }, () => {
        const layer = Math.random() < .55 ? 0 : Math.random() < .75 ? 1 : 2;
        return { x: Math.random() * W, y: Math.random() * H, r: .4 + layer * .55 + Math.random() * .8, layer, tw: Math.random() * Math.PI * 2, hue: hues[Math.floor(Math.random() * hues.length)] };
      });
    };

    const onPointer = (e: PointerEvent) => { pointer.tx = e.clientX / Math.max(1, W); pointer.ty = e.clientY / Math.max(1, H); };

    const draw = (now: number) => {
      if (!running) return;
      pointer.x += (pointer.tx - pointer.x) * .04;
      pointer.y += (pointer.ty - pointer.y) * .04;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000;
      for (const s of stars) {
        const depth = (s.layer + 1) * 14;
        const px = s.x + (pointer.x - .5) * depth;
        const py = s.y + (pointer.y - .5) * depth;
        if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
        const tw = reduced ? .6 : .5 + .5 * Math.sin(t * 1.7 + s.tw);
        ctx.globalAlpha = glow ? .25 + .75 * tw * (s.layer / 2 + .5) * .9 : .5;
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.layer === 2 && glow && !reduced) { // هالهٔ درخشش برای لایهٔ نزدیک
          ctx.globalAlpha = .18 * tw;
          ctx.beginPath();
          ctx.arc(px, py, s.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // شهاب‌ها
      if (!reduced) {
        if (!meteor && now > nextMeteor) {
          const fromLeft = Math.random() < .5;
          meteor = { x: fromLeft ? -40 : Math.random() * W, y: Math.random() * H * .35, vx: 6 + Math.random() * 4, vy: 3 + Math.random() * 2, life: 0, max: 90 };
        }
        if (meteor) {
          meteor.life++;
          meteor.x += meteor.vx; meteor.y += meteor.vy;
          const fade = Math.sin((meteor.life / meteor.max) * Math.PI);
          const grad = ctx.createLinearGradient(meteor.x, meteor.y, meteor.x - meteor.vx * 14, meteor.y - meteor.vy * 14);
          grad.addColorStop(0, `rgba(255,255,255,${.85 * fade})`);
          grad.addColorStop(1, 'rgba(232,180,250,0)');
          ctx.globalAlpha = 1;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(meteor.x - meteor.vx * 14, meteor.y - meteor.vy * 14);
          ctx.stroke();
          if (meteor.life >= meteor.max || meteor.x > W + 60 || meteor.y > H + 60) { meteor = null; nextMeteor = now + 5000 + Math.random() * 9000; }
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; raf = requestAnimationFrame(draw); }
    };
    const onResize = () => { build(); };

    build();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(draw);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [glow]);
  return <canvas ref={canvas} className="starfield" aria-hidden="true"/>;
}
