/* المساعد المحلي: بيفهم السؤال بالعامية ويجاوب من بيانات الجوال (بدون إنترنت وبدون ذكاء خارجي).
   منطق صافي: بيرجّع نص + أزرار وصفية {label,tab|fn|animal|guide}، والواجهة هي اللي بتنفّذها. */
import {D} from '../state.js';
import {isSold,lastW,noOf} from './animals.js';
import {dashData,dueAll,overdue} from './dashboard.js';
import {farmGain,purposeOf} from './gain.js';
import {GUIDES} from './guides.js';
import {profitReport} from './profit.js';
import {curRate} from './rates.js';
import {fmtD,usd} from './format.js';

export const norm=s=>String(s||'').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'')
 .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
 .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u064Aa-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const stem=t=>{const r=t.replace(/^(وال|بال|فال|لل|ال)/,'');return r.length>=2?r:t};
const kw=s=>s.split('|').map(x=>norm(x).split(' ').map(stem).join(' '));

const NAV_AUTO=kw('افتح|افتحلي|فتح|فتحلي|روح|وديني|ودينا|خدني|اذهب|انتقل');
const NAV_SOFT=kw('وين|فين|اعرض|اعرضلي|شوف|ارني|فرجيني|صفحه|شاشه');
const HOW_MANY=kw('كم|قديش|عدد|كام|شو عدد|قد ايش');
const ANIMALW=kw('عجل|عجول|عجولي|بقر|بقره|ابقار|بقرات|حلوب|حلوبه|بكيره|بكيرات|بكاكير|حيوان|حيوانات|راس|روس|ثور|ثيران|مواشي|عندي');
const T_DEBT=kw('دين|ديون|مديون|مديونيه|مستحق|مستحقات');
const T_LATE=kw('متاخر|متاخره|متاخرات|تاخير|تاخرت|تنبيه|تنبيهات');
const T_DOSE=kw('جرعه|جرعات|لقاح|لقاحات|دواء|ادويه|علاج|علاجات|تطعيم');
const T_PROFIT=kw('ربح|ربحت|ارباح|خسار|خسرت|خساره|صافي|مربح|ربحان|خسران');
const T_RATE=kw('صرف|دولار|سعر الدولار');
const T_COST=kw('مصاريف|مصروف|صرفت|تكلفه|تكاليف|مصروفات|كلفني|كلفت');
const T_ADG=kw('زياده');
const ADGCTX=kw('يوم|يوميه|وزن|معدل');
const OVERVIEW=kw('وضع|وضعي|حاله|اخبار|احوال');
const GREET=kw('مرحبا|اهلا|هلا|سلام|مساعده|ساعدني|مساعد|شو بتعمل|شو بتقدر|شو بتعرف|مين انت|كيف بتشتغل|ايش بتعمل|تعليمات');
const STOP=new Set(kw('شو|ايش|كيف|ليش|هل|في|من|الي|الى|علي|على|عن|مع|لما|اذا|يعني|بدي|عندي|انا|هاد|هاي|هيك|كم|وين|متي|ممكن|بس|لازم|يصير|صار|اعمل|اسوي|شلون|عجلي|هو|هي|ما|مو|عم'));

