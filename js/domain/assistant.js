/* المساعد المحلي: بيفهم السؤال بالعامية ويجاوب من بيانات الجوال (بدون إنترنت وبدون ذكاء خارجي).
   منطق صافي: ask(q,ctx) بيرجّع {text,acts,detail,topic,auto}. الأزرار وصفية {label,tab|fn|animal|guide|say}، والواجهة بتنفّذها.
   المبدأ: ما بنخمّن. إذا المعلومة مسجّلة بنجاوب منها مع التفاصيل، وإذا ما لقيناها بنقول إنها غير مسجّلة بالتطبيق. */
import {D,S as ST} from '../state.js';
import {adg,buyUSD,byNo,isSold,lastW,noOf,saleUSD,weightsOf} from './animals.js';
import {allocAll} from './alloc.js';
import {breedAlerts} from './breeding.js';
import {pharmData,tKind} from './accounts.js';
import {dashData,dueAll,overdue} from './dashboard.js';
import {addDays,dayDiff,fmtD,num,today,usd} from './format.js';
import {farmGain,purposeOf} from './gain.js';
import {GUIDES} from './guides.js';
import {animalProfit,sectionCurrent} from './market.js';
import {feedOf} from './mixes.js';
import {profitReport} from './profit.js';
import {availableOn,stockAlerts,stockSummary} from './stock.js';
import {FARM_SRC} from './srcconst.js';
import {curRate,rateInfo,rateOn} from './rates.js';
import {docAccount,docNames,rateAt} from './doctors.js';
import {APP_HELP} from './apphelp.js';
import {agentAdd,agentCmd} from './agent.js';
import {birthDateOf,damOf,sireOf} from './pedigree.js';
import {doctorOf,money,multiTreat,nameFrom,payKind,noRemind,remindOf,splitTreat,stockUse,treatName,workerOf} from './acmd.js';

export const norm=s=>String(s||'').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'')
 .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
 .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u064Aa-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const stem=t=>{const r=t.replace(/^(وال|بال|فال|لل|ال)/,'');return r.length>=2?r:t};
const tokHit=(t,k)=>t===k||(k.length>=4&&t.startsWith(k))||(t.length>=4&&/^[لبوفك]/.test(t)&&(t.slice(1)===k||(k.length>=4&&t.slice(1).startsWith(k))));
const kw=s=>s.split('|').map(x=>norm(x).split(' ').map(stem).join(' '));

const NAV_AUTO=kw('افتح|افتحلي|فتح|فتحلي|روح|وديني|ودينا|خدني|اذهب|انتقل');
const NAV_SOFT=kw('وين|فين|اعرض|اعرضلي|شوف|ارني|فرجيني|صفحه|شاشه');
const HOW_MANY=kw('كم|قديش|عدد|كام|شو عدد|قد ايش');
const ANIMALW=kw('عجل|عجول|عجولي|بقر|بقره|ابقار|بقرات|حلوب|حلوبه|بكيره|بكيرات|بكاكير|حيوان|حيوانات|راس|روس|ثور|ثيران|مواشي|عندي');
const REFW=kw('عجل|عجول|بقر|بقره|بكيره|حيوان|ثور|رقم|رقمو|رقمه|رقمها|وسم|بطاقه');
const T_DEBT=kw('دين|ديون|مديون|مديونيه|مستحق|مستحقات|باقي علي|رصيد');
const T_LATE=kw('متاخر|متاخره|متاخرات|تاخير|تاخرت|تنبيه|تنبيهات');
const T_DOSE=kw('جرعه|جرعات|لقاح|لقاحات|دواء|ادويه|علاج|علاجات|تطعيم');
const T_PROFIT=kw('ربح|ربحت|ربحو|ربحه|ربحها|ارباح|خسار|خسرت|خساره|صافي|مربح|ربحان|خسران');
const T_RATE=kw('صرف|دولار|سعر الدولار');
const T_COST=kw('مصاريف|مصروف|صرفت|تكلفه|تكاليف|مصروفات|كلفني|كلفت');
const T_ADG=kw('زياده');
const ADGCTX=kw('يوم|يوميه|وزن|معدل');
const OVERVIEW=kw('وضع|وضعي|حاله|اخبار|احوال');
const GREET=kw('مرحبا|اهلا|هلا|سلام|مساعده|ساعدني|مساعد|شو بتعمل|شو بتقدر|شو بتعرف|مين انت|كيف بتشتغل|ايش بتعمل|تعليمات');
const EXPLAIN=kw('ليش|من وين|منين|كيف حسبت|كيف طلع|كيف انحسب|فصل|فصلي|تفاصيل|اشرح|اشرحلي|مين هنن|مين هدول|مين هم|شو هنن|وريني|مصدر الرقم');
const GUIDEQ=kw('كيف|ليش|لماذا|سبب|اعالج|علاج ال|نصيحه|طريقه|شو بعطي|شو لازم');
const T_STOCK=kw('نواقص|ناقص|نقص|خلصت|خلص|قليله|تنفد|منتهي|انتهاء|قارب');
const T_STOCKOBJ=kw('دواء|ادويه|لقاح|لقاحات|مخزون|صيدليه|علف|اعلاف');
const T_BREED=kw('ولاده قريبه|ولادات قريبه|مواعيد الولاده|مواعيد ولاده|فحص حمل|فحص الحمل|حمل');
const ABOVE=kw('فوق|اكتر|اكثر|اعلي|اكبر|زيد|تجاوز|يتجاوز|يزيد');
const BELOW=kw('تحت|اقل|اصغر|دون|ينقص');
const REC=kw('سجل|سجلي|اضف|ضيف|دخل|دخلي');
const SAYR=kw('صار|صارت|صارو|بقي|وصل');
const GAVE=kw('اخد|اخذ|اخذت|اخذو|اخدت|عطيت|عطيته|عطيتو|اعطيته|عطينا|ضربنا|ضربته|ضربناه|اعطيت|اعطينا|اعطيناه|ضربت');
const SYPQ=kw('ليره|سوري|بالليره|بالسوري|حسب سعر|بسعر|سعر اليوم|اخر سعر|سعر يوم');
const STOP=new Set(kw('شو|ايش|كيف|ليش|هل|في|من|الي|الى|علي|على|عن|مع|لما|اذا|يعني|بدي|عندي|انا|هاد|هاي|هيك|كم|وين|متي|ممكن|بس|لازم|يصير|صار|اعمل|اسوي|شلون|عجلي|هو|هي|ما|مو|عم|لي|مني|منو|كان|كانت|قديش|اديش|ادش'));

/* صفحات وأوامر: الأخص أول (التعادل بيروح للأول) */
const P=(id,label,k,to)=>({id,label,k:kw(k),...to});
const PAGES=[
 P('doctors','الأطباء','اطباء|طبيب|دكتور|دكاتره',{tab:'doctors'}),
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

const PL={'عجل تسمين':'عجول تسمين','بكيرة تسمين':'بكيرات تسمين','بكيرة تخشين':'بكيرات تخشين وتلقيح','بقرة حليب':'أبقار حليب','ثور':'ثيران','أخرى':'أخرى'};
const pageAct=p=>({label:p.id==='home'?'افتح الرئيسية':'افتح «'+p.label+'»',...(p.tab?{tab:p.tab}:{fn:p.fn})});
const m2=n=>n.toFixed(2);
const sg=v=>(v<0?'−':'')+usd(Math.abs(v));
const live=()=>D.animals.filter(a=>!isSold(a)&&!a.arch);
const tagsOf=l=>[...l].sort(byNo).map(a=>a.tag).join('، ');
const ago=d=>{const n=dayDiff(d,today());return n<=0?'اليوم':n===1?'من يوم':'من '+n+' يوم'};

const KNOWN=new Set([...STOP,...[HOW_MANY,ANIMALW,REFW,T_DEBT,T_LATE,T_DOSE,T_PROFIT,T_RATE,T_COST,T_ADG,ADGCTX,OVERVIEW,GREET,EXPLAIN,GUIDEQ,SYPQ,NAV_AUTO,NAV_SOFT,...PAGES.map(p=>p.k)].flat().flatMap(x=>x.split(' ')),
 ...kw('عندي|الي|اللي|الذي|بتاريخ|يوم|اليوم|امبارح|كان|كانت|سعر|مبلغ|قيمه|كل|جميع|مجموع|اجمالي|كامل|رقم|هالشهر|هالسنه|اخر|بالتفصيل|تفصيل|بالضبط|فقط|بس|حسب|عطيني|اعطيني|قلي|خبرني|بدي|ابي|اريد|معلومات|عن|عليي|الو|اله|الها|الهم|ياه|هلق|هلا|حاليا|يلي|ولكم|شراء|مقابل|اخر|الفرق|فرق|بين|قبل|بعد|لحد|حتي')]);
const isKnown=t=>KNOWN.has(t)||[...KNOWN].some(k=>k.length>=4&&t.startsWith(k));
const variants=t=>/^[لبوفك]/.test(t)&&t.length>3?[t,t.slice(1)]:[t];

/* تاريخ مكتوب بالسؤال: 4-12-2026 أو 4/12/2026 أو 2026-12-04 */
function parseDate(q){const s=String(q).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),m=s.match(/(\d{1,4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,4})/);if(!m)return null;
 let y,mo,d;if(m[1].length===4){y=+m[1];mo=+m[2];d=+m[3]}else{d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=2000}
 if(mo<1||mo>12||d<1||d>31||y<2000||y>2100)return null;const p=n=>String(n).padStart(2,'0'),dt=y+'-'+p(mo)+'-'+p(d);
 return isNaN(new Date(dt))?null:dt}

export function help(){return{text:'أنا مساعد المزرعة. بجاوبك من بيانات جوالك وبفتحلك الصفحة يلي بدك ياها، وبشتغل بدون إنترنت. جرّب تسألني:\n• كم رأس عندي؟ (وبعدين: «التفاصيل» أو «مين هنن؟»)\n• شو الجرعات المتأخرة؟\n• كم دين مهند؟ / ديوني بالتفصيل / ديوني بالليرة\n• شو كان سعر الدولار بتاريخ 4-12-2026؟\n• ربح عجول التسمين\n• العجل 101 من مين شريتو؟\n• افتح المبيعات\n• كيف أعالج النفخ؟ (من الدليل)',acts:[]}}

