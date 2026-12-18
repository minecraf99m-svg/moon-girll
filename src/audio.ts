import rainUrl from '../assets/audio/rain.wav';
import nightUrl from '../assets/audio/night.wav';
import wavesUrl from '../assets/audio/waves.wav';
import chimesUrl from '../assets/audio/chimes.wav';
import lullabyUrl from '../assets/audio/lullaby.wav';

export type TrackId = 'rain' | 'night' | 'waves' | 'chimes' | 'lullaby';
export const TRACKS: { id: TrackId; name: string; emoji: string; url: string }[] = [
  { id: 'rain', name: 'باران شبانه', emoji: '🌧', url: rainUrl },
  { id: 'night', name: 'نسیم و جیرجیرک', emoji: '🌿', url: nightUrl },
  { id: 'waves', name: 'موج دریای مهتاب', emoji: '🌊', url: wavesUrl },
  { id: 'chimes', name: 'زنگ‌های بادی', emoji: '🎐', url: chimesUrl },
  { id: 'lullaby', name: 'لالایی باکس موزیکال', emoji: '🎶', url: lullabyUrl },
];

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let active: { source: AudioBufferSourceNode; gain: GainNode; id: TrackId } | null = null;
const buffers = new Map<TrackId, AudioBuffer>();
const listeners = new Set<() => void>();
export function subscribeAudio(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function notify() { listeners.forEach(fn => fn()); }
export const currentTrack = () => active?.id ?? null;

function audioCtx(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = .7;
    analyser.connect(ctx.destination);
  }
  return ctx;
}

async function bufferFor(id: TrackId): Promise<AudioBuffer> {
  const found = buffers.get(id);
  if (found) return found;
  const track = TRACKS.find(t => t.id === id)!;
  const data = await (await fetch(track.url)).arrayBuffer();
  const buf = await audioCtx().decodeAudioData(data);
  buffers.set(id, buf);
  return buf;
}

export async function playTrack(id: TrackId): Promise<void> {
  stopTrack();
  const c = audioCtx();
  if (c.state === 'suspended') await c.resume().catch(() => {});
  const buf = await bufferFor(id);
  const source = c.createBufferSource();
  source.buffer = buf;
  source.loop = true;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(.85, c.currentTime + 1.2);
  source.connect(gain).connect(analyser!);
  source.start();
  active = { source, gain, id };
  notify();
}

export function stopTrack() {
  if (!active || !ctx) return;
  const { source, gain } = active;
  try { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + .6); } catch { /* ignore */ }
  try { source.stop(ctx.currentTime + .7); } catch { /* ignore */ }
  source.onended = () => { try { source.disconnect(); gain.disconnect(); } catch { /* ignore */ } };
  active = null;
  notify();
}

export async function toggleTrack(id: TrackId): Promise<void> {
  if (active?.id === id) stopTrack();
  else await playTrack(id);
}

/** دادهٔ طیف برای ویژوالایزر؛ false وقتی چیزی پخش نیست */
export function spectrum(out: Uint8Array): boolean {
  if (!analyser || !active) return false;
  analyser.getByteFrequencyData(out as unknown as Uint8Array<ArrayBuffer>);
  return true;
}

/** زنگ کوتاه سنتزشده برای تایمر و جشن‌ها (بدون فایل، سبک) */
export function chime(kind: 'done' | 'tap' | 'win' = 'tap') {
  try {
    const c = audioCtx();
    if (c.state === 'suspended') c.resume().catch(() => {});
    const notes = kind === 'done' ? [523.25, 659.25, 783.99] : kind === 'win' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [880];
    notes.forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t0 = c.currentTime + i * (kind === 'tap' ? 0 : .12);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(kind === 'tap' ? .12 : .2, t0 + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + (kind === 'tap' ? .25 : .8));
      o.connect(g).connect(analyser!);
      o.start(t0); o.stop(t0 + (kind === 'tap' ? .3 : .9));
    });
  } catch { /* بی‌صدا مشکلی ایجاد نمی‌کند */ }
}