/* صفحات وأوامر: الأخص أول (التعادل بيروح للأول) */
const P=(id,label,k,to)=>({id,label,k:kw(k),...to});
const PAGES=[
 P('alerts','تنبيهات الأدوية واللقاحات','تنبيهات|جرعات متاخره|متاخره',{fn:'alerts'}),
 P('profit','تقرير الربح الصافي','تقرير الربح|صافي الربح|ربح|ارباح|مربح',{fn:'profit'}),
 P('market','أسعار السوق','اسعار السوق|سعر الكيلو|سعر اللحم|سعر البيع|سعر السوق',{fn:'market'}),
 P('rates','سعر الصرف','سعر صرف|صرف|سعر الدولار|دولار',{fn:'rates'}),
 P('qrsheet','طباعة بطاقات الباركود','طباعه باركود|بطاقات باركود|ملصقات باركود|طباعه بطاقات',{fn:'qrsheet'}),
 P('scan','مسح الباركود','مسح باركود|مسح|سكان|كاميرا|باركود',{fn:'scan'}),
 P('settings','الإعدادات والنسخ الاحتياطي','اعدادات|نسخه احتياطيه|باكاب|استعاده|تصدير|اكسل|احتياطي',{fn:'settings'}),
 P('expenses','مصاريف عامة','مصاريف عامه|مصروفات عامه',{tab:'expenses'}),
 P('inseminations','التلقيح','تلقيح|تلقيحات|لقحت|تلقيحه',{tab:'inseminations'}),
 P('calvings','الولادات','ولاده|ولادات|ولدت',{tab:'calvings'}),
 P('milk','الحليب','حليب|حلاب|حلبه',{tab:'milk'}),
 P('wlog','حضور العمال','حضور|غياب|دوام',{tab:'wlog'}),
 P('workers','العمال','عمال|عامل|رواتب|راتب|اجور|اجره',{tab:'workers'}),
 P('stock','مخزون الصيدلية','مخزون|صيدليه',{tab:'stock'}),
 P('treatments','العلاجات','علاجات|علاج|ادويه|دواء|لقاحات|لقاح|تطعيم|جرعات|جرعه',{tab:'treatments'}),
 P('weights','الأوزان','اوزان|وزن|وزنه|ميزان',{tab:'weights'}),
 P('premix','البريمكس','بريمكس|بريميكس',{tab:'premix'}),
 P('meals','الوجبات والتكلفة','وجبات|تكلفه وجبات',{tab:'meals'}),
 P('feed','العلف','علف|اعلاف|موردين|مورد',{tab:'feed'}),
 P('scrap','الستكات','ستك|ستكات',{tab:'scrap'}),
 P('dead','النافقة','نافقه|نافق|نفوق|ميتات',{tab:'dead'}),
 P('pens','الحضائر','حظائر|حضائر|حظيره|حضيره',{tab:'pens'}),
 P('incomes','إيرادات أخرى','ايرادات|ايراد|روث',{tab:'incomes'}),
 P('sales','البيع','بيع|مبيعات|بعت|فاتوره بيع',{tab:'sales'}),
 P('fat','التسمين','تسمين',{tab:'fat'}),
 P('check','فحص البيانات','فحص البيانات|فحص|تدقيق|اخطاء',{tab:'check'}),
 P('needs','احتياج العجل','احتياج',{tab:'needs'}),
 P('calc','حاسبة الخلطات','حاسبه|خلطات|خلطه',{tab:'calc'}),
 P('reports','الملخصات','ملخصات|ملخص|تقارير|تقرير',{tab:'reports'}),
 P('guide','الدليل','دليل|تعليم',{tab:'guide'}),
 P('home','الرئيسية','رئيسيه|لوحه القياده|قياده',{tab:'home'}),
 P('animals','عجول وبقر','حيوانات|عجول|عجل|بقر|ابقار|بكيرات|بكاكير|قايمه',{tab:'animals'})];

export const CHIPS=['كم عجل عندي؟','الجرعات المتأخرة','سعر الصرف','كم ديوني؟','شو الربح الصافي؟','افتح البيع','الزيادة اليومية'];
const PL={'عجل تسمين':'عجول تسمين','بكيرة تسمين':'بكيرات تسمين','بكيرة تخشين':'بكيرات تخشين وتلقيح','بقرة حليب':'أبقار حليب','ثور':'ثيران','أخرى':'أخرى'};
const pageAct=p=>({label:p.id==='home'?'افتح الرئيسية':'افتح «'+p.label+'»',...(p.tab?{tab:p.tab}:{fn:p.fn})});
const m2=n=>n.toFixed(2);

