# ابدأ من هنا

هذي نسخة Agent تشتغل مع أي نموذج ذكاء اصطناعي: ChatGPT أو Claude أو Gemini أو غيرهم.

**الشرط الوحيد:** البرنامج يكون على جهازك ويقدر يقرأ الملفات ويشغّل أوامر. مثل Codex وClaude Code وAntigravity وCursor. الشات العادي في المتصفح أو الجوال ما ينفع.

## الخطوات
1. ثبّت [Blender 4.2](https://www.blender.org/download/releases/4-2/) و[Node](https://nodejs.org) (22 أو أحدث). الاثنين مجانيين. وتحتاج Edge أو Chrome.
2. حط المخطط والصور في مجلد `plan`.
3. افتح **هذا المجلد** في البرنامج.
4. انسخ البرومبت تحت، واملأ الأقواس.

## البرومبت

> اقرأ الملف AGENTS.md كامل واتبع خطواته بالترتيب.
>
> المخطط في مجلد plan، وهو لـ [مسجد / بيت / محل / مدرسة] في [المدينة]. أبغى جولة ثلاثية الأبعاد واقعية أمشي فيها من الشارع إلى كل غرفة، في ملف HTML واحد يشتغل بدون إنترنت.
>
> - الأدوار: [أرضي + أول]، وارتفاع الدور [3.4 متر، أو: اقترح]
> - الشارع من جهة: [...]
> - الطابع والخامات: [...]
> - لازم يكون منفصل تمامًا: [...]
> - لازم يكون بينهم طريق: [...]
> - لغة الشاشة: [عربي / إنجليزي]
>
> اسألني مرة وحدة عن اللي ما تقدر تعرفه من المخطط، واسألني قبل أي تنزيل. لا تسلمني إلا بعد ما تطلع كل الفحوصات all good على الملف النهائي، وقل لي بصراحة إيش افترضت وإيش ما انفحص.

## English prompt

> Read AGENTS.md completely and follow its steps in order. The plan is in the folder plan: a [house / shop / school / mosque] in [city]. Levels: [...]. The street is on the [...] side. Style and materials: [...]. Must stay separated: [...]. Must be connected: [...]. Screen language: [...]. Ask me once about what the plan does not tell you, and before any download. Hand it over only when every test says "all good" on the final file, and tell me what you assumed and what was not tested.

## لو وقف في النص
افتح نفس المجلد من جديد، حتى لو بنموذج ثاني، واكتب: «اقرأ AGENTS.md وبعدها project/PROGRESS.md وكمّل».