/* ---------- العدد ---------- */
function countAns(A){
 const L=live(),by={};L.forEach(a=>{const k=purposeOf(a);(by[k]=by[k]||[]).push(a)});
 const sold=D.animals.filter(isSold).length;let pick=null,name='',one='';
 if(A(kw('بكيره|بكيرات|بكاكير')))pick=['بكيرة تسمين','بكيرة تخشين'],name='بكيرات',one='بكيرة';
 else if(A(kw('بقر|بقره|ابقار|بقرات|حلوب|حلوبه')))pick=['بقرة حليب'],name='أبقار حليب',one='بقرة حليب';
 else if(A(kw('ثور|ثيران')))pick=['ثور'],name='ثيران',one='ثور';
 else if(A(kw('عجل|عجول|عجولي')))pick=['عجل تسمين'],name='عجول تسمين',one='عجل تسمين';
 const acts=[{label:'افتح قائمة الحيوانات',tab:'animals'}],ks=pick||Object.keys(PL).filter(k=>by[k]);
 const detail=ks.filter(k=>by[k]).map(k=>`${PL[k]} (${by[k].length}):\n${tagsOf(by[k])}`).join('\n\n')||null;
 if(pick){const n=pick.reduce((s,k)=>s+(by[k]||[]).length,0);
  const t=!n?`ما في ${name} مسجلين بالمزرعة حالياً.`:n===1?`عندك ${one} وحدة بالمزرعة.`:pick.length>1?`عندك ${n} ${name} بالمزرعة:\n`+pick.filter(k=>by[k]).map(k=>`• ${PL[k]}: ${by[k].length}`).join('\n'):`عندك ${n} ${name} بالمزرعة.`;
  return{text:t,acts,detail,topic:'count'}}
 if(!L.length)return{text:'ما في حيوانات مسجلة بالمزرعة حالياً.',acts,topic:'count'};
 return{text:`عندك ${L.length} رأس بالمزرعة:\n`+ks.map(k=>`• ${PL[k]}: ${by[k].length}`).join('\n')+(sold?`\n(والمباع/النافق لهلأ: ${sold} وما انحسبوا هون)`:''),acts,detail,topic:'count'}}

/* ---------- الديون ---------- */
function parties(){
 const sup={},ph=pharmData();
 D.feed.forEach(f=>{const s=(f.supplier||'—').trim()||'—',o=sup[s]=sup[s]||{kind:'علف',name:s,usd:0,syp:0,rows:[]},t=num(f.totalUSD),r=rateOn(f.date);
  if(f.kind==='شراء دين'){o.usd+=t;o.syp+=t*r;o.rows.push(f)}else if(f.kind==='دفعة'||f.kind==='سلفة'){o.usd-=t;o.syp-=t*r;o.rows.push(f)}else o.rows.push(f)});
 const L=Object.values(sup);
 Object.values(ph).forEach(p=>{let sy=0;p.rows.forEach(t=>{const k=tKind(t),c=num(t.costUSD),r=rateOn(t.date);if(k==='شراء دين')sy+=c*r;else if(k!=='شراء نقدي')sy-=c*r});L.push({kind:'علاج',name:p.name,usd:p.owed,syp:sy,rows:p.rows})});
 for(const n of docNames()){const a=docAccount(n);L.push({kind:'طبيب',name:n,usd:a.owed/rateAt(today()),syp:a.owed,rows:a.rows})}
 return L}
const rowLine=(r,kind)=>kind==='علف'?`${fmtD(r.date)} — ${r.kind}${r.item?' '+r.item:''}${num(r.kg)?' '+r.kg+' كغ':''}: ${usd(r.totalUSD)}`:`${fmtD(r.date)} — ${tKind(r)}${r.name?' '+r.name:''}${r.tag&&r.tag!=='الكل'?' ('+r.tag+')':''}: ${usd(r.costUSD)}`;
function debtsAns(q,names,A){
 const all=parties(),want=A(SYPQ),rt=curRate();
 let L=all;
 if(names.length){L=all.filter(p=>{const n=norm(p.name);return names.some(t=>variants(t).some(v=>n.includes(v)))});
  if(!L.length)return{text:`ما لقيت مورد أو صيدلية باسم «${names.join(' ')}» بالتطبيق. (الموردين والصيدليات المسجّلين: ${all.filter(p=>p.name!=='—'&&p.name!=='(بدون اسم)').map(p=>p.name).slice(0,12).join('، ')||'لا يوجد'})`,acts:[],topic:'debt'}}
 const pos=L.filter(p=>p.usd>0.005).sort((a,b)=>b.usd-a.usd),tot=pos.reduce((s,p)=>s+p.usd,0);
 const sypLine=s=>`${Math.round(s).toLocaleString('en-US')} ل.س`;
 const lines=[];
 if(names.length){L.forEach(p=>{lines.push(`${p.kind==='علف'?'مورد علف':p.kind==='طبيب'?'طبيب':'صيدلية'} «${p.name}»: ${p.usd>0.005?'عليك '+usd(p.usd):p.usd<-0.005?'إلك عنده '+usd(-p.usd):'مصفّى (صفر)'}`)})}
 else{lines.push(tot>0.005?`إجمالي ديونك: ${usd(tot)}`:'ما في ديون مسجلة عليك حالياً (علف أو صيدليات).');
  const f=pos.filter(p=>p.kind==='علف'),c=pos.filter(p=>p.kind==='علاج'),dr=pos.filter(p=>p.kind==='طبيب');
  if(dr.length)lines.push(`للأطباء: ${usd(dr.reduce((s,p)=>s+p.usd,0))}`,...dr.map(p=>`  • ${p.name}: ${sypLine(p.syp)}`));
  if(f.length)lines.push(`للموردين (علف): ${usd(f.reduce((s,p)=>s+p.usd,0))}`,...f.map(p=>`  • ${p.name}: ${usd(p.usd)}`));
  if(c.length)lines.push(`للصيدليات: ${usd(c.reduce((s,p)=>s+p.usd,0))}`,...c.map(p=>`  • ${p.name}: ${usd(p.usd)}`))}
 if(want&&pos.length){const sd=pos.reduce((s,p)=>s+p.syp,0);
  lines.push('','بالليرة السورية (الديون مسجلة بالدولار أصلاً):',`• بسعر اليوم (${rt.toLocaleString('en-US')}): ${sypLine(tot*rt)}`,`• بسعر يوم كل عملية (شراء ودفعة بسعر يومها): ${sypLine(sd)}`,`• الفرق: ${sypLine(Math.abs(tot*rt-sd))} (${tot*rt>=sd?'بسعر اليوم أعلى':'بسعر يوم العملية أعلى'})`)}
 else if(pos.length&&!names.length)lines.push('','(ديونك مسجلة بالدولار. اسألني «ديوني بالليرة» لعرضها بالسوري.)');
 const detail=L.filter(p=>p.rows.length).map(p=>`${p.kind==='علف'?'مورد علف':p.kind==='طبيب'?'طبيب':'صيدلية'} «${p.name}» (${p.usd>0.005?'عليك '+usd(p.usd):'مصفّى'}):\n`+[...p.rows].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,15).map(r=>'  '+rowLine(r,p.kind)).join('\n')).join('\n\n')||null;
 return{text:lines.join('\n'),acts:[{label:'افتح العلف',tab:'feed'},{label:'افتح العلاجات',tab:'treatments'}],detail,topic:'debt'}}

/* ---------- الجرعات ---------- */
function lateAns(){const od=overdue(),soon=dueAll().filter(t=>t.late<=0&&t.late>=-14),acts=[{label:'افتح التنبيهات',fn:'alerts'}];
 if(!od.length)return{text:'ما في جرعات متأخرة، كل شي بمواعيده.'+(soon.length?`\nوفي ${soon.length} جرعة قريباً خلال 14 يوم.`:''),acts,topic:'late'};
 const s=[...od].sort((a,b)=>b.late-a.late),na=new Set(od.map(t=>t.tag)).size,ln=t=>`• ${t.name} — ${t.tag}: متأخر ${t.late} يوم (الموعد ${fmtD(t.nextDue)})`;
 return{text:`${od.length===1?'في جرعة وحدة متأخرة':'في '+od.length+' جرعة متأخرة'} (${na===1?'حيوان وحد':na+' حيوان'}):\n${s.slice(0,3).map(ln).join('\n')}${od.length>3?'\n…':''}${soon.length?`\nوفي ${soon.length} قريباً خلال 14 يوم.`:''}`,acts,detail:s.map(ln).join('\n'),topic:'late'}}

/* ---------- سعر الصرف ---------- */
function rateAns(date){
 const acts=[{label:'افتح سعر الصرف',fn:'rates'}];
 if(date){const ri=rateInfo(date);
  if(!ri)return{text:`ما في سعر صرف مسجّل قبل ${fmtD(date)}. ${D.rates.length?'أقدم سعر مسجّل بتاريخ '+fmtD([...D.rates].sort((a,b)=>a.date.localeCompare(b.date))[0].date)+'.':'ما في أسعار مسجّلة أصلاً.'}`,acts,topic:'rate'};
  return{text:ri.gap===0?`سعر الدولار بتاريخ ${fmtD(date)}: ${ri.rate.toLocaleString('en-US')} ل.س.`:`ما في سعر مسجّل بنفس يوم ${fmtD(date)}. آخر سعر قبله كان بتاريخ ${fmtD(ri.date)} (قبلو بـ ${ri.gap} يوم): ${ri.rate.toLocaleString('en-US')} ل.س للدولار.`,acts,topic:'rate'}}
 const r=curRate(),ri=rateInfo(today());
 return{text:r>0?`سعر الصرف المعتمد اليوم: ${r.toLocaleString('en-US')} ل.س للدولار${ri?` (آخر سعر مسجّل بتاريخ ${fmtD(ri.date)})`:' (السعر الافتراضي من الإعدادات)'}.`:'ما في سعر صرف مسجّل لهلأ. سجّله من صفحة سعر الصرف.',acts,topic:'rate'}}

