/* Interface texts. CONTENT.lang picks one. */
const WORDS={
en:{tour:'Guided tour',plan:'Plan',night:'Night',tips:'Notes',help:'How do I move?',full:'Full screen',close:'Close',planHelp:'Click any place to go there.',helpTitle:'Getting around',
 help1:'<b>Walk:</b> click the floor or any door.',help2:'<b>Look around:</b> press and drag the picture.',help3:'<b>Or use the arrows</b> on the keyboard or on the screen.',help4:'<b>Stairs and lift:</b> step in and a button appears.',ok:'OK',loading:'Preparing the building…',enter:'Walk around yourself',enterTour:'Give me the tour',small:'No gaming skills needed: click where you want to go.',
 outside:'Street',outside2:'Outside',up:'Up to ',down:'Down to ',sit:'Sit down',stand:'Stand up',show:'Show me the place',fail:'The 3D view could not start: ',fwd:'Forward',back:'Back',left:'Turn left',right:'Turn right'},
ar:{tour:'جولة تلقائية',plan:'المخطط',night:'ليل',tips:'ملاحظات',help:'كيف أتحرك؟',full:'شاشة كاملة',close:'إغلاق',planHelp:'اضغط على أي مكان وتنتقل له مباشرة.',helpTitle:'كيف تتجول',
 help1:'<b>تمشي:</b> اضغط على أي مكان في الأرض أو على أي باب.',help2:'<b>تلتفت:</b> اضغط واسحب الصورة.',help3:'<b>أو بالأسهم:</b> من الكيبورد، أو الأزرار تحت في الشاشة.',help4:'<b>الدرج والمصعد:</b> ادخله ويطلع لك زر الدور.',ok:'تمام',loading:'جاري التجهيز…',enter:'ادخل وتجول بنفسك',enterTour:'خذني بجولة',small:'ما تحتاج خبرة ألعاب: اضغط على المكان اللي تبغاه وتمشي له.',
 outside:'الشارع',outside2:'الخارج',up:'اطلع إلى ',down:'انزل إلى ',sit:'اجلس',stand:'قم',show:'شوفها في المكان',fail:'تعذّر تشغيل العرض: ',fwd:'امش للأمام',back:'ارجع للخلف',left:'التفت لليسار',right:'التفت لليمين'}};
const W_=WORDS[CONTENT.lang]||WORDS.en,LOOK={'+y':Math.PI,'-y':0,'+x':-Math.PI/2,'-x':Math.PI/2},yawOf=v=>typeof v==='string'?LOOK[v]:v;
document.documentElement.lang=CONTENT.lang;document.documentElement.dir=CONTENT.lang==='ar'?'rtl':'ltr';document.title=CONTENT.title;
document.querySelectorAll('[data-t]').forEach(e=>e.innerHTML=W_[e.dataset.t]);document.querySelectorAll('[data-l]').forEach(e=>e.setAttribute('aria-label',W_[e.dataset.l]));
document.querySelector('#intro h1').textContent=CONTENT.title;document.querySelector('#intro p').textContent=CONTENT.intro;if(!CONTENT.tips.length)document.getElementById('bTips').hidden=true;if(!CONTENT.tour.length)for(const i of['bTour','enterTour'])document.getElementById(i).hidden=true;
