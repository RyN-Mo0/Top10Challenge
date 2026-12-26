# تحدي توب 10 — Frontend

## التشغيل محليًا

```bash
npm install
npm run dev
```

## بناء نسخة الإنتاج

```bash
npm run build
```

## عنوان الـ API

الواجهة تستخدم افتراضيًا خادم المشروع المنشور على Render:

`https://top10challenge-api.onrender.com`

عند الحاجة إلى تغيير العنوان، أضف متغير البيئة التالي في إعدادات Vercel ثم أعد النشر:

`VITE_API_BASE_URL=https://your-backend-domain.example`

لا تضع `localhost` في إعداد Production على Vercel؛ لأن المتصفح سيحاول الاتصال بجهاز الزائر بدل خادم المشروع.