/* ---------- الربح ---------- */
function secKeys(A){
 const calf=A(kw('عجل|عجول|عجولي')),heif=A(kw('بكيره|بكيرات|بكاكير')),fat=A(kw('تسمين')),grow=A(kw('تخشين|تلقيح|تلقيحات')),cow=A(kw('بقر|بقره|ابقار|بقرات|حلوب|حلوبه|حليب')),bull=A(kw('ثور|ثيران')),k=[];
 if(calf)k.push('عجل تسمين');
 if(heif){if(grow&&!fat)k.push('بكيرة تخشين');else if(fat&&!grow)k.push('بكيرة تسمين');else k.push('بكيرة تسمين','بكيرة تخشين')}
 else if(grow)k.push('بكيرة تخشين');
 if(!calf&&!heif&&fat)k.push('عجل تسمين','بكيرة تسمين');
 if(cow)k.push('بقرة حليب');if(bull)k.push('ثور');
 return[...new Set(k)]}
function profitAns(A){
 const R=profitReport(),AL=allocAll(),keys=secKeys(A),acts=[{label:'افتح تقرير الربح',fn:'profit'},{label:'أسعار السوق (الربح الحالي)',fn:'market'}];
 const one=key=>{
  const s=key==='ثور'||key==='أخرى'?R.other:R.sections.find(x=>x.key===key),label=s.label,c=key==='ثور'||key==='أخرى'?null:sectionCurrent(key,AL),sold=s.soldN+s.deadN,L=[];
  L.push(`${label}: ${s.liveN} رأس موجود، ${s.soldN} مباع${s.deadN?'، '+s.deadN+' نافق':''}.`);
  if(sold)L.push(`• المحقق من المبيعات: إيراد ${usd(s.income)} − تكاليف ${usd(s.cost)} = ${sg(s.net)} (محسوب على ${sold} رأس انباعوا أو نفقوا)`);
  else L.push(`• المحقق: ما انباع شي من هالقسم لسا، فالمحقق (${sg(s.net)}) بيعكس مصاريف بدون إيراد ومو خسارة فعلية.`);
  if(s.liveN)L.push(`• صرفت على الموجود لهلأ: ${usd(s.liveOp+s.labor+s.exp)} (علف وعلاجات ${usd(s.liveOp)}${s.labor?' + رواتب '+usd(s.labor):''}${s.exp?' + مصاريف عامة '+usd(s.exp):''}) — وشراؤهم ${usd(s.liveBuy)} ما انحسب لأنهم لسا ما انباعوا.`);
  if(c&&c.n){if(c.priced)L.push(`• الربح الحالي لو بعتهم اليوم: ${sg(c.profit)} (قيمة ${usd(c.value)} − تكلفة كاملة ${usd(c.cost)}${c.income?' + إيراد '+usd(c.income):''}) محسوب على ${c.priced} رأس من ${c.n}${c.missing?' — '+c.missing+' بدون سعر أو وزن':''}.`);
   else L.push('• الربح الحالي: حدد سعر السوق من زر «أسعار السوق» لأحسبه.');
   if(c.noFeed)L.push(`• تنبيه: ${c.noFeed} رأس بدون علف موزّع مسجّل، فالربح الحالي أعلى من الحقيقي.`)}
  const det=c&&c.n?live().filter(a=>purposeOf(a)===key).sort(byNo).map(a=>{const x=animalProfit(a,AL);return `${a.tag}: ${x.profit==null?'بدون سعر/وزن':sg(x.profit)} (قيمة ${x.value?usd(x.value.usd):'—'} − تكلفة ${usd(x.cost)}${x.noFeed?' · بدون علف مسجّل':''})`}).join('\n'):'';
  return{t:L.join('\n'),d:det?`ربح كل رأس (لو انباع اليوم) — ${label}:\n${det}`:''}};
 if(keys.length){const r=keys.map(one);return{text:r.map(x=>x.t).join('\n\n'),acts,detail:r.map(x=>x.d).filter(Boolean).join('\n\n')||null,topic:'profit'}}
 const S=[...R.sections,...(R.hasOther?[R.other]:[])].filter(s=>s.liveN+s.soldN+s.deadN>0),sold=S.reduce((n,s)=>n+s.soldN+s.deadN,0);
 return{text:`صافي المزرعة (المحقق من المبيعات): ${sg(R.net)} — بعد خصم التكاليف والرواتب والمصاريف العامة.${sold?'':'\nما انباع شي لسا، فالرقم مصاريف بدون إيراد ومو خسارة فعلية. الربح الحالي لو بعت اليوم بيطلع بتقرير الربح أو إذا سألتني عن قسم معيّن.'}${S.length?'\n'+S.map(s=>`• ${s.label}: ${sg(s.net)}`).join('\n'):''}`,acts,topic:'profit'}}

function costAns(){const X=dashData();
 return{text:`إجمالي التكاليف المسجّلة: ${usd(X.total)}\n• شراء حيوانات: ${usd(X.buy)}\n• علف: ${usd(X.feedT)}\n• علاجات: ${usd(X.tr)}\n• تكاثر: ${usd(X.br)}\n• رواتب: ${usd(X.lab)}\n• مصاريف عامة: ${usd(X.total-X.buy-X.feedT-X.tr-X.br-X.lab)}`,acts:[{label:'افتح الملخصات',tab:'reports'},{label:'افتح المصاريف العامة',tab:'expenses'}],topic:'cost'}}

function adgAns(){const G=farmGain(),row=(t,g)=>g.n?(g.counted?`• ${t}: ${g.adg===null?'—':m2(g.adg)+' كغ/يوم'} (محسوبة من ${g.counted} من ${g.n} رأس إلهم وزنتين أو أكتر)`:`• ${t}: لسا ما في وزنتين لأي رأس`):'';
 const r=[row('عجول التسمين',G.calves),row('بكيرات التسمين',G.heifers)].filter(Boolean);
 return{text:r.length?'الزيادة اليومية بالتسمين:\n'+r.join('\n'):'ما في عجول أو بكيرات تسمين مسجلة لحساب الزيادة.',acts:[{label:'افتح التسمين',tab:'fat'}],topic:'adg'}}

function overviewAns(A){const c=countAns(A),d=debtsAns('',[],()=>false),l=lateAns(),p=profitAns(()=>false);
 return{text:[c.text.split('\n')[0],d.text.split('\n')[0],l.text.split('\n')[0],p.text.split('\n')[0]].join('\n'),acts:[{label:'افتح الرئيسية',tab:'home'}],topic:'overview'}}

/* ---------- حيوان ---------- */
const BUYW=kw('شراء|شريت|شريته|اشتريت|اشتريته|شريناه|باعني|باعو|بائع|مين باع|منين|من مين|من وين|من اين|مصدر|مشتراه');
const SALEW=kw('بعت|بعته|بعناه|مشتري|مباع|بعتو');
const WEIGHTW=kw('وزن|وزنه|وزنو|كغ|كيلو|اوزان');
const TREATW=kw('علاج|علاجات|لقاح|لقاحات|دواء|ادويه|جرعات|تطعيم|عطيته|اخد');
const FEEDW=kw('علف|علفو|علفه|اكل|اكلو|تغذيه|وجبات|اكله');
const PROFW=kw('ربح|ربحو|ربحه|ربحها|خساره|خسران|مربح|تكلفه|تكلفتو|تكلفته|كلفه|كلفو|كلفته|كلف|كلفني|ربحان');
const NOTEW=kw('ملاحظات|ملاحظه');
function findAnimals(n,T,N){
 n=n.replace(/\b([a-z])[\s_-]+(\d+)/g,'$1$2');T=n.split(' ').map(stem);
 const m=n.match(/[a-z]?\d+/g)||[];if(!m.length)return[];const hit=[];
 [...new Set(m)].forEach(tok=>{
  if(/^[a-z]\d+$/.test(tok)){D.animals.forEach(a=>{if(String(a.tag).toLowerCase()===tok&&!hit.includes(a))hit.push(a)});return}
  const i=T.indexOf(tok),ref=[T[i-2],T[i-1],T[i+1]].some(w=>w&&REFW.some(k=>tokHit(w,k)));
  if(!(ref||T.length<=2))return;
  D.animals.forEach(a=>{if((String(a.tag).toLowerCase()===tok||noOf(a)===+tok||String(a.tag).replace(/\D/g,'')===tok)&&!hit.includes(a))hit.push(a)})});
 return hit.sort((a,b)=>isSold(a)-isSold(b))}
