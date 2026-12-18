import { getAll, put } from './storage';
// فقط هش کد ذخیره شده، نه خود کد. (توجه: این محافظت کامل نیست؛ برای امنیت واقعی از سرور استفاده کن.)
const SALT = 'moon-girl-vida-v1';
const CODE_HASH = '6baf175f0322f369a5428f945a1474f3eb47e52664770d0b25173a191282b89b';
async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function loadVip(): Promise<boolean> {
  try { if (localStorage.getItem('vida-vip') === '1') { navigator.storage?.persist?.(); return true; } } catch { /* ignore */ }
  try { const rows = await getAll<{ id: string; active?: boolean }>('settings'); return rows.some(r => r.id === 'vip' && r.active === true); } catch { return false; }
}
export async function activateVip(code: string): Promise<boolean> {
  if ((await sha256(SALT + code.trim())) !== CODE_HASH) return false;
  try { localStorage.setItem('vida-vip', '1'); localStorage.setItem('vida-vip-at', String(Date.now())); } catch { /* ignore */ }
  try { await navigator.storage?.persist?.(); } catch { /* ignore */ }
  await put('settings', { id: 'vip', active: true, at: Date.now() } as { id: string });
  return true;
}
