/* Screen languages: ar (the texts written in the other files), de and en. tr() translates a text, TT() a tip or a tour stop
   by its number. Signs inside the building are objects and stay as they are. The choice is kept (localStorage) and can be
   given in the link: ?lang=de or ?lang=en. A text without a translation shows in Arabic, so nothing ever goes blank. */
const LANGS={ar:'ع',de:'DE',en:'EN'};
let LANG=(()=>{let s=null;try{s=localStorage.getItem('lang')}catch(e){}const q=new URLSearchParams(location.search).get('lang');return LANGS[q]?q:LANGS[s]?s:'ar'})();
const WORDS={
de:{
'البدروم':'Untergeschoss','الأرضي':'Erdgeschoss','الأول':'1. Obergeschoss','الثاني':'2. Obergeschoss',
'وضوء وحمامات النساء':'Waschraum und WC Frauen','وضوء وحمامات الرجال':'Waschraum und WC Männer','مغسلة الأموات':'Totenwaschraum',
'درج A':'Treppe A','درج B':'Treppe B','مصعد النساء':'Aufzug Frauen','مصعد الرجال':'Aufzug Männer',
'ممر وضوء النساء':'Flur zum Waschraum Frauen','ممر وضوء الرجال':'Flur zum Waschraum Männer',
'بهو انتظار النساء':'Wartebereich Frauen','بهو انتظار الرجال':'Wartebereich Männer',
'حوش النساء المسقوف':'Überdachter Hof Frauen','حوش النساء':'Hof Frauen','حوش الرجال المسقوف':'Überdachter Hof Männer','حوش الرجال':'Hof Männer',
'ممر المغسلة':'Flur zum Totenwaschraum','مصلى الرجال':'Gebetsraum Männer','مصلى النساء':'Gebetsraum Frauen','مدخل المدرسة':'Eingang Schule',
'المطبخ':'Küche','خدمة المطبخ والغسيل':'Küchenservice und Wäsche','غرفة المعدات':'Technikraum','ممر المطبخ':'Küchenflur','ممر الخدمة':'Serviceflur',
'بهو البدروم':'Vorraum Untergeschoss','ممر التوزيع':'Verteilerflur','الفصل الأول':'Klassenraum 1','الفصل الثاني':'Klassenraum 2','ممر الفصول':'Flur der Klassenräume',
'درج المدرسة':'Schultreppe','المدرسة':'Schule','حمامات المدرسة':'WC Schule','المستودع':'Lager',
'مدخل مصلى النساء':'Eingang Gebetsraum Frauen','رفوف أحذية الرجال':'Schuhregale Männer','رفوف أحذية النساء':'Schuhregale Frauen',
'بهو النساء':'Vorraum Frauen','بهو الرجال':'Vorraum Männer','ردهة مصلى الرجال':'Vorraum Gebetsraum Männer','مخرج طوارئ النساء':'Notausgang Frauen',
'جولة تلقائية':'Geführte Tour','المخطط':'Grundriss','ليل':'Nacht','التعديلات':'Vorschläge','كيف أتحرك؟':'Steuerung','شاشة كاملة':'Vollbild',
'إغلاق':'Schließen','اضغط على أي مكان وتنتقل له مباشرة.':'Tippen Sie auf einen Ort, um direkt dorthin zu gelangen.','تعديلات مقترحة':'Vorgeschlagene Änderungen',
'امش للأمام':'Vorwärts gehen','التفت لليسار':'Nach links drehen','ارجع للخلف':'Zurückgehen','التفت لليمين':'Nach rechts drehen',
'كيف تتجول':'So bewegen Sie sich','تمشي:':'Gehen:','اضغط على أي مكان في الأرض أو على أي باب.':'Tippen Sie auf eine Stelle am Boden oder auf eine Tür.',
'تلتفت:':'Umsehen:','اضغط واسحب الصورة.':'Bild drücken und ziehen.','أو بالأسهم:':'Oder mit den Pfeilen:','من الكيبورد، أو الأزرار تحت في الشاشة.':'auf der Tastatur oder mit den Tasten unten.',
'الدرج والمصعد:':'Treppe und Aufzug:','ادخله ويطلع لك زر الدور.':'Hineingehen, dann erscheint die Etagentaste.','تمام':'OK',
'أنت الآن في الشارع قدام المسجد. ادخل من بوابة الرجال أو النساء، والأبواب تفتح لك لما تقرب منها.':'Sie stehen auf der Straße vor der Moschee. Gehen Sie durch das Tor der Männer oder der Frauen; die Türen öffnen sich, wenn Sie näher kommen.',
'جاري تجهيز المسجد…':'Die Moschee wird vorbereitet…','ادخل وتجول بنفسك':'Selbst umsehen','خذني بجولة':'Führung starten',
'ما تحتاج خبرة ألعاب: اضغط على المكان اللي تبغاه وتمشي له.':'Keine Spielerfahrung nötig: Tippen Sie auf den Ort, an den Sie möchten.',
'اطلع إلى':'Hinauf ins','انزل إلى':'Hinunter ins','قم':'Aufstehen','اجلس على السجاد':'Auf den Teppich setzen','شوفها في المكان':'Vor Ort ansehen',
'القبلة المحسوبة ≈ 131.6°':'Berechnete Qibla ≈ 131,6°','تعذّر تشغيل العرض ثلاثي الأبعاد:':'Die 3D-Ansicht startet nicht:','— جرّب Edge أو Chrome محدّث.':'— bitte ein aktuelles Edge oder Chrome verwenden.',
'مشروع مسجد':'Moschee-Projekt','مشروع مسجد | جولة واقعية':'Moschee-Projekt | Realistischer Rundgang','الشارع':'Straße','خارج المبنى':'Außerhalb des Gebäudes'},
en:{
'البدروم':'Basement','الأرضي':'Ground floor','الأول':'First floor','الثاني':'Second floor',
'وضوء وحمامات النساء':"Women's ablution and WC",'وضوء وحمامات الرجال':"Men's ablution and WC",'مغسلة الأموات':'Washing room for the deceased',
'درج A':'Stair A','درج B':'Stair B','مصعد النساء':"Women's lift",'مصعد الرجال':"Men's lift",
'ممر وضوء النساء':"Corridor to women's ablution",'ممر وضوء الرجال':"Corridor to men's ablution",
'بهو انتظار النساء':"Women's waiting lobby",'بهو انتظار الرجال':"Men's waiting lobby",
'حوش النساء المسقوف':"Women's covered courtyard",'حوش النساء':"Women's courtyard",'حوش الرجال المسقوف':"Men's covered courtyard",'حوش الرجال':"Men's courtyard",
'ممر المغسلة':'Corridor to the washing room','مصلى الرجال':"Men's prayer hall",'مصلى النساء':"Women's prayer hall",'مدخل المدرسة':'School entrance',
'المطبخ':'Kitchen','خدمة المطبخ والغسيل':'Kitchen service and laundry','غرفة المعدات':'Plant room','ممر المطبخ':'Kitchen corridor','ممر الخدمة':'Service corridor',
'بهو البدروم':'Basement lobby','ممر التوزيع':'Distribution corridor','الفصل الأول':'Classroom 1','الفصل الثاني':'Classroom 2','ممر الفصول':'Classroom corridor',
'درج المدرسة':'School stair','المدرسة':'School','حمامات المدرسة':'School toilets','المستودع':'Storage',
'مدخل مصلى النساء':"Entrance to the women's prayer hall",'رفوف أحذية الرجال':"Men's shoe racks",'رفوف أحذية النساء':"Women's shoe racks",
'بهو النساء':"Women's lobby",'بهو الرجال':"Men's lobby",'ردهة مصلى الرجال':"Men's prayer hall vestibule",'مخرج طوارئ النساء':"Women's emergency exit",
'جولة تلقائية':'Guided tour','المخطط':'Plan','ليل':'Night','التعديلات':'Suggestions','كيف أتحرك؟':'Controls','شاشة كاملة':'Full screen',
'إغلاق':'Close','اضغط على أي مكان وتنتقل له مباشرة.':'Tap any place to go straight there.','تعديلات مقترحة':'Suggested changes',
'امش للأمام':'Walk forward','التفت لليسار':'Turn left','ارجع للخلف':'Step back','التفت لليمين':'Turn right',
'كيف تتجول':'How to get around','تمشي:':'Walk:','اضغط على أي مكان في الأرض أو على أي باب.':'click any spot on the floor or any door.',
'تلتفت:':'Look around:','اضغط واسحب الصورة.':'press and drag the picture.','أو بالأسهم:':'Or use the arrows:','من الكيبورد، أو الأزرار تحت في الشاشة.':'on the keyboard, or the buttons at the bottom of the screen.',
'الدرج والمصعد:':'Stairs and lift:','ادخله ويطلع لك زر الدور.':'step in and the floor button appears.','تمام':'Got it',
'أنت الآن في الشارع قدام المسجد. ادخل من بوابة الرجال أو النساء، والأبواب تفتح لك لما تقرب منها.':"You are standing in the street in front of the mosque. Go in through the men's or the women's gate; the doors open as you come close.",
'جاري تجهيز المسجد…':'Preparing the mosque…','ادخل وتجول بنفسك':'Explore on your own','خذني بجولة':'Take the tour',
'ما تحتاج خبرة ألعاب: اضغط على المكان اللي تبغاه وتمشي له.':'No gaming skills needed: click where you want to go.',
'اطلع إلى':'Up to','انزل إلى':'Down to','قم':'Stand up','اجلس على السجاد':'Sit on the carpet','شوفها في المكان':'Show me there',
'القبلة المحسوبة ≈ 131.6°':'Calculated qibla ≈ 131.6°','تعذّر تشغيل العرض ثلاثي الأبعاد:':'The 3D view could not start:','— جرّب Edge أو Chrome محدّث.':'— try an up-to-date Edge or Chrome.',
'مشروع مسجد':'Mosque project','مشروع مسجد | جولة واقعية':'Mosque project | Realistic walk-through','الشارع':'Street','خارج المبنى':'Outside the building'}};
const LTOUR={
de:['Die Fassade der Moschee zur Straße. Das Tor vor Ihnen ist für die Männer.','Der offene Hof der Männer. Von hier geht es zum Gebetsraum, zu den Aufzügen und zum Waschraum.','Der Waschraum der Männer am Ende des Flurs.','Der Gebetsraum der Männer im Erdgeschoss, vor Ihnen der Mihrab.','Hier waren die Türen zum Hof der Frauen. Sie wurden entfernt, die Wand ist jetzt geschlossen.','Mihrab und Minbar.','Jetzt fahren wir mit dem Aufzug in den 1. Stock.','Der Gebetsraum der Männer im 1. Obergeschoss.','Der Mihrab und die Maschrabiyya-Fenster zur Straße.','Setzen Sie sich und schauen Sie sich um. Die Tour ist zu Ende, Sie können allein weitergehen.'],
en:['The front of the mosque on the street. The gate in front of you is for men.',"The men's open courtyard. From here you reach the prayer hall, the lifts and the ablution room.","The men's ablution room at the end of the corridor.","The men's prayer hall on the ground floor, with the mihrab ahead.","The doors to the women's courtyard were here. They were removed and the wall is now closed.",'The mihrab and the minbar.','Now we take the lift to the first floor.',"The men's prayer hall on the first floor.",'The mihrab and the mashrabiya windows on the street.','Sit for a moment and look around. The tour is over; you can carry on by yourself.']};
const LTIPS={
de:[['Zuerst die Qibla-Richtung','Der Plan richtet die Reihen zur Straße aus; die Gebäudeachse liegt laut Stadtkarte bei etwa 163° von Norden. Die berechnete Qibla liegt hier bei 131,6°, also etwa 32° links vom Mihrab. Ein Vermesser muss den Winkel bestätigen; danach werden Reihen und Mihrab gedreht, was die Zahl der Betenden ändert. Die Taste stellt Sie in die berechnete Qibla-Richtung.'],
['Zweiter Ausgang für den Gebetsraum im Erdgeschoss','Nachdem die beiden Türen zum Hof der Frauen entfernt wurden, bleiben zwei Türen, beide zum selben Hof der Männer. Vorschlag: ein 1 m breiter Notausgang in der Straßenwand links vom Mihrab, nach außen öffnend und ohne Weg durch den Frauenbereich. Freigabe durch den Brandschutzplaner.'],
['Zweiter Ausgang für den 1. und 2. Stock','Der Gebetsraum der Männer hatte eine zweite Tür zum Vorraum der Frauen; sie wurde entfernt. Es bleibt eine Tür für 137 Betende pro Etage, was für die Flucht meist nicht reicht. Auch der Gebetsraum der Frauen im 2. Stock hat jetzt nur eine Tür. Vorschlag: eine Fluchttreppe im hinteren rechten Freiraum über dem Serviceflur, mit einer Tür für Männer und einer getrennten für Frauen, freizugeben durch den Brandschutzplaner.'],
['Oberlichter statt der beiden Türen','Der Gebetsraum im Erdgeschoss hat kein Tageslicht. Vorschlag: ein Band aus Milchglas oberhalb von 2,4 m in den Wänden zu beiden Höfen: Licht kommt herein, niemand ist zu sehen.'],
['Eine Außentür, die die Wärme hält','Der Plan hat ein Straßentor, dann einen offenen Hof, dann Öffnungen ohne Türen bis zu den Aufzügen. Im Winter braucht es eine automatische Glastür am Beginn des überdachten Teils jedes Hofs.'],
['Bereich zum Schuheausziehen im Erdgeschoss','Die beiden Türen des Gebetsraums führen vom Hof direkt auf den Teppich. Vorschlag: ein 1,2 m tiefer Vorbereich innen mit Regalen und einer Bank, damit der Teppich bei Regen sauber und trocken bleibt.'],
['Die Tür von Treppe B im 1. Stock liegt auf halber Treppe','Der Notausgang der Frauen ist am hinteren Podest gezeichnet; bei einer zweiläufigen Treppe liegt es etwa 2 m unter oder über der Etage. Entweder wandert die Tür zum Vorraum, oder die Treppe ändert ihre Form. Sie stehen jetzt auf dem Podest.'],
['Schultreppe: geringe Höhe an der Tür','Die Tür im Untergeschoss ist unter dem Zwischenpodest gezeichnet; die lichte Höhe dort beträgt etwa 1,9 m. Besser wäre die Tür am Ende des zweiten Laufs zur Straße hin.'],
['Tageslicht für die Klassenräume','Die beiden Klassenräume im Untergeschoss haben keine Fenster. Nötig ist ein echter Lichthof oder ein Umzug in ein oberes Geschoss, sonst werden sie als Unterrichtsräume womöglich nicht genehmigt.']],
en:[['The qibla direction first','The plan points the rows toward the street, and the building axis on the city map is about 163° from north. The calculated qibla here is 131.6°, so the difference is about 32° to the left of the mihrab. A surveyor must confirm the angle; then the rows and the mihrab are turned, which changes how many people fit. The button stands you facing the calculated qibla.'],
['A second exit for the ground-floor prayer hall',"With the two doors to the women's courtyard removed, two doors are left, both onto the same men's courtyard. Proposal: a 1 m emergency door in the street wall left of the mihrab, opening outwards and not passing the women's area. To be approved by the fire engineer."],
['A second exit for the first and second floors',"The men's prayer hall had a second door onto the women's vestibule; it was removed. One door is left for 137 people on each floor, which is usually not enough for escape. The women's prayer hall on the second floor also has only one door now. Proposal: an escape stair in the free space at the back right, above the service corridor, with one door for men and a separate one for women, to be approved by the fire engineer."],
['High windows where the two doors were','The ground-floor prayer hall has no daylight at all. Proposal: a band of frosted glass above 2.4 m in the walls to both courtyards: light comes in, nobody can be seen.'],
['An outer door that keeps the warmth in','The plan has a street gate, then an open courtyard, then openings without doors up to the lifts. In winter an automatic glass door is needed where the covered part of each courtyard begins.'],
['A place to take off shoes on the ground floor','Both prayer-hall doors open from the courtyard straight onto the carpet. Proposal: a 1.2 m deep entrance zone inside with shelves and a bench, so the carpet stays clean and dry when it rains.'],
['The stair B door on the first floor sits half way up the stair',"The women's emergency door is drawn at the back landing, which in a two-flight stair is about 2 m below or above the floor. Either the door moves to the lobby side or the stair changes shape. You are standing on the landing now."],
['School stair: low headroom at the door','The basement door is drawn under the middle landing, where the clear height is about 1.9 m. Better to move the door to the end of the second flight, toward the street.'],
['Daylight for the classrooms','The two classrooms in the basement have no windows. They need a real light well or a move to an upper floor; otherwise they may not be approved as teaching rooms.']]};
function tr(s){if(LANG==='ar'||s==null)return s;const k=String(s).trim(),w=WORDS[LANG][k];return w===undefined?s:String(s).replace(k,w)}
function TT(kind,i,ar){return LANG==='ar'?ar:((kind==='tips'?LTIPS:LTOUR)[LANG][i]??ar)}
/* texts written into the page itself: kept once in Arabic, shown in the chosen language */
const ORIG=new WeakMap(),LIVE='script,.langs,#where,#act,#cap,#tiplist';
function langPage(){const h=document.documentElement;h.lang=LANG;h.dir=LANG==='ar'?'rtl':'ltr';
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){if(n.parentElement.closest(LIVE)||!n.nodeValue.trim())continue;if(!ORIG.has(n))ORIG.set(n,n.nodeValue);n.nodeValue=tr(ORIG.get(n))}
  for(const e of document.querySelectorAll('[aria-label]')){if(e.closest('.langs'))continue;e.dataset.ar??=e.getAttribute('aria-label');e.setAttribute('aria-label',tr(e.dataset.ar))}
  h.dataset.title??=document.title;document.title=tr(h.dataset.title);
  for(const b of document.querySelectorAll('.langs button'))b.setAttribute('aria-pressed',b.dataset.l===LANG)}
function setLang(l){if(!LANGS[l])return;LANG=l;try{localStorage.setItem('lang',l)}catch(e){}langPage();window.onLang?.()}
for(const b of document.querySelectorAll('.langs button'))b.onclick=e=>{e.stopPropagation();setLang(b.dataset.l)};
langPage();