function animalAns(hit,A,auto){
 if(hit.length>1)return{text:`لقيت ${hit.length} حيوانات بهالرقم، اختار واحد:`,acts:hit.slice(0,6).map(a=>({label:a.tag+' — '+(PL[purposeOf(a)]||''),animal:a.tag})),topic:'animal'};
 const a=hit[0],blocks=[],det=[],AL=allocAll(),lw=lastW(a),w=weightsOf(a);
 const head=`${a.tag} — ${a.type||'حيوان'}${a.breed?' '+a.breed:''} (${PL[purposeOf(a)]||purposeOf(a)})`;
 const status=isSold(a)?(a.dead?'الحالة: نافق':'الحالة: مباع '+fmtD(a.saleDate)):'الحالة: موجود بالمزرعة';
 const buy=()=>{const L=[];L.push(a.buyDate?`تاريخ الشراء: ${fmtD(a.buyDate)} (${ago(a.buyDate)})`:'تاريخ الشراء: غير مسجّل');
  L.push(a.seller?`اشتريته من: ${a.seller}`:'البائع: غير مسجّل');
  if(a.buyWeight)L.push(`وزن الشراء: ${a.buyWeight} كغ`);
  if(num(a.buyPriceSYP))L.push(`سعر الشراء: ${num(a.buyPriceSYP).toLocaleString('en-US')} ل.س${num(a.buyRate)?` (سعر الصرف يومها ${num(a.buyRate).toLocaleString('en-US')} = ${usd(buyUSD(a))})`:''}`);else L.push('سعر الشراء: غير مسجّل');
  return L.join('\n')};
 const sale=()=>isSold(a)&&!a.dead?[`تاريخ البيع: ${fmtD(a.saleDate)}`,a.buyer?`المشتري: ${a.buyer}`:'المشتري: غير مسجّل',a.saleWeight?`وزن البيع: ${a.saleWeight} كغ`:'',num(a.salePriceSYP)?`سعر البيع: ${num(a.salePriceSYP).toLocaleString('en-US')} ل.س (${usd(saleUSD(a))})`:''].filter(Boolean).join('\n'):'ما انباع (موجود بالمزرعة).';
 const wt=()=>w.length?`آخر وزن: ${lw.w} كغ بتاريخ ${fmtD(lw.date)}${w.length>1?`\nعدد الوزنات: ${w.length} · الزيادة اليومية: ${adg(a)===null?'—':m2(adg(a))+' كغ/يوم'}`:''}`:'ما في وزن مسجّل';
 const tr=D.treatments.filter(t=>t.tag===a.tag||t.tag==='الكل').sort((x,y)=>String(y.date).localeCompare(String(x.date)));
 const trl=()=>{const own=tr.filter(t=>t.tag===a.tag);return own.length?own.slice(0,6).map(t=>`• ${fmtD(t.date)} — ${t.name||'علاج'}${t.nextDue?' (الجرعة الجاية '+fmtD(t.nextDue)+')':''}`).join('\n')+(own.length>6?`\n… و${own.length-6} غيرها`:''):'ما في علاجات مسجّلة لهالحيوان.'};
 const fd=()=>{const f=feedOf(a);return f.usd>0?`علف موزّع عليه (من توزيع العلف): ${Math.round(f.kg)} كغ بقيمة ${usd(f.usd)}`:'ما في علف موزّع مسجّل عليه (سجّل توزيع العلف حتى تنحسب تكلفته).'};
 const pf=()=>{const x=animalProfit(a,AL);return [`التكلفة: شراء ${usd(x.buy)} + علاج ${usd(x.treat)} + علف ${usd(x.feed)}${x.labor?' + رواتب '+usd(x.labor):''}${x.exp?' + مصاريف عامة '+usd(x.exp):''} = ${usd(x.cost)}`,
  isSold(a)?`الربح المحقق قبل العلف: ${sg(saleUSD(a)-buyUSD(a)-x.treat)}`:x.profit==null?'الربح الحالي: حدد سعر السوق (أو وزن) لأحسبه.':`الربح الحالي لو انباع اليوم: ${sg(x.profit)} (قيمة ${usd(x.value.usd)})`,x.noFeed?'تنبيه: بدون علف مسجّل، فالربح أعلى من الحقيقي.':''].filter(Boolean).join('\n')};
 const B=A(BUYW),S=A(SALEW),W=A(WEIGHTW)||A(T_ADG),T2=A(TREATW),F=A(FEEDW),P=A(PROFW)||A(T_PROFIT),N=A(NOTEW);
 if(B)blocks.push(buy());if(S)blocks.push(sale());if(W)blocks.push(wt());if(T2)blocks.push(trl());if(F)blocks.push(fd());if(P)blocks.push(pf());
 if(N)blocks.push(a.notes?'ملاحظات: '+a.notes:'ما في ملاحظات مسجّلة.');
 const late=dueAll().filter(t=>t.tag===a.tag&&t.late>0).map(t=>t.name);
 det.push(buy(),sale(),wt(),'العلاجات:\n'+trl(),fd(),pf());
 const act={label:'افتح بطاقة '+a.tag,animal:a.tag},num0=noOf(a)!=null?noOf(a):a.tag;
 const fills=[{label:'+ وزن',fill:`سجل وزن  للعجل ${num0}`},{label:'+ علاج',fill:`عجل ${num0} أخذ `}];
 const text=[head,status,...(blocks.length?blocks:[buy(),wt()]),late.length?'جرعات متأخرة: '+[...new Set(late)].join('، '):''].filter(Boolean).join('\n');
 const x=animalProfit(a,AL),f0=feedOf(a),cost=x.buy+x.treat+f0.usd;
 const card=blocks.length?null:{title:head,rows:[['الحالة',status.replace('الحالة: ','')],['آخر وزن',lw?`${lw.w} كغ (${fmtD(lw.date)})`:'غير مسجّل'],['الزيادة اليومية',w.length>1&&adg(a)!==null?m2(adg(a))+' كغ/يوم':'—'],['التحصين',late.length?'متأخر: '+[...new Set(late)].join('، '):'ما في جرعات متأخرة'],['اشتريته من',a.seller||'غير مسجّل'],['التكلفة (شراء + علاج + علف)',usd(cost)]]};
 return{text,card,acts:[act,...fills],detail:det.join('\n\n'),topic:'animal',auto:(auto||ST.asAutoOpen)?act:null}}

/* ---------- بحث عام بالسجلات (موردين، صيدليات، عمال، دكاترة، مشترين...) ---------- */
const SRCH={feed:{t:'العلف والموردين',tab:'feed',f:['supplier','item','notes'],line:r=>rowLine(r,'علف')},
 treatments:{t:'العلاجات',tab:'treatments',f:['pharmacy','doctor','name','pharmLoc','notes'],line:r=>rowLine(r,'علاج')+(r.pharmacy?' · '+r.pharmacy:'')},
 stock:{t:'مخزون الأدوية',tab:'stock',f:['item','supplier','notes'],line:r=>`${fmtD(r.date)} — ${r.kind} ${r.item||''} ${r.qty||''}${r.unit?' '+r.unit:''}${num(r.costUSD)?' · '+usd(r.costUSD):''}`},
 animals:{t:'الحيوانات (بائع/مشتري)',tab:'animals',f:['seller','buyer','breed','notes'],line:r=>`${r.tag} — ${r.type||''}${r.seller?' · من '+r.seller:''}${r.buyDate?' ('+fmtD(r.buyDate)+')':''}${r.buyer?' · بعته لـ '+r.buyer:''}`},
 inseminations:{t:'التلقيح',tab:'inseminations',f:['sireTag','semen','inseminator','notes'],line:r=>`${fmtD(r.date)} — ${r.tag}${r.sireTag||r.semen?' · '+(r.sireTag||r.semen):''}${r.inseminator?' · '+r.inseminator:''}${r.result?' · '+r.result:''}`},
 milk:{t:'الحليب',tab:'milk',f:['buyer','notes'],line:r=>`${fmtD(r.date)} — ${r.tag||''} ${r.kg||''} كغ${r.buyer?' · '+r.buyer:''}`},
 workers:{t:'العمال',tab:'workers',f:['name','notes'],line:r=>`${r.name}: ${r.payPeriod||''} ${num(r.salary)?num(r.salary).toLocaleString('en-US')+' ل.س':'بدون راتب مسجّل'}${r.startDate?' · بدأ '+fmtD(r.startDate):''}${Array.isArray(r.spec)&&r.spec.length?' · '+r.spec.join('، '):''}`},
 wlog:{t:'سجل العمال',tab:'wlog',f:['worker','notes'],line:r=>`${fmtD(r.date)} — ${r.worker} · ${r.kind||''}${num(r.amount)?' · '+num(r.amount).toLocaleString('en-US')+' ل.س':''}`},
 expenses:{t:'مصاريف عامة',tab:'expenses',f:['kind','notes'],line:r=>`${fmtD(r.date)} — ${r.kind}: ${r.amount} ${r.cur||''}`}};
function searchAns(names){
 const out=[];
 Object.entries(SRCH).forEach(([k,c])=>{const rows=(D[k]||[]).filter(r=>names.some(t=>{const vs=variants(t);return c.f.some(f=>{const v=norm(r[f]);return v&&vs.some(x=>v.includes(x))})}));
  if(rows.length)out.push({k,c,rows:rows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))})});
 if(!out.length)return null;
 const text=out.map(o=>`${o.c.t} (${o.rows.length}):\n`+o.rows.slice(0,5).map(r=>'• '+o.c.line(r)).join('\n')+(o.rows.length>5?`\n… و${o.rows.length-5} غيرها`:'')).join('\n\n');
 const detail=out.map(o=>`${o.c.t} (${o.rows.length}):\n`+o.rows.slice(0,40).map(r=>'• '+o.c.line(r)).join('\n')).join('\n\n');
 const acts=out.map(o=>({label:'افتح '+o.c.t.split(' (')[0],tab:o.c.tab})),wk=out.find(o=>o.k==='workers');let card=null;
 if(wk&&wk.rows.length===1){const w=wk.rows[0],lg=D.wlog.filter(r=>r.worker===w.name),sum=k=>lg.filter(r=>r.kind===k).reduce((s,r)=>s+num(r.amount),0),adv=sum('سلفة')-sum('خصم سلفة'),L=lg[lg.length-1];
  card={title:'العامل «'+w.name+'»',rows:[['الراتب',num(w.salary)?`${num(w.salary).toLocaleString('en-US')} ل.س (${w.payPeriod||'—'})`:'غير مسجّل'],['الاختصاص',Array.isArray(w.spec)&&w.spec.length?w.spec.join('، '):'غير مسجّل'],['السلف غير المسدّدة',adv.toLocaleString('en-US')+' ل.س'],['آخر سجل',L?`${fmtD(L.date)} — ${L.kind}`:'لا يوجد']]};
  acts.unshift({label:'+ سلفة',fill:`سجل سلفة  للعامل ${w.name}`})}
 return{text:`لقيت «${names.join(' ')}» بالتطبيق:\n\n`+text,card:out.every(o=>o.k==='workers'||o.k==='wlog')?card:null,acts,detail:out.some(o=>o.rows.length>5)?detail:null,topic:'search'}}

