export type Book = { id: string; title: string; category: string; pages: number; lastPage: number; updatedAt: number; addedAt: number; bookmarks: number[]; pageNotes: Record<number, string> };
export type Note = { id: string; text: string; bookId: string; createdAt: number; updatedAt: number };
export type Stroke = { color: string; size: number; eraser: boolean; points: { x: number; y: number }[]; brush?: 'plain' | 'neon' | 'rainbow' | 'glitter' | 'stamp'; symmetry?: number; stamp?: string };
export type Artwork = { id: string; title: string; type: 'drawing' | 'signature'; strokes: Stroke[]; background: 'light' | 'dark'; updatedAt: number };
export type Preferences = { theme: 'dark' | 'light'; accent: string; fontScale: number; animation: number; glow: boolean; brightness: number; particles: boolean; tilt3d: boolean; background: string; pin: string };
export const defaults: Preferences = { theme: 'dark', accent: '#d66cf5', fontScale: 1, animation: 1, glow: true, brightness: 1, particles: true, tilt3d: true, background: 'none', pin: '' };
type StoreName = 'books' | 'notes' | 'artworks' | 'settings';
const database = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('moon-girl-library', 1);
  request.onupgradeneeded = () => {
    const db = request.result;
    for (const name of ['books', 'notes', 'artworks', 'settings']) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await database;
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}
export async function put<T extends { id: string }>(store: StoreName, item: T): Promise<void> {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
export async function remove(store: StoreName, id: string): Promise<void> {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
export async function clearStore(store: StoreName): Promise<void> {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function directory(): Promise<FileSystemDirectoryHandle> {
  if (!navigator.storage?.getDirectory) throw new Error('ذخیره‌سازی فایل در این دستگاه پشتیبانی نمی‌شود.');
  return navigator.storage.getDirectory();
}
export async function saveLocalFile(name: string, blob: Blob): Promise<void> {
  const handle = await (await directory()).getFileHandle(name, { create: true });
  const writer = await handle.createWritable();
  await writer.write(blob);
  await writer.close();
}
export async function readLocalFile(name: string): Promise<File> {
  const handle = await (await directory()).getFileHandle(name);
  return handle.getFile();
}
export async function removeLocalFile(name: string): Promise<void> {
  try { await (await directory()).removeEntry(name); } catch (error) { if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error; }
}
export const fa = (value: number) => value.toLocaleString('fa-IR');
export const dateFa = (stamp: number) => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(stamp);
export async function downloadBlob(blob: Blob, rawName: string): Promise<void> {
  const name = rawName.replace(/[\\/:*?"<>|]/g, '_');
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, any> } }).Capacitor; // eslint-disable-line @typescript-eslint/no-explicit-any
  const fs = cap?.Plugins?.Filesystem, share = cap?.Plugins?.Share;
  if (cap?.isNativePlatform?.() && fs && share) {
    try {
      const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
      const file = await fs.writeFile({ path: name, data, directory: 'CACHE' });
      await share.share({ title: name, url: file.uri });
      return;
    } catch { /* اگر ناموفق بود روش معمولی را امتحان می‌کنیم */ }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
