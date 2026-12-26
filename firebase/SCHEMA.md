# تصميم Firebase (المرحلة 2) — تصميم فقط، غير مربوط بالتطبيق

## الهيكل (multi-tenant)
users/{uid}
  - farmName, planType: 'free'|'pro', aiQuota (عدد), aiQuotaResetAt
  - animals/{id}, weights/{id}, treatments/{id}, wlog/{id}, expenses/{id} ... (نفس أسماء STORES في js/state.js)

## القواعد
- ملف `firestore.rules`: المالك فقط يقرأ/يكتب بياناته. `planType` و`aiQuota` لا تُعدَّل من التطبيق، فقط من Cloud Function (Admin SDK).

## التحليل الذكي السحابي
- التطبيق يستدعي Cloud Function `askAI` (مفتاح الذكاء الاصطناعي على السيرفر فقط، لا يوجد بالتطبيق أبداً).
- الدالة تتحقق من uid، تخصم 1 من aiQuota، وترفض إذا الرصيد 0 (التطبيق يعرض رسالة «انتهى رصيدك المجاني»).
- لا يُرسل شيء قبل موافقة المستخدم (نافذة خصوصية موجودة بالواجهة).
- المساعد المحلي يبقى مجانياً وبدون إنترنت.

## تنبيهات قبل التنفيذ
- التسجيل: Google أو إيميل (Spark مجاني + offline persistence).
- التحقق من توفر خدمات Firebase/الفوترة من سوريا قبل البدء.
- حالياً `js/services/aicloud.js` مجرد بوابة (gate) جاهزة للربط.