/* ---------- الدليل ---------- */
const GN=GUIDES.map(g=>({g,t:norm(g.title),rows:g.body.map(r=>({r,h:norm(r[0]),b:norm(r[1])}))}));
function guideAns(T){
 const q=[...new Set(T.filter(t=>t.length>=3&&!STOP.has(t)&&!/^\d+$/.test(t)))];if(!q.length)return null;
 let best=null;
 GN.forEach(e=>{let s=0;q.forEach(t=>{s+=e.t.includes(t)?3:e.rows.some(x=>x.h.includes(t))?2:e.rows.some(x=>x.b.includes(t))?1:0});if(s>=2&&(!best||s>best.s))best={e,s}});
 if(!best)return null;
 let row=best.e.rows[0],rs=-1;best.e.rows.forEach(x=>{const s=q.reduce((a,t)=>a+(x.h.includes(t)?2:0)+(x.b.includes(t)?1:0),0);if(s>rs){rs=s;row=x}});
 let tx=row.r[1];if(tx.length>340)tx=tx.slice(0,340).replace(/\s+\S*$/,'')+'…';
 return{text:`من الدليل — ${best.e.g.title}\n${row.r[0]}: ${tx}\n(معلومات إرشادية عامة وأرقامها تقريبية).`,acts:[{label:'افتح الدليل',guide:best.e.g.id}],topic:'guide'}}

/* ---------- مخزون، ولادات، فلترة بالوزن ---------- */
function stockAns(){const L=stockAlerts(),acts=[{label:'افتح مخزون الأدوية',tab:'stock'}];
 const feedNote='العلف: ما في حد أدنى أو رصيد مخزون للعلف مسجّل بالتطبيق (بيتسجل بس الرصيد المتبقي وقت الشراء)، فما بقدر أحكم بنقصه.';
 if(!L.length)return{text:'مخزون الأدوية واللقاحات: ما في نواقص أو منتهي قريب.\n'+feedNote,acts,topic:'stock'};
 const ln=s=>`• ${s.item}: ${s.qty<=0?'خلص':'باقي '+s.qty}${s.min?' (الحد الأدنى '+s.min+')':''}${s.neg?' — رصيد سالب (راجع الحركات)':''}${s.expiredQty>0?' — منتهي '+s.expiredQty:''}${s.soonQty>0?' — بينتهي قريباً '+s.soonQty:''}`;
 return{text:`نواقص ومنتهيات الأدوية واللقاحات (${L.length}):\n`+L.slice(0,8).map(ln).join('\n')+(L.length>8?'\n…':'')+'\n'+feedNote,acts,detail:L.map(ln).join('\n'),topic:'stock'}}
function breedAns(){const L=breedAlerts(30),acts=[{label:'افتح التلقيح',tab:'inseminations'},{label:'افتح الولادات',tab:'calvings'}];
 if(!L.length)return{text:'ما في مواعيد ولادة أو فحص حمل خلال 30 يوم.',acts,topic:'breed'};
 const ln=x=>`• ${x.tag} — ${x.label}: ${x.late>0?'متأخر '+x.late+' يوم':x.late===0?'اليوم':'بعد '+(-x.late)+' يوم'} (${fmtD(x.due)})`;
 return{text:`مواعيد التكاثر القريبة (${L.length}):\n`+L.slice(0,6).map(ln).join('\n')+(L.length>6?'\n…':''),acts,detail:L.map(ln).join('\n'),topic:'breed'}}
function weightFilter(n,T,A,q){
 const m=String(q).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+(?:\.\d+)?/g);if(!m)return null;
 const above=A(ABOVE),below=A(BELOW);if(!above&&!below)return null;
 const lim=+m[m.length-1],keys=secKeys(A),L=live().filter(a=>(!keys.length||keys.includes(purposeOf(a)))&&lastW(a)).filter(a=>above?lastW(a).w>lim:lastW(a).w<lim).sort((a,b)=>above?lastW(b).w-lastW(a).w:lastW(a).w-lastW(b).w);
 const ln=a=>`• ${a.tag}: ${lastW(a).w} كغ (${fmtD(lastW(a).date)})`,what=keys.length?keys.map(k=>PL[k]).join(' و'):'الحيوانات';
 const noW=live().filter(a=>(!keys.length||keys.includes(purposeOf(a)))&&!lastW(a)).length;
 return{text:(L.length?`${what} يلي آخر وزن إلها ${above?'فوق':'تحت'} ${lim} كغ (${L.length}):\n`+L.slice(0,10).map(ln).join('\n')+(L.length>10?`\n… و${L.length-10} غيرها`:''):`ما في ${what} آخر وزن إلها ${above?'فوق':'تحت'} ${lim} كغ.`)+(noW?`\n(${noW} رأس بدون وزن مسجّل ما انحسبوا)`:'')+'\n(الفلترة حسب آخر وزن مسجّل فقط، والجاهزية للبيع قرارك حسب السوق.)',acts:[{label:'افتح التسمين',tab:'fat'},{label:'افتح الأوزان',tab:'weights'}],detail:L.length>10?L.map(ln).join('\n'):null,topic:'filter'}}

/* ---------- أوامر إدخال سريع: بنعرض بطاقة تأكيد، ما بنحفظ قبل موافقة المربي ---------- */
function amountOf(T){for(let i=0;i<T.length;i++){if(/^\d+(\.\d+)?$/.test(T[i])){let v=+T[i];const nx=T[i+1];if(nx==='الف'||nx==='الاف')v*=1000;else if(nx==='مليون')v*=1e6;return v}}return null}
function payCmd(q,T,A){
 const date=today(),mo=money(q),usdOf=()=>{if(mo.cur==='USD')return{c:mo.amount,t:usd(mo.amount)};const r=rateOn(date);if(!(r>0))return null;const c=Math.round(mo.amount/r*100)/100;return{c,t:`${mo.amount.toLocaleString('en-US')} ل.س (= ${usd(c)} بسعر ${r.toLocaleString('en-US')})`,note:`المبلغ الأصلي ${mo.amount.toLocaleString('en-US')} ل.س بسعر صرف ${r.toLocaleString('en-US')}`}};
 const PH=pharmData(),phn=Object.keys(PH),sun=[...new Set(D.feed.map(f=>(f.supplier||'').trim()).filter(Boolean))];
 const ph=nameFrom(q,phn,norm,'ph'),su=nameFrom(q,sun,norm,'su'),wantPh=A(kw('صيدليه|صيدلي')),wantSu=A(kw('مورد|تاجر|علف|خلطه'));
 let who=null;
 if(wantPh&&ph.v)who='ph';else if(wantSu&&su.known)who='su';else if(ph.known&&!su.known)who='ph';else if(su.known&&!ph.known)who='su';else if(wantPh&&!wantSu)who='ph';else if(wantSu&&!wantPh)who='su';
 const list=who==='su'?sun:phn.filter(x=>x!=='(بدون اسم)');
 if(!who||!(who==='ph'?ph:su).v)return{text:'لمين الدفعة؟ اذكر اسم الصيدلية أو المورد. مثال: «سجلي دفعة 500 ألف للصيدلية احمد رجب».'+(phn.length||sun.length?`\n(الصيدليات المسجّلة: ${phn.filter(x=>x!=='(بدون اسم)').join('، ')||'—'}\nالموردين: ${sun.join('، ')||'—'})`:''),acts:[],topic:'cmd'};
 const nm=(who==='ph'?ph:su);
 if(!nm.known)return{text:`ما لقيت ${who==='ph'?'صيدلية':'مورد'} باسم «${nm.v}» مسجّل بالتطبيق، فما سجّلت شي. (المسجّلين: ${list.join('، ')||'لا يوجد'})`,acts:[],topic:'cmd'};
 if(!mo)return{text:'كم المبلغ؟ مثال: «سجلي دفعة 500 ألف للصيدلية '+nm.v+'» (بالليرة إلا إذا قلت دولار).',acts:[],topic:'cmd'};
 const u=usdOf();if(!u)return{text:'المبلغ بالليرة وما في سعر صرف مسجّل لنحوّلو. سجّل سعر الصرف أول.',acts:[{label:'افتح سعر الصرف',fn:'rates'}],topic:'cmd'};
 let rec,bal,store,done;
 if(who==='ph'){const o=PH[nm.v];bal=o?o.owed:0;store='treatments';rec={date,kind:'دفعة على الحساب',tag:'',name:'',pharmacy:nm.v,costUSD:u.c,...(o&&o.loc?{pharmLoc:o.loc}:{}),...(o&&o.phone?{pharmPhone:o.phone}:{}),...(u.note?{notes:u.note}:{})}}
 else{bal=0;D.feed.filter(f=>(f.supplier||'').trim()===nm.v).forEach(f=>{const x=num(f.totalUSD);if(f.kind==='شراء دين')bal+=x;else if(f.kind==='دفعة'||f.kind==='سلفة')bal-=x});store='feed';rec={date,kind:'دفعة',supplier:nm.v,totalUSD:u.c,...(u.note?{notes:u.note}:{})}}
 done=`انسجلت دفعة ${u.t} ${who==='ph'?'للصيدلية':'للمورد'} «${nm.v}».`;
 const rows=[['نوع الحركة','دفعة على الحساب'],[who==='ph'?'الصيدلية':'المورد',nm.v],['المبلغ',u.t],['رصيدك قبل الدفعة',bal>0.005?'عليك '+usd(bal):bal<-0.005?'إلك عنده '+usd(-bal):'مصفّى'],['رصيدك بعد الدفعة',(bal-u.c)>0.005?'عليك '+usd(bal-u.c):(bal-u.c)<-0.005?'إلك عنده '+usd(u.c-bal):'مصفّى'],['التاريخ',fmtD(date)]];
 return{text:`تأكيد دفعة ${u.t} لـ «${nm.v}»`,card:{title:'تأكيد تسجيل دفعة',rows},acts:[{label:'تأكيد وحفظ',cmd:{store,rec,done}},{label:'إلغاء',cancel:true}],topic:'cmd'}}
