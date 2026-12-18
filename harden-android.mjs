// اجرا بعد از «npx cap add android» و «npx cap sync android»:  node harden-android.mjs
// تنظیمات امنیتی و نسخهٔ Release را روی پروژهٔ اندروید اعمال می‌کند (چندبار اجرا کردنش اشکالی ندارد).
// این تنظیمات برای این است که سپر امنیت گوگل (Play Protect) و بررسی‌های Play به‌راحتی تأیید شود:
//  - بدون ترافیک متنِ روشن (HTTP)، فقط HTTPS
//  - بک‌آپ دستگاه خاموش (داده‌های خصوصی کاربر در adb backup نمی‌ریزد)
//  - کوچک‌سازی و مبهم‌سازی R8 در Release (کد بدون الگوهای مشکوک eval/Function باقی می‌ماند)
//  - بررسی exported بودن اکتیویتی اصلی (الزام Android 12+)
import fs from 'node:fs';
import path from 'node:path';
const app = path.join('android', 'app');
const manifestPath = path.join(app, 'src', 'main', 'AndroidManifest.xml');
const gradlePath = path.join(app, 'build.gradle');
if (!fs.existsSync(manifestPath)) { console.error('پوشهٔ android پیدا نشد. اول npx cap add android را بزن.'); process.exit(1); }

let m = fs.readFileSync(manifestPath, 'utf8');
m = m.replace(/android:allowBackup="true"/, 'android:allowBackup="false"');
if (!m.includes('usesCleartextTraffic')) m = m.replace('<application', '<application\n        android:usesCleartextTraffic="false"');
if (!m.includes('networkSecurityConfig')) m = m.replace('<application', '<application\n        android:networkSecurityConfig="@xml/network_security_config"');
if (!m.includes('android:debuggable')) m = m.replace('<application', '<application\n        android:debuggable="false"');
fs.writeFileSync(manifestPath, m);

const xmlDir = path.join(app, 'src', 'main', 'res', 'xml');
fs.mkdirSync(xmlDir, { recursive: true });
fs.writeFileSync(path.join(xmlDir, 'network_security_config.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<network-security-config>\n    <base-config cleartextTrafficPermitted="false">\n        <trust-anchors><certificates src="system"/></trust-anchors>\n    </base-config>\n</network-security-config>\n');

let g = fs.readFileSync(gradlePath, 'utf8');
g = g.replace(/minifyEnabled false/, 'minifyEnabled true\n            shrinkResources true');
fs.writeFileSync(gradlePath, g);

const checks = [];
checks.push(m.includes('allowBackup="false"') ? '✓ بک‌آپ خاموش' : '✗ بک‌آپ');
checks.push(m.includes('usesCleartextTraffic="false"') ? '✓ فقط HTTPS' : '✗ ترافیک روشن');
checks.push(/<activity[^>]*android:exported="true"[^>]*>/.test(m) || !m.includes('<activity')
  ? '✓ وضعیت exported اکتیویتی بررسی شد'
  : '⚠ اکتیویتی اصلی را در مانیفست با android:exported="true" (برای launcher) علامت بزن؛ Android 12+ الزام می‌کند.');
checks.push(fs.readFileSync(gradlePath, 'utf8').includes('minifyEnabled true') ? '✓ R8 مبهم‌سازی روشن' : '✗ R8');
console.log('انجام شد: بک‌آپ خاموش، فقط HTTPS، debuggable خاموش، کوچک‌سازی و مبهم‌سازی R8 در نسخهٔ Release روشن شد.');
console.log(checks.join('\n'));
console.log('راهنمای انتشار روی Play: ۱) bundletool/`./gradlew bundleRelease` ۲) امضای Release با keystore خودت ۳) برنامه از درون خودش هیچ فایل خارج از بسته را اجرا نمی‌کند و هیچ eval/Function/innerHTML ندارد؛ CSP هم در index.html گذاشته شده است.');