export function help(){return{text:'أنا مساعد المزرعة، بجاوبك من بيانات جوالك وبفتحلك الصفحة يلي بدك ياها، وبشتغل بدون إنترنت. جرّب تسألني:\n• كم عجل عندي؟\n• شو الجرعات المتأخرة؟\n• كم ديوني؟\n• شو سعر الصرف؟\n• شو الربح الصافي؟\n• افتح المبيعات\n• عجل 123 (بطاقة الحيوان)\n• كيف أعالج النفخ؟ (من الدليل)',acts:[]}}

function countAns(A){
 const L=D.animals.filter(a=>!isSold(a)&&!a.arch),by={};L.forEach(a=>{const k=purposeOf(a);by[k]=(by[k]||0)+1});
 const sold=D.animals.filter(isSold).length;let pick=null,name='',one='';
 if(A(kw('بكيره|بكيرات|بكاكير')))pick=['بكيرة تسمين','بكيرة تخشين'],name='بكيرات',one='بكيرة';
 else if(A(kw('بقر|بقره|ابقار|بقرات|حلوب|حلوبه')))pick=['بقرة حليب'],name='أبقار حليب',one='بقرة حليب';
 else if(A(kw('ثور|ثيران')))pick=['ثور'],name='ثيران',one='ثور';
 else if(A(kw('عجل|عجول|عجولي')))pick=['عجل تسمين'],name='عجول تسمين',one='عجل تسمين';
 const acts=[{label:'افتح قائمة الحيوانات',tab:'animals'}];
 if(pick){const n=pick.reduce((s,k)=>s+(by[k]||0),0),parts=pick.length>1?pick.filter(k=>by[k]).map(k=>PL[k]+' '+by[k]):[];
  return{text:n?(n===1?`عندك ${one} وحدة بالمزرعة.`:`عندك ${n} ${name} بالمزرعة${parts.length>1?' ('+parts.join('، ')+')':''}.`):`ما في ${name} مسجلين بالمزرعة حالياً.`,acts}}
 if(!L.length)return{text:'ما في حيوانات مسجلة بالمزرعة حالياً.',acts};
 const parts=Object.keys(PL).filter(k=>by[k]).map(k=>PL[k]+' '+by[k]);
 return{text:`عندك ${L.length} رأس بالمزرعة: ${parts.join('، ')}.${sold?`\nوالمباع/النافق لهلأ: ${sold}.`:''}`,acts}}

function debtsAns(){const X=dashData();
 if(X.debts<=0.005)return{text:'ما في ديون مسجلة عليك حالياً (علف أو صيدليات).',acts:[]};
 return{text:`إجمالي ديونك: ${usd(X.debts)}\n• للموردين (علف): ${usd(X.owed)}\n• للصيدليات: ${usd(X.owedPh)}`,acts:[{label:'افتح العلف',tab:'feed'},{label:'افتح العلاجات',tab:'treatments'}]}}

function lateAns(){const od=overdue(),soon=dueAll().filter(t=>t.late<=0&&t.late>=-14),acts=[{label:'افتح التنبيهات',fn:'alerts'}];
 if(!od.length)return{text:'ما في جرعات متأخرة، كل شي بمواعيده.'+(soon.length?`\nوفي ${soon.length} جرعة قريباً خلال 14 يوم.`:''),acts};
 const top=[...od].sort((a,b)=>b.late-a.late).slice(0,3).map(t=>`• ${t.name} — ${t.tag}: متأخر ${t.late} يوم`);
 const na=new Set(od.map(t=>t.tag)).size;
 return{text:`${od.length===1?'في جرعة وحدة متأخرة':'في '+od.length+' جرعة متأخرة'} (${na===1?'حيوان وحد':na+' حيوان'}):\n${top.join('\n')}${od.length>3?'\n…':''}${soon.length?`\nوفي ${soon.length} قريباً خلال 14 يوم.`:''}`,acts}}