function parseCommand(q,n,T,A){
 const cmd=A(REC)||A(SAYR),isW=A(kw('وزن')),isAdv=A(kw('سلفه')),isGave=A(GAVE);
 if(isAdv&&A(REC)){
  const wk=D.workers.find(w=>{const nm=norm(w.name);return T.some(t=>t.length>=3&&variants(t).some(v=>nm.includes(v)&&!isKnown(t)))});
  const amt=amountOf(T);
  if(!wk)return{text:'ما لقيت عامل بهالاسم بالتطبيق، فما سجّلت شي. (العمال المسجّلين: '+(D.workers.map(w=>w.name).join('، ')||'لا يوجد')+')',acts:[],topic:'cmd'};
  if(!amt)return{text:`ما فهمت المبلغ. مثال: «سجل سلفة 50 ألف للعامل ${wk.name}».`,acts:[],topic:'cmd'};
  const rec={date:today(),worker:wk.name,kind:'سلفة',amount:amt};
  return{text:`تأكيد: تسجيل سلفة ${amt.toLocaleString('en-US')} ل.س للعامل «${wk.name}» بتاريخ ${fmtD(today())}؟`,acts:[{label:'تأكيد وحفظ',cmd:{store:'wlog',rec,done:`انسجلت سلفة ${amt.toLocaleString('en-US')} ل.س للعامل ${wk.name}.`}},{label:'إلغاء',cancel:true}],topic:'cmd'}}
 if(A(REC)&&A(kw('عامل|عامله'))&&!isAdv&&A(kw('جديد|اسم|اسمو|اسمه|اسمها'))){
  const w=workerOf(q);
  if(!w.name)return{text:'شو اسم العامل؟ مثال: «سجل عامل جديد اسمو احمد راتبو 800 ألف شهري».',acts:[],topic:'cmd'};
  if(D.workers.some(x=>norm(x.name)===norm(w.name)))return{text:`في عامل مسجّل بهالاسم «${w.name}»، فما سجّلت شي.`,acts:[{label:'افتح العمال',tab:'workers'}],topic:'cmd'};
  if(!w.sal)return{text:`شو راتب العامل «${w.name}»؟ مثال: «سجل عامل جديد اسمو ${w.name} راتبو 800 ألف شهري».`,acts:[],topic:'cmd'};
  let sal=w.sal.amount;
  if(w.sal.cur==='USD'){const r=rateOn(today());if(!(r>0))return{text:'الراتب بالدولار وما في سعر صرف مسجّل لنحوّلو لليرة. سجّل سعر الصرف أول.',acts:[{label:'افتح سعر الصرف',fn:'rates'}],topic:'cmd'};sal=Math.round(sal*r)}
  const offMode=w.offMode||'مع عطلة',payPeriod=w.payPeriod||(offMode==='مياومة'?'يومي':'شهري'),dflt=' (افتراضي، ما ذكرتو)';
  const rec={name:w.name,offMode,payPeriod,salary:sal,startDate:today()};
  const rows=[['الاسم',w.name],['نوع الدوام',offMode+(w.offMode?'':dflt)],['نوع الراتب',payPeriod+(w.payPeriod||offMode==='مياومة'?'':dflt)],['الراتب',sal.toLocaleString('en-US')+' ل.س'],['تاريخ البدء',fmtD(today())]];
  return{text:`تأكيد تسجيل عامل جديد «${w.name}»`,card:{title:'تأكيد تسجيل عامل جديد',rows},acts:[{label:'تأكيد وحفظ',cmd:{store:'workers',rec,done:`انسجل العامل الجديد ${w.name} (${payPeriod}، ${sal.toLocaleString('en-US')} ل.س).`}},{label:'إلغاء',cancel:true}],topic:'cmd'}}
 if(isW&&cmd){
  const hit=findAnimals(n,T,N0(T));
  if(!hit.length)return{text:'ما لقيت الحيوان يلي قصدتو. اكتب مثلاً: «سجل وزن 425 للعجل 101».',acts:[],topic:'cmd'};
  const a=hit[0],used=new Set([String(noOf(a)),String(a.tag).toLowerCase()]),w=T.find(t=>/^\d+(\.\d+)?$/.test(t)&&!used.has(t));
  if(!w)return{text:'ما فهمت الوزن. مثال: «سجل وزن 425 للعجل '+(noOf(a)??a.tag)+'».',acts:[],topic:'cmd'};
  const lw=lastW(a),rec={tag:a.tag,date:today(),weight:+w},odd=lw&&Math.abs(+w-lw.w)>lw.w*0.2;
  return{text:`تأكيد: تسجيل وزن ${w} كغ للحيوان ${a.tag} بتاريخ ${fmtD(today())}؟${lw?`\n(آخر وزن ${lw.w} كغ بتاريخ ${fmtD(lw.date)})`:''}${odd?'\nانتبه: الفرق كبير عن آخر وزن، تأكد من الرقم.':''}`,acts:[{label:'تأكيد وحفظ',cmd:{store:'weights',rec,done:`انسجل وزن ${w} كغ للحيوان ${a.tag}.`}},{label:'إلغاء',cancel:true}],topic:'cmd'}}
 const treatW=A(kw('جرعه|علاج|لقاح|ابره|ابر|حقنه|مضاد|فيتامين|دواء|دوا|تطعيم'));
 if(A(REC)&&A(kw('دفعه|دفعت|سددت|تسديد|سداد'))&&!isAdv)return payCmd(q,T,A);
 if(treatW&&(A(REC)||(isGave&&!A(kw('شو|ايش|كم|مين|هل|متي|وين'))))){
  const hit=findAnimals(n,T,N0(T)),sing=hit.filter(a=>!isSold(a));
  if(!hit.length)return{text:'ما لقيت الحيوان يلي قصدتو. اكتب مثلاً: «عجل A11 أخذ إبرة فيتامين نقدي بمبلغ 20 ألف».',acts:[],topic:'cmd'};
  if((sing.length||hit.length)>1&&new Set((sing.length?sing:hit).map(a=>a.tag)).size>1)return{text:'لقيت أكتر من حيوان بهالرقم ('+(sing.length?sing:hit).map(a=>a.tag).join('، ')+')، اكتب الوسم كامل مثل '+(sing[0]||hit[0]).tag+'.',acts:[],topic:'cmd'};
  const a=sing[0]||hit[0],skip=new Set([String(noOf(a)),...(String(a.tag).match(/\d+/g)||[])]),date=today(),q2=noRemind(q),mo=money(q2,skip),pk=payKind(T);
  const ph=nameFrom(q,Object.keys(pharmData()),norm,'ph').v,doc=doctorOf(q2,ST.farmName||'أنا',A(kw('عطيت|عطيته|اعطيته|ضربت|ضربته|ضربناه|عطينا|ضربنا')));
  const rem=remindOf(q),mt=multiTreat(q),remRow=rem?'بعد '+rem+' يوم':'—',remF=rem?{remindDays:rem,nextDue:addDays(date,rem)}:{};
  const NORATE={text:'المبلغ بالليرة وما في سعر صرف مسجّل لنحوّلو. سجّل سعر الصرف أول من صفحة سعر الصرف.',acts:[{label:'افتح سعر الصرف',fn:'rates'}],topic:'cmd'};
  const sg=splitTreat(q),su0=sg?null:stockUse(q,stockSummary());
  if(su0){if(su0.err)return STKERR();if(!(su0.qty>0))return STKQTY(su0,a.tag);
   const sr=stockRec(su0,a,date,doc,remF),rows0=[['الحيوان',a.tag],['العلاج',su0.item],['المصدر','من مخزون المزرعة (بينخصم من الرصيد)'],['الكمية للرأس',su0.qty+' '+sr.u],['الكلفة',sr.c?usd(sr.c)+' (من متوسط سعر الشراء)':'بدون كلفة، ما في سعر شراء مسجّل بالمخزون'],['الرصيد قبل',sr.av+' '+sr.u],['بيد',doc.v||'—'],['التنبيه',remRow],['التاريخ',fmtD(date)]];
   if(sr.neg)rows0.push(['تنبيه','الكمية أكبر من المتوفر: الرصيد بيصير سالب وبيطلع تنبيه «يرجى تزويد الصيدلية».']);
   return{text:`تأكيد تسجيل علاج «${su0.item}» من المخزون للحيوان ${a.tag}`,card:{title:'تأكيد علاج من المخزون',rows:rows0},acts:[{label:'تأكيد وحفظ',cmd:{store:'treatments',rec:sr.rec,done:`انسجل العلاج «${su0.item}» (${su0.qty} ${sr.u}) للحيوان ${a.tag} وانخصم من المخزون.`}},{label:'إلغاء',cancel:true}],topic:'cmd'}}
  if(sg){
   /* كل علاج بتفاصيلو: سعرو، بيد مين، نقدي/دين، تنبيهو */
   const refs=[a.tag,String(noOf(a)),String(a.tag).replace(/\D/g,'')],fp=A(kw('عطيت|عطيته|اعطيته|ضربت|ضربته|ضربناه|عطينا|ضربنا')),phNames=Object.keys(pharmData()),R=[];
   for(let i=0;i<sg.length;i++){
    const s=sg[i],s2=noRemind(s).replace(/\$/g,' $ ').replace(/(?:^|\s)(?:ابرتين|حقنتين|جرعتين|لقاحين|تطعيمين|علاجين)(?=\s|$)/g,' ').replace(/\s+/g,' ').trim(),sT=norm(s).split(' ').map(stem),m=money(s2,skip),k=payKind(sT),p=nameFrom(s,phNames,norm,'ph').v,d=doctorOf(s2,ST.farmName||'أنا',fp),rd=remindOf(s),su=stockUse(s,stockSummary());
    if(su){if(su.err)return STKERR();if(!(su.qty>0))return STKQTY(su,a.tag);const sr=stockRec(su,a,date,d,rd?{remindDays:rd,nextDue:addDays(date,rd)}:{});R.push(sr);continue}
    const nm=treatName(s2,{pay:m,doc:d.phrase,phName:p,refs});
    if(!nm)return{text:'ما فهمت اسم العلاج رقم '+(i+1)+'. اكتب اسمو بعد كلمة جرعة أو ابرة، مثلاً: «جرعة فيتامين بسعر 0.5$».',acts:[],topic:'cmd'};
    if(k==='debt'&&!p)return{text:'العلاج «'+nm+'» بالدين، والدين لازم له اسم صيدلية. مثال: «… بالدين من صيدلية احمد رجب».',acts:[],topic:'cmd'};
    let c=0,note='',show='بدون مبلغ';
    if(m){if(m.cur==='USD'){c=m.amount;show=usd(c)}else{const r=rateOn(date);if(!(r>0))return NORATE;c=Math.round(m.amount/r*100)/100;note=`المبلغ الأصلي ${m.amount.toLocaleString('en-US')} ل.س بسعر صرف ${r.toLocaleString('en-US')}`;show=`${Math.round(m.amount*100)/100} ل.س (= ${usd(c)})`}}
    const kind=k==='debt'?'شراء دين':'شراء نقدي',remf=rd?{remindDays:rd,nextDue:addDays(date,rd)}:{};
    R.push({rec:{date,kind,tag:a.tag,name:nm,costUSD:c,...(p?{pharmacy:p}:{}),...(d.v?{doctor:d.v}:{}),...(note?{notes:note}:{}),...remf},show,line:[k==='debt'?'دين':k==='cash'?'نقدي':'نقدي (افتراضي)',p?'صيدلية '+p:'',d.v?'بيد '+d.v:'',rd?'تنبيه بعد '+rd+' يوم':''].filter(Boolean).join(' · ')})}
   const rowsS=[['الحيوان',a.tag]];R.forEach((x,i)=>{rowsS.push(['العلاج '+(i+1),x.rec.name+' — '+x.show]);rowsS.push(['تفاصيل '+(i+1),x.line])});rowsS.push(['التاريخ',fmtD(date)]);
   const cnt=R.length===2?'علاجين':R.length+' علاجات';
   return{text:`تأكيد تسجيل ${cnt} للحيوان ${a.tag}`,card:{title:'تأكيد تسجيل علاجات',rows:rowsS},acts:[{label:'تأكيد وحفظ',cmd:{store:'treatments',recs:R.map(x=>x.rec),done:`انسجل ${cnt} للحيوان ${a.tag}: ${R.map(x=>x.rec.name).join('، ')}.`}},{label:'إلغاء',cancel:true}],topic:'cmd'}}
  if(mt){
   const tot=mt.every(i=>!i.price)&&mo?mo:null,L=[];
   for(const it of mt){const pr=it.price||(tot?{amount:tot.amount/mt.length,cur:tot.cur}:null);
    if(!pr){L.push({it,usd:0,note:'',show:'بدون مبلغ'});continue}
    if(pr.cur==='USD'){L.push({it,usd:pr.amount,note:'',show:usd(pr.amount)});continue}
    const r=rateOn(date);if(!(r>0))return NORATE;const c=Math.round(pr.amount/r*100)/100;
    L.push({it,usd:c,note:`المبلغ الأصلي ${pr.amount.toLocaleString('en-US')} ل.س بسعر صرف ${r.toLocaleString('en-US')}`,show:`${Math.round(pr.amount*100)/100} ل.س (= ${usd(c)})`})}
   const KL2={'شراء نقدي':'نقدي','شراء دين':'دين'},kinds2=pk==='cash'?['شراء نقدي']:pk==='debt'?['شراء دين']:['شراء نقدي',...(ph?['شراء دين']:[])];
   if(pk==='debt'&&!ph)return{text:'الشراء بالدين لازم له اسم صيدلية. مثال: «… بالدين من صيدلية احمد رجب».',acts:[],topic:'cmd'};
   const mkR=(l,kind)=>({date,kind,tag:a.tag,name:l.it.name,costUSD:l.usd,...(ph?{pharmacy:ph}:{}),...(doc.v?{doctor:doc.v}:{}),...(l.note?{notes:l.note}:{}),...remF});
   const rows2=[['الحيوان',a.tag],...L.map((l,i)=>['العلاج '+(i+1),l.it.name+' — '+l.show]),['الدفع',pk?KL2[kinds2[0]]:kinds2.length===1?'نقدي (افتراضي، ما ذكرت دين)':'ما ذكرت (نقدي أو دين؟)'],['الصيدلية',ph||'—'],['بيد',doc.v||'—'],['التنبيه',remRow],['التاريخ',fmtD(date)]];
   if(tot)rows2.push(['ملاحظة','المبلغ الإجمالي انقسم بالتساوي على العلاجات']);
   const done2=k=>`انسجل ${L.length===2?'علاجين':L.length+' علاجات'} للحيوان ${a.tag} (${KL2[k]}): ${L.map(l=>l.it.name).join('، ')}.`;
   return{text:`تأكيد تسجيل ${L.length===2?'علاجين':L.length+' علاجات'} للحيوان ${a.tag}`,card:{title:'تأكيد تسجيل علاجات',rows:rows2},acts:[...kinds2.map(k=>({label:kinds2.length>1?'تأكيد وحفظ ('+KL2[k]+')':'تأكيد وحفظ',cmd:{store:'treatments',recs:L.map(l=>mkR(l,k)),done:done2(k)}})),{label:'إلغاء',cancel:true}],topic:'cmd'}}
  const name=treatName(q2,{pay:mo,doc:doc.phrase,phName:ph,refs:[a.tag,String(noOf(a)),String(a.tag).replace(/\D/g,'')]});
  if(!name)return{text:'شو اسم العلاج؟ مثال: «عجل '+a.tag+' أخذ إبرة التهاب نقدي».',acts:[],topic:'cmd'};
  let cost=0,note='',amt='بدون مبلغ (بتقدر تعدّلو من صفحة العلاجات)';
  if(mo){if(mo.cur==='USD'){cost=mo.amount;amt=usd(cost)}else{const r=rateOn(date);if(!(r>0))return{text:'المبلغ بالليرة وما في سعر صرف مسجّل لنحوّلو. سجّل سعر الصرف أول من صفحة سعر الصرف.',acts:[{label:'افتح سعر الصرف',fn:'rates'}],topic:'cmd'};
   cost=Math.round(mo.amount/r*100)/100;note=`المبلغ الأصلي ${mo.amount.toLocaleString('en-US')} ل.س بسعر صرف ${r.toLocaleString('en-US')}`;amt=`${mo.amount.toLocaleString('en-US')} ل.س (= ${usd(cost)} بسعر ${r.toLocaleString('en-US')})`}}
  const mk=kind=>({date,kind,tag:a.tag,name,costUSD:cost,...(ph?{pharmacy:ph}:{}),...(doc.v?{doctor:doc.v}:{}),...(note?{notes:note}:{}),...remF});
  const KL={'شراء نقدي':'نقدي','شراء دين':'دين'},kinds=pk==='cash'?['شراء نقدي']:pk==='debt'?['شراء دين']:['شراء نقدي',...(ph?['شراء دين']:[])];
  if(pk==='debt'&&!ph)return{text:'الشراء بالدين لازم له اسم صيدلية. مثال: «… بالدين من صيدلية احمد رجب».',acts:[],topic:'cmd'};
  const rows=[['الحيوان',a.tag],['العلاج',name],['الدفع',pk?KL[kinds[0]]:kinds.length===1?'نقدي (افتراضي، ما ذكرت دين)':'ما ذكرت (نقدي أو دين؟)'],['المبلغ',amt],['الصيدلية',ph||'—'],['بيد',doc.v||'—'],['التنبيه',remRow],['التاريخ',fmtD(date)]];
  if(mo&&mo.cur!=='USD'&&mo.amount<50)rows.push(['تنبيه','المبلغ صغير جداً بالليرة. إذا قصدك دولار قول «دولار» أو اكتب $.']);
  const done=k=>`انسجل العلاج «${name}» للحيوان ${a.tag} (${KL[k]}${cost?' '+usd(cost):''}).`;
  return{text:`تأكيد تسجيل علاج «${name}» للحيوان ${a.tag}`,card:{title:'تأكيد تسجيل علاج',rows},acts:[...kinds.map(k=>({label:kinds.length>1?'تأكيد وحفظ ('+KL[k]+')':'تأكيد وحفظ',cmd:{store:'treatments',rec:mk(k),done:done(k)}})),{label:'إلغاء',cancel:true}],topic:'cmd'}}
 return null}
