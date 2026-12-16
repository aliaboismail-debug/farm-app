/* فحص سلامة البيانات (مقابل ورقة «فحص السلامة» بالشيت): بيرجع قائمة فحوصات {name,n,fix,ex[]} */
import {D} from '../state.js';
import {today} from './format.js';
const NUMF={animals:['buyWeight','buyPriceSYP','buyRate','saleWeight','salePriceSYP','saleRate'],weights:['weight','chest','len'],treatments:['costUSD','docFee'],feed:['kg','totalUSD'],milk:['kg','priceSYP'],rates:['rate'],inseminations:['costUSD'],workers:['salary'],wlog:['amount','frac'],stock:['qty','costUSD']};
const LBL={animals:'الحيوانات',weights:'الأوزان',treatments:'العلاجات',feed:'العلف',milk:'الحليب',rates:'أسعار الصرف',inseminations:'التلقيح',workers:'العمال',wlog:'حركات العمال',stock:'المخزون',calvings:'الولادات'};
const bad=v=>v!==undefined&&v!==null&&v!==''&&(typeof v==='string'?!isFinite(Number(v.replace(/,/g,'').trim())):!isFinite(v));
const empty=v=>v===undefined||v===null||String(v).trim()==='';
const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))&&!isNaN(Date.parse(v));
export function integrityChecks(){const t=today(),tags=new Set(D.animals.map(a=>a.tag)),out=[];
 const add=(name,L,fix)=>out.push({name,n:L.length,fix,ex:L.slice(0,5),all:L});
 const d=(k,r,extra)=>({t:LBL[k]+': '+[r.tag||r.name||r.worker||'',r.date||'',extra||''].filter(Boolean).join(' · '),k,id:r.id});
 /* 1 أرقام غير صالحة */
 const nb=[];Object.entries(NUMF).forEach(([k,fs])=>(D[k]||[]).forEach(r=>fs.forEach(f=>{if(bad(r[f]))nb.push(d(k,r,f+'='+r[f]))})));
 add('أرقام مكتوبة كنص أو غير صالحة',nb,'افتح السجل وأعد كتابة الرقم بدون حروف أو رموز.');
 /* 2 تكرار */
 const seen=new Set(),dup=[];D.animals.forEach(a=>{if(seen.has(a.tag))dup.push(d('animals',a));seen.add(a.tag)});add('أرقام حيوانات مكررة',dup,'كل رقم لازم يكون وحيد.');
 /* 3 علاقات */
 add('علاج لرقم حيوان غير موجود (وليس «الكل»)',D.treatments.filter(r=>r.tag&&r.tag!=='الكل'&&!r.pen&&!tags.has(r.tag)).map(r=>d('treatments',r)),'صحّح رقم الحيوان ليطابق قائمة الحيوانات.');
 add('وزن بدون تاريخ أو رقم، أو لرقم غير موجود',D.weights.filter(r=>empty(r.tag)||!isDate(r.date)||!tags.has(r.tag)).map(r=>d('weights',r)),'كمّل التاريخ ورقم الحيوان، وإلا ما بتنحسب الزيادة اليومية.');
 const wl=[];tags.forEach(tg=>{const L=D.weights.filter(r=>r.tag===tg&&isDate(r.date)).sort((a,b)=>a.date.localeCompare(b.date));for(let i=1;i<L.length;i++)if(Number(L[i].weight)<Number(L[i-1].weight))wl.push(d('weights',L[i],Number(L[i].weight)+' < '+Number(L[i-1].weight)))});
 add('وزن أقل من الوزنة السابقة (نزول وزن؟)',wl,'تأكد من الوزن أو التاريخ (ممكن نزول حقيقي بسبب مرض).');
 add('تلقيح: رقم بقرة غير موجود أو تاريخ ناقص',D.inseminations.filter(r=>!tags.has(r.tag)||!isDate(r.date)).map(r=>d('inseminations',r)),'صحّح الرقم واكتب التاريخ.');
 add('ولادة: رقم أم غير موجود أو تاريخ ناقص',D.calvings.filter(r=>!tags.has(r.tag)||!isDate(r.date)).map(r=>d('calvings',r)),'اختر الأم من القائمة واكتب التاريخ.');
 add('حليب: رقم بقرة غير موجود أو تاريخ ناقص',D.milk.filter(r=>!tags.has(r.tag)||!isDate(r.date)).map(r=>d('milk',r)),'اختر البقرة واكتب التاريخ.');
 add('حركات علف ناقصة (مورد أو نوع أو تاريخ)',D.feed.filter(r=>empty(r.supplier)||empty(r.kind)||!isDate(r.date)).map(r=>d('feed',r,r.supplier||'بدون مورد')),'كمّل المورد والنوع والتاريخ.');
 /* 4 أسعار الصرف */
 const rl=[],rs=new Set();D.rates.forEach(r=>{if(!(Number(r.rate)>0))rl.push(d('rates',r,'سعر='+r.rate));if(rs.has(r.date))rl.push(d('rates',r,'تاريخ مكرر'));rs.add(r.date)});
 add('أسعار الصرف: سعر صفر أو تاريخ مكرر',rl,'ما تحط سعر صفر، وتاريخ واحد = سعر واحد.');
 /* 5 تواريخ بالمستقبل */
 const fu=[];[['animals','buyDate'],['animals','saleDate'],['treatments','date'],['feed','date'],['milk','date'],['weights','date'],['inseminations','date'],['calvings','date']].forEach(([k,f])=>D[k].forEach(r=>{if(r[f]&&r[f]>t)fu.push(d(k,r,f+' '+r[f]))}));
 add('تواريخ بالمستقبل',fu,'غالباً اليوم والشهر انعكسوا بالكتابة.');
 /* 6 العمال */
 const wn=new Set(D.workers.map(w=>w.name));
 add('عمال: بيانات ناقصة (الراتب أو نوع الدوام أو تاريخ البداية)',D.workers.filter(w=>!(Number(w.salary)>0)||empty(w.offMode)||!isDate(w.startDate)).map(w=>d('workers',w)),'كمّل الراتب ونوع الدوام وتاريخ البداية، وإلا ما بينحسب أجره.');
 add('عمال: حركة لعامل غير موجود',D.wlog.filter(r=>!(r.worker==='الكل'&&r.kind==='عطلة')&&!wn.has(r.worker)).map(r=>d('wlog',r,r.kind)),'اختر اسم العامل من القائمة.');
 const MK=['مكافأة','خصم','سلفة','خصم سلفة','دفعة','تعديل الراتب'];
 add('عمال: أسطر ناقصة (تاريخ أو نوع أو مبلغ)',D.wlog.filter(r=>!isDate(r.date)||empty(r.kind)||(MK.includes(r.kind)&&!(Number(r.amount)>0))).map(r=>d('wlog',r,r.kind||'بدون نوع')),'كمّل التاريخ والنوع والمبلغ.');
 add('عمال: تاريخ بداية بصيغة غير مفهومة',D.workers.filter(w=>w.startDate&&!isDate(w.startDate)).map(w=>d('workers',w,w.startDate)),'اكتب التاريخ مثل 2026-11-20.');
 return out}

/* مفاتيح السجلات الغلط 'store:id' (لتظليلها بالقوائم) وعدد الأخطاء */
export function integrityKeys(){const s=new Set();integrityChecks().forEach(c=>c.all.forEach(x=>{if(x.k&&x.id!==undefined)s.add(x.k+':'+x.id)}));return s}
export const integrityTotal=()=>integrityChecks().reduce((n,c)=>n+c.n,0);
