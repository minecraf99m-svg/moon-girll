# راهنمای امنیت و انتشار (دختر ماه)

## ۱. ساخت نسخهٔ Release (نه debug)
فایل app-debug.apk نسخهٔ debuggable است و Play Protect و گوگل‌پلی آن را قبول نمی‌کنند. در Android Studio:
Build ← Generate Signed Bundle / APK ← Android App Bundle (AAB)، با keystore اختصاصی. کلید را در جای امن نگه دار و گم نکن.

## ۲. تنظیمات android/app/build.gradle (بعد از npx cap add android)
    buildTypes { release { minifyEnabled true; shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro' } }
و targetSdk را به آخرین نسخهٔ موردنیاز Play برسان.

## ۳. AndroidManifest.xml
- android:allowBackup="false"  (الان true است و داده‌ها قابل بک‌آپ‌گیری‌اند)
- android:usesCleartextTraffic="false"
- مجوز INTERNET را اگر برنامه کاملاً آفلاین است حذف کن.

## ۴. نکتهٔ مهم دربارهٔ کد VIP
کد به‌صورت هش در src/vip.ts است، نه متن ساده؛ ولی هر کس APK را باز کند می‌تواند منطق را دور بزند.
برای محافظت واقعی: اعتبارسنجی روی سرور، یا Google Play Billing.