const STKERR=()=>{const l=stockSummary().map(x=>x.item);return{text:l.length?'ما لقيت هالدوا بمخزون المزرعة. الموجود: '+l.join('، ')+'.\nاكتب اسمو متل ما هو بالمخزون، مثال: «اعطيت العجل C313 5 مل من '+l[0]+' من المخزون».':'مخزون المزرعة فاضي. سجّل «وارد» بالمخزون أول، أو اكتب العلاج بدون «من المخزون» ليتسجل «من برّا».',acts:[{label:'افتح المخزون',tab:'stock'}],topic:'cmd'}};
const STKQTY=(su,tag)=>({text:'كم الكمية للرأس الواحد من «'+su.item+'»؟ مثال: «اعطيت العجل '+tag+' 5 '+(su.unit&&/غ|جرام|غرام/.test(su.unit)?'غ':'مل')+' من '+su.item+' من المخزون».',acts:[],topic:'cmd'});
const stockRec=(su,a,date,doc,remf)=>{const sm=stockSummary().find(x=>x.item===su.item),av=availableOn(su.item,date),r2=x=>Math.round(x*100)/100,c=Math.round(su.qty*(sm?sm.avg:0)*1e4)/1e4,u=su.unit||'',neg=su.qty>av+1e-9;
 return{rec:{date,kind:FARM_SRC,src:FARM_SRC,tag:a.tag,name:su.item,stkItem:su.item,qty:su.qty,costUSD:c,...(doc&&doc.v?{doctor:doc.v}:{}),...remf},c,u,av:r2(av),neg,
  show:su.qty+' '+u+' من المخزون ('+(c?usd(c):'بدون كلفة، ما في سعر شراء مسجّل')+')',
  line:'من مخزون المزرعة'+(doc&&doc.v?' · بيد '+doc.v:'')+(remf.remindDays?' · تنبيه بعد '+remf.remindDays+' يوم':'')+(neg?' · ⚠️ المتوفر '+r2(av)+' فقط، الرصيد بيصير سالب':'')}};
const N0=T=>' '+T.join(' ')+' ';