function rateAns(){const r=curRate();
 return{text:r>0?`سعر الصرف المعتمد اليوم: ${r.toLocaleString('en-US')} ل.س للدولار (حسب آخر سعر مسجّل).`:'ما في سعر صرف مسجّل لهلأ. سجّله من صفحة سعر الصرف.',acts:[{label:'افتح سعر الصرف',fn:'rates'}]}}

function profitAns(){const R=profitReport(),line=s=>`• ${s.label}: ${s.net>=0?'ربح':'خسارة'} ${usd(Math.abs(s.net))}`,
  S=[...R.sections,...(R.hasOther?[R.other]:[])].filter(s=>s.liveN+s.soldN+s.deadN>0);
 return{text:`صافي المزرعة حسب التقرير: ${R.net>=0?'ربح':'خسارة'} ${usd(Math.abs(R.net))} (بعد خصم التكاليف والرواتب والمصاريف العامة).${S.length?'\n'+S.map(line).join('\n'):''}`,
  acts:[{label:'افتح تقرير الربح',fn:'profit'},{label:'أسعار السوق (الربح الحالي)',fn:'market'}]}}

function costAns(){const X=dashData();
 return{text:`إجمالي التكاليف المسجّلة: ${usd(X.total)}\n(شراء حيوانات + علف + علاجات + تكاثر + رواتب + مصاريف عامة).`,acts:[{label:'افتح الملخصات',tab:'reports'},{label:'افتح المصاريف العامة',tab:'expenses'}]}}

function adgAns(){const G=farmGain(),row=(t,g)=>g.n?(g.counted?`• ${t}: ${g.adg===null?'—':m2(g.adg)+' كغ/يوم'} (محسوبة من ${g.counted} من ${g.n} رأس إلهم وزنتين أو أكتر)`:`• ${t}: لسا ما في وزنتين لأي رأس`):'';
 const r=[row('عجول التسمين',G.calves),row('بكيرات التسمين',G.heifers)].filter(Boolean);
 return{text:r.length?'الزيادة اليومية بالتسمين:\n'+r.join('\n'):'ما في عجول أو بكيرات تسمين مسجلة لحساب الزيادة.',acts:[{label:'افتح التسمين',tab:'fat'}]}}

function overviewAns(A){const c=countAns(A),d=debtsAns(),l=lateAns(),p=profitAns();
 return{text:[c.text.split('\n')[0],d.text.split('\n')[0],l.text.split('\n')[0],p.text.split('\n')[0]].join('\n'),acts:[{label:'افتح الرئيسية',tab:'home'}]}}

function animalAns(n,auto){
 const toks=[...new Set(n.match(/[a-z]?\d+/g)||[])];if(!toks.length)return null;
 const hit=[];toks.forEach(t=>D.animals.forEach(a=>{if((String(a.tag).toLowerCase()===t||(/^\d+$/.test(t)&&noOf(a)===+t))&&!hit.includes(a))hit.push(a)}));
 if(!hit.length)return null;hit.sort((a,b)=>isSold(a)-isSold(b));
 const one=a=>{const lw=lastW(a),late=dueAll().filter(t=>t.tag===a.tag&&t.late>0).map(t=>t.name);
  return[`${a.tag} — ${a.type||'حيوان'}${a.breed?' '+a.breed:''} (${PL[purposeOf(a)]||purposeOf(a)})`,
   isSold(a)?(a.dead?'الحالة: نافق':'الحالة: مباع '+fmtD(a.saleDate)):'الحالة: موجود بالمزرعة',
   lw?`آخر وزن: ${lw.w} كغ بتاريخ ${fmtD(lw.date)}`:'ما في وزن مسجّل',
   late.length?'جرعات متأخرة: '+[...new Set(late)].join('، '):''].filter(Boolean).join('\n')};
 if(hit.length===1){const a=hit[0],act={label:'افتح بطاقة '+a.tag,animal:a.tag};return{text:one(a),acts:[act],auto:auto?act:null}}
 return{text:`لقيت ${hit.length} حيوانات بهالرقم، اختار واحد:`,acts:hit.slice(0,6).map(a=>({label:a.tag+' — '+(PL[purposeOf(a)]||''),animal:a.tag}))}}

