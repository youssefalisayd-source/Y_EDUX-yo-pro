# Y_EDUX — Enterprise Educational Ecosystem (v1.0.0)

> منصة تعليمية احترافية للدراسات الاجتماعية (الإعدادي) والتاريخ (الثانوي).
> فكرة، تصميم، وتطوير الأستاذ يوسف علي.

Serverless SPA hosted 100% free on **GitHub Pages**, using **Firebase (v10+ Modular SDK via CDN)** as a headless backend.

## Directory tree

```
Y_EDUX/
├─ index.html              # App shell: all views, modals, drawer, notifications (Phase 1 ✅)
├─ styles.css              # Production design system + motion engine (Phase 1 ✅)
├─ 404.html                # GitHub Pages SPA fallback redirect
├─ manifest.json           # PWA manifest (RTL, Arabic)
├─ README.md
├─ assets/
│  ├─ icons/               # favicon.svg, icon-192.png, icon-512.png
│  └─ img/                 # illustrations / og image
└─ js/                     # (Phase 2)
   ├─ firebase-config.js   # Firebase init + Firestore refs
   ├─ state.js             # Central state manager + localStorage sync
   ├─ router.js            # Hash-based client-side router + route guards
   ├─ auth.js              # Module A: multi-role auth tower
   ├─ admin-cms.js         # Module B: teacher CMS + quiz generator
   ├─ student-core.js      # Module C: lessons, state preservation
   ├─ chrono-line.js       # Module C: interactive timeline parser
   ├─ quiz-engine.js       # Module C: gamified quiz + timer
   ├─ confetti.js          # Canvas confetti celebration
   ├─ parent.js            # Module D: watchtower + WhatsApp bridge
   ├─ ui.js                # toasts, theme, reveal observer, magnetic btns
   └─ app.js               # bootstrap / wiring
```

## Roles
- **Admin** — restricted to Mr. Youssef Ali via UID verification in Firestore.
- **Student** — lessons, chrono-line, quizzes, profile tracking.
- **Parent** — read-only analytics via a 12-char tracking ID.

## Deploy on GitHub Pages
1. Push this folder to a GitHub repo.
2. Settings → Pages → Deploy from branch → `main` / root.
3. Open `https://<user>.github.io/<repo>/`.

## Status
- **Phase 1 (this delivery):** directory tree, `index.html`, `styles.css`. ✅
- **Phase 2 (next):** JavaScript architecture, state manager, Firebase integration hub.

## ✅ المرحلة الثانية — مكتملة (منطق التطبيق الكامل)

تمت برمجة الطبقة البرمجية بالكامل (JavaScript ES Modules) وربطها بالواجهة:

- **مدير الحالة (State Manager):** `js/state.js` — تخزين محلي، اشتراكات لكل مفتاح، حفظ تقدّم الدرس وحالة الاختبار عبر إعادة التحميل.
- **مركز Firebase (Integration Hub):** `js/firebase-config.js` — طبقة `Backend` موحّدة مع محرّك تجريبي (Demo) يعمل بلا إعداد + محرّك Firestore/Auth حقيقي عند تعبئة المفاتيح.
- **الموجّه وحُرّاس الصلاحيات:** `js/router.js` — توجيه Hash، حماية المسارات حسب الدور، تسجيل أمني.
- **الوحدة A — الأمن والهوية:** `js/auth.js` (Admin عبر UID، طالب، ولي أمر عبر معرّف).
- **الوحدة B — لوحة المعلّم:** `js/admin-cms.js` (منشئ محتوى، شريط تنسيق، مولّد اختبارات، نشر إلى Firestore).
- **الوحدة C — نواة الطالب:** `js/student-core.js` + `js/chrono-line.js` + `js/quiz-engine.js` + `js/confetti.js`.
- **الوحدة D — برج ولي الأمر:** `js/parent-watchtower.js` (بحث بالمعرّف، تحليلات، جسر واتساب).

### التشغيل الحيّ (Go Live)
1. أنشئ مشروع Firebase وفعّل Authentication + Firestore.
2. عبّئ `firebaseConfig` و `ADMIN_UID` في `js/firebase-config.js`.
3. ارفع الملفات إلى GitHub Pages — يعمل النظام مباشرة.

> يعمل النظام حاليًا في **الوضع التجريبي** ببيانات مبدئية ما دامت مفاتيح Firebase غير معبّأة.