/* ---------- ميزات التطبيق والنسب والأطباء ---------- */
const AH=APP_HELP.map(h=>({...h,w:h.g.map(kw)}));
const HOWW=kw('كيف|وين|فين|شو|ليش|بدي|فيني|بقدر|ممكن|طريقه|اشرح|اشرحلي');
const PARW=kw('امو|امها|ام|ابوه|ابوها|ابو|اب|والده|والدته|نسب|نسبو|نسبه|نسبها');
const DOCW=kw('طبيب|دكتور|اطباء|دكاتره'),sypT=v=>Math.round(v).toLocaleString('en-US')+' ل.س';
function featureAns(T,N,A,hit){
 const page={tab:'doctors',label:'افتح الأطباء'};
 if(hit.length===1){const a=hit[0];
  if(A(kw('شهاده|شهادات|شجره')))return{text:`شهادة النسب للحيوان ${a.tag}:`,acts:[{label:'افتح الشهادة',cert:a.tag}],topic:'app'};
  if(A(PARW)){const d=damOf(a),s=sireOf(a),b=birthDateOf(a);return{text:`${a.tag}:\n• الأم: ${d||'غير مسجّلة'}\n• الأب: ${s||'غير مسجّل'}\n• تاريخ الولادة: ${b?fmtD(b):'غير مسجّل'}`,acts:[{label:'افتح الشهادة',cert:a.tag}],topic:'app'}}
  return null}
 let best=null,bs=0;AH.forEach(h=>{if(h.w.every(A)&&h.w.length>bs){best=h;bs=h.w.length}});
 if(A(kw('شهاده|شهادات'))){best=AH.find(h=>h.tab==='animals'&&h.text.startsWith('شهادة'));bs=2}
 /* سؤال عن حساب أو عدد الأطباء = من البيانات */
 if(A(DOCW)&&!(bs>1&&!A(kw('حساب|حسابو|كم|قديش')))){
  const names=docNames(),one=names.find(n=>norm(n).split(' ').filter(x=>x.length>2&&x!=='دكتور').some(x=>T.includes(stem(x))));
  if(one&&!A(T_DEBT)){const a=docAccount(one);return{text:`${one}:\n• على الحساب: ${sypT(a.debt)}\n• دفعات: ${sypT(a.paid)}\n• دفع فوري: ${sypT(a.cash)}\n• ${a.owed>0.5?'الباقي إلو: '+sypT(a.owed):a.owed<-0.5?'إلك عندو: '+sypT(-a.owed):'مسدد'}`,acts:[page],topic:'app'}}
  if(A(HOW_MANY)||A(kw('مين|اسماء|قائمه')))return{text:names.length?`الأطباء المسجّلين (${names.length}):\n`+names.map(n=>{const o=docAccount(n).owed;return'• '+n+(o>0.5?' — إلو '+sypT(o):'')}).join('\n'):'ما في أطباء مسجّلين بعد.',acts:[page],topic:'app'}}
 if(!best||A(T_DEBT))return null;
 if(bs<2&&!(A(HOWW)||T.length<=3))return null;
 return{text:best.text,acts:[{label:'افتح الصفحة',tab:best.tab}],topic:'app'}}

/* أسئلة جاهزة حسب حالة المزرعة الفعلية */
export function suggestions(){
 const s=[];try{
  if(overdue().length)s.push('الجرعات المتأخرة');
  if(breedAlerts(30).length)s.push('مواعيد الولادة القريبة');
  if(stockAlerts().length)s.push('نواقص الأدوية');
  if(dashData().debts>0.005)s.push('ديوني بالتفصيل');
  if(live().some(a=>lastW(a)&&lastW(a).w>400))s.push('العجول يلي وزنها فوق 400 كيلو');
 }catch{/* */}
 return[...s,'كم رأس عندي؟','ربح عجول التسمين','سعر الصرف','الزيادة اليومية'].slice(0,8)}

const NOTFOUND=(n)=>`ما لقيت ${n.length?'«'+n.join(' ')+'» ':'شي بهالسؤال '}مسجّل بالتطبيق (بحثت بالحيوانات والموردين والصيدليات والعلاجات والعمال والسجلات). إذا هي معلومة من خارج التطبيق فهي مو موجودة فيه، وإذا هي من مزرعتك فيمكن لسا ما انسجلت.`;

/* الصوت بيكتب حرف الوسم بالعربي: «سي 414» ← c414، بس إذا في حيوان بهالوسم فعلاً (حتى ما نخرّب «فيتامين سي» أو الأرقام التانية) */
const LET={'ايه':'a','إيه':'a','بي':'b','سي':'c','دي':'d','اي':'e','إي':'e','اف':'f','إف':'f','جي':'g'};
function letterFix(q){return String(q).replace(/(^|\s)(ايه|إيه|بي|سي|دي|اي|إي|اف|إف|جي)\s*([0-9٠-٩]{1,4})(?=\s|$)/g,(m,sp,l,d)=>{const dg=d.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)),tag=LET[l]+dg;return D.animals.some(a=>String(a.tag).toLowerCase()===tag)?sp+tag:m})}
export function ask(q,ctx){
 q=letterFix(q);
 const out=r=>{if(r&&r.detail&&!r.acts.some(a=>a.say))r.acts=[...r.acts,{label:'التفاصيل',say:r.detail}];return r};
 const n=norm(q);if(!n)return help();
 const T=n.split(' ').map(stem),N=' '+T.join(' ')+' ';
 const A=ws=>ws.some(k=>k.includes(' ')?N.includes(' '+k+' '):T.some(t=>tokHit(t,k)));
 const auto=A(NAV_AUTO),soft=A(NAV_SOFT),date=parseDate(q),last=ctx&&ctx.last;
 const names=T.filter(t=>t.length>=3&&!/^\d+$/.test(t)&&!isKnown(t));
 /* أوامر الإدخال السريع أولاً (بتعرض تأكيد ولا بتحفظ لوحدها) */
 const ag=agentCmd(q);if(ag)return ag;
 const cm=date?null:parseCommand(q,n,T,A);if(cm)return cm;
 const aa=agentAdd(q);if(aa)return aa;
 const hit=date?[]:findAnimals(n,T,N);
 const wantLate=A(T_LATE)&&(A(T_DOSE)||!A(T_PROFIT)),wantStock=A(T_STOCK)&&A(T_STOCKOBJ),wantBreed=A(T_BREED);
 const topic=A(T_DEBT)||wantLate||wantStock||wantBreed||A(T_PROFIT)||A(T_RATE)||A(T_COST)||(A(T_ADG)&&A(ADGCTX));
 /* «ليش / من وين / تفاصيل» بعد جواب سابق: بنشرح الجواب السابق بدل ما نفسّر الأرقام كأرقام حيوانات */
 if(A(EXPLAIN)&&last&&last.detail&&!(hit.length&&A(REFW))&&!topic)return{text:last.detail,acts:[],topic:last.topic};
 const fa=date?null:featureAns(T,N,A,hit);if(fa)return fa;
 if(hit.length)return out(animalAns(hit,A,auto));
 const wf=date?null:weightFilter(n,T,A,q);if(wf)return wf;
 /* ذكرت حيوان برقم/وسم وما لقيناه: ما نجاوب عن المزرعة كلها، منقول إنو غير موجود */
 if(!date){const nn=n.replace(/\b([a-z])[\s_-]+(\d+)/g,'$1$2'),TT=nn.split(' ').map(stem),k=TT.findIndex((x,i)=>/^[a-z]?\d+$/.test(x)&&[TT[i-2],TT[i-1]].some(w=>w&&REFW.some(r=>tokHit(w,r))));
  if(k>=0)return{text:`ما لقيت حيوان برقم «${TT[k]}» مسجّل بالتطبيق، فما بقدر أجاوب عنو. (راجع الرقم أو الوسم)`,acts:[{label:'افتح قائمة الحيوانات',tab:'animals'}],topic:'animal'}}
 let page=null,ps=0;PAGES.forEach(p=>{const s=p.k.reduce((a,k)=>a+((k.includes(' ')?N.includes(' '+k+' '):T.some(t=>tokHit(t,k)))?1+(k.split(' ').length-1)*2:0),0);if(s>ps){ps=s;page=p}});
 let r=null;
 if(A(T_DEBT))r=debtsAns(q,names,A);
 else if(A(T_RATE)&&date)r=rateAns(date);
 else if(wantLate||wantStock||wantBreed){
  const parts=[wantLate&&lateAns(),wantStock&&stockAns(),wantBreed&&breedAns()].filter(Boolean);
  r=parts.length===1?parts[0]:{text:parts.map(x=>x.text).join('\n\n'),acts:parts.flatMap(x=>x.acts),detail:parts.map(x=>x.detail).filter(Boolean).join('\n\n')||null,topic:'multi'}}
 else if(A(T_ADG)&&A(ADGCTX))r=adgAns();
 else if(A(T_PROFIT))r=profitAns(A);
 else if(A(T_RATE)&&!auto)r=rateAns(null);
 else if(A(T_COST)&&(A(HOW_MANY)||!page||page.id!=='expenses'))r=costAns();
 else if(A(HOW_MANY)&&A(ANIMALW))r=countAns(A);
 else if(A(OVERVIEW))r=overviewAns(A);
 if(auto&&page){const act=pageAct(page);return out({text:r?r.text:`تمام، عم فتحلك «${page.label}».`,acts:r?[act,...r.acts.filter(x=>x.label!==act.label)]:[act],detail:r&&r.detail,topic:r&&r.topic,auto:act})}
 if(r)return out(r);
 const short=T.length<=4;
 if(page&&(soft||short)&&!names.length)return{text:`هي صفحة «${page.label}»:`,acts:[pageAct(page)]};
 if(A(GREET)&&T.length<=5)return help();
 if(A(GUIDEQ)){const g=guideAns(T);if(g)return g}
 if(names.length){const s=searchAns(names);if(s)return out(s)}
 const g=guideAns(T);if(g)return g;
 if(page)return{text:`يمكن بدك صفحة «${page.label}»؟`,acts:[pageAct(page)]};
 return{text:NOTFOUND(names),acts:[]}}
