// پل ساده به اندروید (دکمهٔ برگشت). اگر پلاگین نصب نبود، هیچ اتفاقی نمی‌افتد و برنامه عادی کار می‌کند.
const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, { addListener?: (n: string, f: () => void) => void; exitApp?: () => void }> } }).Capacitor;
const appPlugin = cap?.Plugins?.App;
if (cap?.isNativePlatform?.() && appPlugin?.addListener) {
  appPlugin.addListener('backButton', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  window.addEventListener('vida-exit', () => appPlugin.exitApp?.());
}
export {};
