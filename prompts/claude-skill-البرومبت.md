# البرومبت الجاهز

ثبّت المهارة أول (الشرح تحت). هذا البرومبت لـ Claude Code؛ لباقي البرامج استخدم agent-ابدأ-هنا.md، وبعدها انسخ هذا وحط معلوماتك مكان الأقواس، وأرفق المخطط.

---

استخدم مهارة realistic-walkthrough.

عندي مخطط لـ [مسجد / بيت / محل / مدرسة] في [المدينة]، مرفق. أبغى جولة ثلاثية الأبعاد واقعية أمشي فيها من الشارع إلى كل غرفة، وتطلع لي ملف HTML واحد يشتغل بضغطتين وبدون إنترنت.

- الأدوار: [أرضي + أول + ...]، وارتفاع الدور [3.4 متر، أو: ما أعرف، اقترح]
- الشارع من جهة: [...]
- الطابع: [حديث / تراثي / بسيط]، وهذي صور تعجبني: [أرفقها]
- الخامات: [أرضية رخام، خشب بلوط، ...]. لو ما عندك الخامة، ولّدها بالكود أو دوّر لها صورة برخصة حرة (CC0)، واسألني قبل أي تنزيل.
- لازم يكون منفصل تمامًا: [مثلًا: قسم الرجال عن قسم النساء]
- لازم يكون بينهم طريق: [مثلًا: المدخل إلى المصعد]
- لغة الشاشة: [عربي / إنجليزي]

قبل ما تبدأ: اقرأ المخطط كامل، واسألني مرة وحدة عن الأشياء اللي ما تقدر تعرفها منه.
أثناء الشغل: سو رندر سريع أول، وشوف صورة كل غرفة بالنهار والليل بنفسك، وصلح اللي ما يعجبك، وبعدها الرندر الكامل.
قبل ما تسلمني: لازم كل الفحوصات تطلع all good على الملف النهائي نفسه. وقل لي بصراحة إيش افترضت، وإيش ما انفحص، وأي عيب تعرفه.

---

# The same prompt in English

Use the realistic-walkthrough skill.

Attached is the plan of a [house / shop / school / mosque] in [city]. I want a realistic 3D walk-through, from the street into every room, as one HTML file that opens with a double click and works without internet.

- Levels: [...], floor to floor [3.4 m, or: unknown, suggest one]
- The street is on the [...] side
- Style: [...], pictures I like: [attached]
- Materials: [...]. If one is missing, generate it or find one with a free licence (CC0). Ask me before any download.
- Must stay fully separated: [...]
- Must be connected: [...]
- Screen language: [...]

First read the whole plan and ask me once about everything it does not tell you. Render quickly first, look at a picture of every room by day and night yourself, fix what is wrong, then render in full quality. Before you hand it over, every test must say "all good" on the final file. Tell me honestly what you assumed, what was not tested, and any flaw you know about.

---

# كيف يثبتها الشخص الثاني

1. يحتاج على جهازه: Claude Code، وBlender 4.2 (مجاني)، وNode 22 أو أحدث (مجاني)، ومتصفح Edge أو Chrome. كرت شاشة قوي مو شرط.
2. الملف `realistic-walkthrough.skill` هو ملف مضغوط عادي. يغير آخر اسمه إلى `.zip` ويفكه، ويحط مجلد `realistic-walkthrough` داخل `.claude/skills` في مجلد المستخدم حقه.
3. يفتح Claude Code في مجلد فاضي، يحط فيه المخطط، وينسخ البرومبت.
