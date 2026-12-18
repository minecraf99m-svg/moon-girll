# ساخت و نصب «دختر ماه» روی اندروید

## یک‌بار پیش‌نیاز
Node.js (LTS) و Android Studio (با SDK).

## مراحل
    npm install
    npm install @capacitor/core @capacitor/android @capacitor/app @capacitor/filesystem @capacitor/share
    npm install -D @capacitor/cli
    npm run build
    npx cap add android
    npx cap sync android
    node harden-android.mjs
    npx cap open android

پلاگین‌های app (دکمهٔ برگشت)، filesystem و share (ذخیره/اشتراک PNG نقاشی) لازم‌اند؛ بدون آن‌ها خروجی PNG روی اندروید کار نمی‌کند.

## نسخهٔ Release (نصب بدون هشدار)
۱. در Android Studio: Build ← Generate Signed Bundle / APK. برای فایل مستقیم، APK؛ برای گوگل‌پلی، AAB.
۲. یک keystore بساز و آن را و رمزش را جای امن نگه دار (اگر گم شود نمی‌توانی آپدیت بدهی).
۳. حتماً نسخهٔ release را روی گوشی واقعی امتحان کن (چون R8 کدها را فشرده می‌کند).

## Play Protect
- نسخهٔ debug (app-debug.apk) همیشه مشکوک‌تر است؛ فقط release امضاشده بفرست.
- APK نصب‌شده از بیرون گوگل‌پلی ممکن است باز هم یک‌بار پیام «برنامه اسکن نشده» بدهد. با «Scan app» یا «Install anyway» رد می‌شود. برای حذف کامل این پیام باید برنامه از Google Play (حتی Internal testing) نصب شود.

## بعد از هر تغییر
    npm run build && npx cap sync android && node harden-android.mjs
