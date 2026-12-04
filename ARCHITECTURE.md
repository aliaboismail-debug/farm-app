# بنية التطبيق (v2.4)

تطبيق ويب PWA بدون إطار عمل. الكود وحدات ES (Modules) بدون أدوات بناء. القاعدة الأساسية: **كل طبقة بتستورد من الطبقات الأدنى منها بس**.

```
js/
  main.js            التشغيل فقط
  config.js          رقم الإصدار
  state.js           الحالة المشتركة: D (البيانات)، S (الإعدادات)، V (حالة العرض)
  data/              الوحيدة اللي بتلمس IndexedDB: db.js (قراءة/كتابة/تراجع)، backup.js
  domain/            حسابات صافية بدون DOM: format, rates, animals, accounts, dashboard, entities, export
  services/          خدمات: sptoday (سعر الدولار)، xlsx، qr-render، qr-cards، images، share
  ui/                مكونات مشتركة: dom, dialog, shell (التنقل), fields, attach, charts, icons, undo, fab, inputs
  features/          شاشات الأقسام: home, list, forms, statements, animal, photos, rates, settings, qr, alerts, export
```

## قواعد
1. `domain/` و`data/` ما فيها أي `document` أو `toast` أو `dlg`.
2. أي قسم جديد (تلقيح، ولادات، حليب، عمال…): ملف بيانات/حسابات بـ `domain/` + شاشة بـ `features/` + تسجيله بـ `main.js`.
3. التخزين كله عبر `data/db.js`. لما نضيف Firebase بنبدّل داخل هالطبقة بدون ما نلمس الواجهة.
4. الصفحات الرئيسية بتسجّل نفسها بـ `routes` (ui/shell.js) من `main.js` حتى ما يستورد الهيكل من الشاشات.
5. قبل أي رفع: `eslint js` لازم يعطي صفر أخطاء.

## ملاحظات
- الوحدات ما بتشتغل بفتح الملف مباشرة (file://). استخدم رابط GitHub Pages أو خادم محلي.
- في دورتين استيراد بين شاشات متجاورة (qr ↔ animal ↔ forms): دوال فقط، بتشتغل بدون مشاكل، وبنفكّها لما نعمل نظام تنقل موحد.
- مرفقات الصور (فواتير، لوحة الميزان) محفوظة بالسجل بحقل `att` = [{d: صورة, t: وقت التصوير ISO, s: cam|file}].
- إلغاء تنبيه علاج: حقل `remindOff` بالسجل (بيتصفّر إذا تغيّر موعد التنبيه).