const GN=GUIDES.map(g=>({g,t:norm(g.title),rows:g.body.map(r=>({r,h:norm(r[0]),b:norm(r[1])}))}));
function guideAns(T){
 const q=[...new Set(T.filter(t=>t.length>=3&&!STOP.has(t)&&!/^\d+$/.test(t)))];if(!q.length)return null;
 let best=null;
 GN.forEach(e=>{let s=0;q.forEach(t=>{s+=e.t.includes(t)?3:e.rows.some(x=>x.h.includes(t))?2:e.rows.some(x=>x.b.includes(t))?1:0});if(s>=2&&(!best||s>best.s))best={e,s}});
 if(!best)return null;
 let row=best.e.rows[0],rs=-1;best.e.rows.forEach(x=>{const s=q.reduce((a,t)=>a+(x.h.includes(t)?2:0)+(x.b.includes(t)?1:0),0);if(s>rs){rs=s;row=x}});
 let tx=row.r[1];if(tx.length>340)tx=tx.slice(0,340).replace(/\s+\S*$/,'')+'…';
 return{text:`من الدليل — ${best.e.g.title}\n${row.r[0]}: ${tx}\n(معلومات إرشادية عامة وأرقامها تقريبية).`,acts:[{label:'افتح الدليل',guide:best.e.g.id}]}}

export function ask(q){
 const n=norm(q);if(!n)return help();
 const T=n.split(' ').map(stem),N=' '+T.join(' ')+' ';
 const A=ws=>ws.some(k=>k.includes(' ')?N.includes(' '+k+' '):T.some(t=>t===k||(k.length>=4&&t.startsWith(k))));
 const auto=A(NAV_AUTO),soft=A(NAV_SOFT);
 const an=animalAns(n,auto);if(an)return an;
 let page=null,ps=0;PAGES.forEach(p=>{const s=p.k.reduce((a,k)=>a+((k.includes(' ')?N.includes(' '+k+' '):T.some(t=>t===k||(k.length>=4&&t.startsWith(k))))?1+(k.split(' ').length-1)*2:0),0);if(s>ps){ps=s;page=p}});
 let r=null;
 if(A(T_DEBT))r=debtsAns();
 else if(A(T_LATE)&&(A(T_DOSE)||!A(T_PROFIT)))r=lateAns();
 else if(A(T_ADG)&&A(ADGCTX))r=adgAns();
 else if(A(T_PROFIT))r=profitAns();
 else if(A(T_RATE)&&!auto)r=rateAns();
 else if(A(T_COST)&&(A(HOW_MANY)||!page||page.id!=='expenses'))r=costAns();
 else if(A(HOW_MANY)&&A(ANIMALW))r=countAns(A);
 else if(A(OVERVIEW))r=overviewAns(A);
 if(auto&&page){const act=pageAct(page);return{text:r?r.text:`تمام، عم فتحلك «${page.label}».`,acts:r?[act,...r.acts.filter(x=>x.label!==act.label)]:[act],auto:act}}
 if(r)return r;
 const short=T.length<=4;
 if(page&&(soft||short))return{text:`هي صفحة «${page.label}»:`,acts:[pageAct(page)]};
 if(A(GREET)&&T.length<=5)return help();
 const g=guideAns(T);if(g)return g;
 if(page)return{text:`يمكن بدك صفحة «${page.label}»؟`,acts:[pageAct(page)]};
 return{text:'ما فهمت سؤالك منيح. جرّب تسأل بطريقة تانية، أو اختار من الأسئلة السريعة تحت. وإذا بدك صفحة معيّنة قلّي «افتح…» واسمها.',acts:[]}}
