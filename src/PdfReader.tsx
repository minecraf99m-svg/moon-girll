import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ArrowRight, Bookmark, ChevronDown, ChevronUp, Maximize, Minus, Moon, Pause, Play, Plus, Search, Square, Sun, Volume2, X } from 'lucide-react';
import { Book, fa, readLocalFile } from './storage';
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type PdfDoc = pdfjs.PDFDocumentProxy;
function PdfPage({ pdf, number, zoom, dark, brightness, onVisible }: { pdf: PdfDoc; number: number; zoom: number; dark: boolean; brightness: number; onVisible: (n: number) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      setNear(entry.isIntersecting);
      if (entry.isIntersecting && entry.boundingClientRect.top < window.innerHeight * .6 && entry.boundingClientRect.bottom > window.innerHeight * .35) onVisible(number);
    }, { rootMargin: '650px 0px', threshold: [0, .25, .7] });
    observer.observe(element);
    return () => observer.disconnect();
  }, [number, onVisible]);
  useEffect(() => {
    if (!near || !canvas.current) return;
    let cancelled = false;
    let task: ReturnType<pdfjs.PDFPageProxy['render']> | undefined;
    pdf.getPage(number).then(page => {
      if (cancelled || !canvas.current) return;
      const viewport = page.getViewport({ scale: zoom });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const target = canvas.current;
      target.width = Math.floor(viewport.width * ratio);
      target.height = Math.floor(viewport.height * ratio);
      target.style.width = '100%';
      target.style.height = 'auto';
      const context = target.getContext('2d');
      if (!context) return;
      task = page.render({ canvasContext: context, viewport: page.getViewport({ scale: zoom * ratio }) });
      task.promise.catch(error => { if (error?.name !== 'RenderingCancelledException') console.error('PDF page render', error); });
    }).catch(error => console.error('PDF page load', error));
    return () => { cancelled = true; task?.cancel(); };
  }, [pdf, number, zoom, near]);
  return <div ref={holder} data-page={number} className="pdf-sheet mx-auto mb-5 overflow-hidden bg-white shadow-2xl" style={{ width: `min(${Math.round(850 * zoom)}px, ${Math.round(100 * zoom)}%)`, aspectRatio: '0.707', filter: `brightness(${brightness}) ${dark ? 'invert(0.9) hue-rotate(180deg)' : ''}` }}>
    {near && <canvas ref={canvas} className="block h-auto w-full" aria-label={`صفحه ${fa(number)}`} />}
  </div>;
}
export default function PdfReader({ book, onClose, onUpdate, brightness }: { book: Book; onClose: () => void; onUpdate: (book: Book) => void; brightness: number }) {
  const [pdf, setPdf] = useState<PdfDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(book.lastPage || 1);
  const [zoom, setZoom] = useState(1);
  const [dark, setDark] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState(() => { try { return localStorage.getItem('moon-tts-voice') || ''; } catch { return ''; } });
  const [rate, setRate] = useState(() => { const v = Number(localStorage.getItem('moon-tts-rate')); return v > 0 && v <= 2 ? v : 1; });
  const [continuous, setContinuous] = useState(() => { try { return localStorage.getItem('moon-tts-cont') !== '0'; } catch { return true; } });
  const [ttsPageNum, setTtsPageNum] = useState(0);
  const speakRef = useRef(false);
  const ttsGen = useRef(0);
  const continuousRef = useRef(continuous); continuousRef.current = continuous;
  const totalRef = useRef(1); totalRef.current = pdf?.numPages || book.pages || 1;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<number[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [jump, setJump] = useState('');
  const [note, setNote] = useState(book.pageNotes[book.lastPage || 1] || '');
  const shell = useRef<HTMLDivElement>(null);
  const bookRef = useRef(book);
  bookRef.current = book;
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;
  const onVisible = useRef((n: number) => {
    setPage(n);
    const current = bookRef.current;
    if (current.lastPage !== n) onUpdateRef.current({ ...current, lastPage: n, updatedAt: Date.now() });
  });
  useEffect(() => {
    let active = true;
    let task: ReturnType<typeof pdfjs.getDocument> | undefined;
    setPdf(null); setLoading(true); setError('');
    readLocalFile(`book-${book.id}.pdf`).then(file => file.arrayBuffer()).then(data => {
      if (!active) return;
      task = pdfjs.getDocument({ data });
      return task.promise;
    }).then(document => {
      if (active && document) { setPdf(document); setLoading(false); setTimeout(() => document.getPage(1).then(() => goTo(bookRef.current.lastPage || 1)), 250); }
    }).catch(() => { if (active) { setError('باز کردن این رمان ممکن نشد. ممکن است فایل آن پاک شده باشد.'); setLoading(false); } });
    return () => { active = false; task?.destroy(); };
  }, [book.id]);
  useEffect(() => { setNote(book.pageNotes[page] || ''); }, [page, book.pageNotes]);
  function goTo(n: number) {
    const target = shell.current?.querySelector(`[data-page="${n}"]`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setPage(n);
  }
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => { try { const all = synth.getVoices(); if (all.length) setVoices(all); } catch { /* ignore */ } };
    load();
    synth.addEventListener?.('voiceschanged', load);
    const timer = setTimeout(load, 600); // بعضی مرورگرها با تأخیر لیست صداها را می‌دهند
    return () => { synth.removeEventListener?.('voiceschanged', load); clearTimeout(timer); };
  }, []);
  const faVoices = voices.filter(v => /^(fa|pes|per)/i.test(v.lang || '') || /persian|farsi/i.test(v.name || ''));
  const activeVoice = faVoices.find(v => v.voiceURI === voiceURI) || faVoices[0] || null;
  useEffect(() => { try { localStorage.setItem('moon-tts-voice', voiceURI); localStorage.setItem('moon-tts-rate', String(rate)); localStorage.setItem('moon-tts-cont', continuous ? '1' : '0'); } catch { /* ignore */ } }, [voiceURI, rate, continuous]);
  useEffect(() => { return () => { try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } }; }, []);
  function stopTts() {
    ttsGen.current++; speakRef.current = false;
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    setSpeaking(false); setTtsStatus('idle'); setTtsPageNum(0);
  }
  function pauseTts() { try { window.speechSynthesis?.pause(); setTtsStatus('paused'); } catch { /* ignore */ } }
  function resumeTts() { try { window.speechSynthesis?.resume(); setTtsStatus('speaking'); } catch { /* ignore */ } }
  function chunkText(text: string): string[] {
    const raw: string[] = [];
    for (const part of text.split(/([.!?؟!،؛:]+)/)) {
      if (!part) continue;
      if (/[.!?؟!،؛:]+/.test(part) && raw.length) raw[raw.length - 1] += part;
      else raw.push(part);
    }
    const out: string[] = [];
    let buf = '';
    for (const s of raw) {
      if (buf && (buf + s).length > 160) { out.push(buf.trim()); buf = s; } else buf += s;
    }
    if (buf.trim()) out.push(buf.trim());
    return out.filter(Boolean);
  }
  async function speakPage(n: number) {
    const synth = window.speechSynthesis;
    if (!synth || !pdf) { setError('خواندن با صدا روی این دستگاه پشتیبانی نمی‌شود.'); return; }
    const gen = ++ttsGen.current;
    speakRef.current = true; setSpeaking(true); setTtsStatus('speaking'); setTtsPageNum(n);
    try {
      const content = await (await pdf.getPage(n)).getTextContent();
      if (gen !== ttsGen.current) return;
      const text = content.items.map(item => 'str' in item ? item.str : '').join(' ').replace(/\s+/g, ' ').trim();
      if (!text) { stopTts(); setError('این صفحه متن قابل خواندن ندارد (فایل اسکن‌شده است).'); return; }
      const chunks = chunkText(text);
      synth.cancel();
      chunks.forEach((chunk, idx) => {
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.lang = activeVoice?.lang || 'fa-IR';
        try { if (activeVoice && activeVoice instanceof SpeechSynthesisVoice) utter.voice = activeVoice; } catch { /* بعضی موتورهای صدا شیء voice را نمی‌پذیرند؛ به lang بسنده می‌کنیم */ }
        utter.rate = rate; utter.pitch = 1;
        utter.onend = () => {
          if (gen !== ttsGen.current || !speakRef.current) return;
          if (idx === chunks.length - 1) {
            if (continuousRef.current && n < totalRef.current) {
              const next = n + 1;
              goTo(next);
              setTimeout(() => { if (gen === ttsGen.current) speakPage(next); }, 350);
            } else { speakRef.current = false; setSpeaking(false); setTtsStatus('idle'); setTtsPageNum(0); }
          }
        };
        utter.onerror = () => { if (gen === ttsGen.current) { speakRef.current = false; setSpeaking(false); setTtsStatus('idle'); } };
        synth.speak(utter);
      });
    } catch (err) { if (gen === ttsGen.current) { stopTts(); setError('خواندن این صفحه ممکن نشد.'); console.error('TTS', err); } }
  }
  async function readAloud() {
    if (speaking) { stopTts(); return; }
    await speakPage(page);
  }
  async function searchText() {
    if (!pdf || !query.trim()) return;
    setSearching(true); setResults([]);
    try {
      const matches: number[] = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        const text = await (await pdf.getPage(n)).getTextContent();
        if (text.items.map(item => 'str' in item ? item.str : '').join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) matches.push(n);
      }
      setResults(matches);
    } catch { setError('جست‌وجوی متن این فایل ممکن نشد.'); }
    finally { setSearching(false); }
  }
  useEffect(() => { if (speaking) return; setTtsStatus('idle'); }, [speaking]);
  // ترجمهٔ وضعیت مکث وقتی کاربر ادامه می‌دهد را resumeTts انجام می‌دهد
  const toggleBookmark = () => onUpdate({ ...book, bookmarks: book.bookmarks.includes(page) ? book.bookmarks.filter(n => n !== page) : [...book.bookmarks, page] });
  const saveNote = () => onUpdate({ ...book, pageNotes: { ...book.pageNotes, [page]: note } });
  return <div ref={shell} className="reader fixed inset-0 z-40 flex flex-col bg-[#10101b] text-white" data-testid="pdf-reader">
    <header className="reader-top flex min-h-[62px] items-center gap-2 border-b border-white/10 bg-[#1b172c] px-3 py-2 sm:px-6">
      <button data-testid="close-reader" className="icon-btn" onClick={onClose} aria-label="بازگشت"><ArrowRight size={21}/></button>
      <div className="min-w-0 flex-1"><h2 className="truncate text-sm font-bold sm:text-base">{book.title}</h2><p data-testid="reader-progress" className="text-xs text-fuchsia-200/70">صفحه {fa(page)} از {fa(pdf?.numPages || book.pages)} · {fa(Math.round(page / (pdf?.numPages || book.pages || 1) * 100))}٪</p></div>
      <button data-testid="reader-bookmark" className={`icon-btn ${book.bookmarks.includes(page) ? 'text-fuchsia-300' : ''}`} onClick={toggleBookmark} aria-label="نشان‌گذاری صفحه"><Bookmark size={20} fill={book.bookmarks.includes(page) ? 'currentColor' : 'none'}/></button>
      <button data-testid="reader-search-toggle" className="icon-btn" onClick={() => setSearchOpen(!searchOpen)} aria-label="جست‌وجو"><Search size={20}/></button>
      <button data-testid="reader-tts" className={`icon-btn ${speaking ? 'text-fuchsia-300' : ''}`} onClick={readAloud} aria-label="خواندن با صدا">{speaking ? <Square size={18}/> : <Volume2 size={20}/>}</button>
      <button data-testid="reader-fullscreen" className="icon-btn" onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else shell.current?.requestFullscreen?.(); }} aria-label="تمام‌صفحه"><Maximize size={19}/></button>
    </header>
    {(speaking || ttsStatus !== 'idle') && <div className="tts-bar border-b border-white/10 bg-[#221a33] p-3" data-testid="tts-bar">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 text-xs">
        <span className="flex items-center gap-1 font-bold text-fuchsia-200"><Volume2 size={15} className="beat"/> {ttsStatus === 'paused' ? 'مکث' : 'در حال خواندن'} صفحهٔ {fa(ttsPageNum || page)}</span>
        <button data-testid="tts-pause" className="small-btn" onClick={() => ttsStatus === 'paused' ? resumeTts() : pauseTts()}>{ttsStatus === 'paused' ? <><Play size={14}/> ادامه</> : <><Pause size={14}/> مکث</>}</button>
        <button data-testid="tts-stop" className="small-btn text-rose-300" onClick={stopTts}><Square size={14}/> توقف</button>
        <div className="flex items-center gap-1"><span className="text-white/40">سرعت</span>{[0.75, 1, 1.25, 1.5].map(r => <button key={r} data-testid={`tts-rate-${r}`} className={`chip ${Math.abs(rate - r) < .01 ? 'chip-active' : ''}`} onClick={() => { setRate(r); if (speaking) speakPage(ttsPageNum || page); }}>{fa(r)}</button>)}</div>
        <label className="flex cursor-pointer items-center gap-1" data-testid="tts-continuous"><input type="checkbox" className="h-4 w-4 accent-fuchsia-400" checked={continuous} onChange={e => setContinuous(e.target.checked)}/><span className="text-white/70">ادامهٔ خودکار تا پایان کتاب</span></label>
        {faVoices.length > 1 && <select className="field h-8 max-w-40 py-0 text-xs" value={voiceURI} onChange={e => setVoiceURI(e.target.value)} aria-label="انتخاب صدا">{faVoices.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select>}
      </div>
      {!faVoices.length && <p className="mx-auto mt-2 max-w-4xl text-[11px] leading-5 text-amber-200/80">⚠️ صدای فارسی روی این دستگاه پیدا نشد؛ متن با صدای پیش‌فرض خوانده می‌شود. برای تلفظ درست فارسی، در تنظیمات گوشی: تنظیمات ← زبان و ورودی ← Text-to-speech (موتور Google) ← زبان فارسی را نصب/دانلود کن. 🎧</p>}
    </div>}
    {searchOpen && <div className="border-b border-white/10 bg-[#1b172c] p-3"><div className="mx-auto flex max-w-3xl gap-2"><input data-testid="pdf-search-input" className="field flex-1" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchText()} placeholder="جست‌وجوی متن رمان..."/><button data-testid="pdf-search-submit" onClick={searchText} className="primary-btn" disabled={searching}>{searching ? 'در حال جست‌وجو...' : 'بگرد'}</button></div><div className="mx-auto mt-2 flex max-w-3xl flex-wrap gap-2 text-xs">{results.map(n => <button data-testid={`search-result-${n}`} key={n} className="rounded-lg bg-fuchsia-400/15 px-3 py-1.5" onClick={() => goTo(n)}>صفحه {fa(n)}</button>)}{!searching && query && results.length === 0 && <span className="text-white/60">موردی پیدا نشد؛ فایل‌های اسکن‌شده متن قابل جست‌وجو ندارند.</span>}</div></div>}
    <main className="flex-1 overflow-auto overscroll-contain px-3 py-5 sm:px-8" data-testid="pdf-pages">
      {loading && <div className="mx-auto max-w-lg space-y-4"><div className="h-7 w-40 animate-pulse rounded bg-white/10"/><div className="aspect-[.707] animate-pulse rounded bg-white/10"/><p>در حال باز کردن رمان...</p></div>}
      {error && <div className="mx-auto mt-16 max-w-md rounded-2xl bg-rose-500/10 p-6 text-center text-rose-200">{error}<br/><button className="mt-5 underline" onClick={onClose}>بازگشت به کتابخانه</button></div>}
      {pdf && Array.from({ length: pdf.numPages }, (_, i) => <PdfPage key={i + 1} pdf={pdf} number={i + 1} zoom={zoom} dark={dark} brightness={brightness} onVisible={onVisible.current}/>)}
    </main>
    <div className="reader-bottom border-t border-white/10 bg-[#1b172c] px-3 py-2 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1"><button data-testid="prev-page" className="icon-btn" onClick={() => goTo(Math.max(1, page - 1))} aria-label="صفحه قبل"><ChevronUp size={20}/></button><button data-testid="next-page" className="icon-btn" onClick={() => goTo(Math.min(pdf?.numPages || book.pages, page + 1))} aria-label="صفحه بعد"><ChevronDown size={20}/></button><input data-testid="jump-input" className="field w-16 text-center" inputMode="numeric" value={jump} onChange={e => setJump(e.target.value)} placeholder={fa(page)}/><button data-testid="jump-submit" className="small-btn" onClick={() => { const n = Number(jump.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))); if (n >= 1 && n <= (pdf?.numPages || book.pages)) { goTo(n); setJump(''); } }}>برو</button>{speaking && <span className="ms-2 flex items-center gap-1 text-xs text-fuchsia-200"><Volume2 size={14} className="beat"/> در حال خواندن صفحهٔ {fa(ttsPageNum || page)}...</span>}</div>
        <div className="flex items-center gap-1"><button data-testid="zoom-out" className="icon-btn" onClick={() => setZoom(z => Math.max(.65, +(z - .15).toFixed(2)))} aria-label="کوچک‌نمایی"><Minus size={18}/></button><span className="min-w-9 text-center text-xs">{fa(Math.round(zoom * 100))}٪</span><button data-testid="zoom-in" className="icon-btn" onClick={() => setZoom(z => Math.min(2, +(z + .15).toFixed(2)))} aria-label="بزرگ‌نمایی"><Plus size={18}/></button><button data-testid="reader-dark" className="icon-btn" onClick={() => setDark(!dark)} aria-label="حالت مطالعه">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button></div>
        <details className="relative w-full sm:w-auto"><summary data-testid="reader-note-toggle" className="small-btn cursor-pointer list-none text-center">یادداشت این صفحه</summary><div className="mt-2 rounded-xl bg-[#29223b] p-2 sm:absolute sm:bottom-12 sm:left-0 sm:w-72"><textarea data-testid="reader-note-input" className="field min-h-24 w-full" value={note} onChange={e => setNote(e.target.value)} placeholder="برای این صفحه یادداشت بنویسید..."/><button data-testid="reader-note-save" className="primary-btn mt-2 w-full" onClick={saveNote}>ذخیره یادداشت</button></div></details>
      </div>
    </div>
    <button data-testid="reader-exit-fullscreen" className="sr-only" onClick={() => document.fullscreenElement && document.exitFullscreen()}><X/>خروج از تمام‌صفحه</button>
  </div>;
}
