# حقيبة النشر على Google Play و Apple App Store — تطبيق صيانتي (Siyanati)

كل النصوص والإعدادات الجاهزة للنسخ واللصق مباشرة في **Google Play Console** و **App Store Connect**.

---

## 1. بيانات المتجر (بالعربية)

* **اسم التطبيق (App Name):** `صيانتي — إدارة محلات الصيانة`
* **الوصف المختصر (Short Description - 80 حرف):**
  `إدارة محلات صيانة الموبايل واللابتوب مع عدّاد العميل، إيصالات واتساب وصافي الربح`
* **الفئة (Category):** الأعمال (Business) / الإنتاجية (Productivity)
* **الوصف الكامل (Full Description):**
  > **صيانتي** هو التطبيق الأسهل والأسرع لإدارة محلات ومراكز صيانة الموبايلات واللابتوب — يعمل بدون إنترنت ويدعم العملة والتسعير التلقائي لمصر ودول الخليج.
  >
  > **أبرز المميزات:**
  > • استلام الجهاز وإصدار تذكرة صيانة في 20 ثانية مع تصوير الجهاز لحماية المحل.
  > • رسم نقش قفل الشاشة (Pattern Lock) وحفظ الرقم السري ومرفقات الجهاز.
  > • عدّاد تنازلي مباشر للعميل لمعرفة الوقت المتبقي للاستلام بالثانية.
  > • نظام الموافقة الإلكترونية للعميل على سعر الصيانة قبل البدء.
  > • إيصال حراري (80mm) وفاتورة A4/PDF بـ QR Code + رسائل واتساب جاهزة بضغطة زر.
  > • حساب صافي الربح الحقيقي بعد قطع الغيار والمصاريف (باليوم / الشهر / السنة / الكل).
  > • صلاحيات المدير vs الفني (إخفاء الأرباح وأسعار القطع عن الفنيين بـ PIN).
  > • فحص الضمان برقم الإيصال أو IMEI.
  > • باقة ULTRA: عدد أجهزة غير محدود + مخزن قطع الغيار وتنبيه النواقص + حساب عمولات الفنيين + تصدير Excel.

---

## 2. بيانات المتجر (English Listing)

* **App Name:** `Siyanati — Repair Shop Manager`
* **Short Description:** `Manage mobile & laptop repair shops with live countdown, receipts & net profit.`
* **Keywords:** `repair shop, mobile repair, phone service, receipt printer, warranty tracker, صيانة موبايل, ادارة محلات`

---

## 3. رابط سياسة الخصوصية (إلزامي في Google Play و App Store)
`https://siyanati-app.pages.dev/privacy.html`

---

## 4. خطوات استخراج ملف الأندرويد (`.aab`) لـ Google Play في 5 دقائق بدون Android Studio
1. التطبيق مرفوع وشغال عالمياً الآن على **Cloudflare Pages**: `https://siyanati-app.pages.dev`.
2. افتح موقع **https://www.pwabuilder.com** والصق رابط `https://siyanati-app.pages.dev`.
3. اضغط **Package For Stores** ⬅️ اختر **Android (Google Play)** ⬅️ اضغط **Download Package**.
4. ستحصل على ملف `.aab` رسمي ترفعه مباشرة في **Google Play Console** (حساب المطور \$25 مرة واحدة).

---

## 5. خطوات استخراج ملف الآيفون (`.ipa`) لـ Apple App Store
1. بعد تفعيل حساب **Apple Developer** (\$99 سنوياً).
2. ارفع مجلد المشروع إلى GitHub واستخدم **Capacitor** (ملفات `package.json` و `capacitor.config.json` جاهزة داخل المجلد) مع **Codemagic.io** (بناء سحابي لـ iOS بدون الحاجة لجهاز Mac) لرفع النسخة مباشرة إلى App Store Connect / TestFlight.
