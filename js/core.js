'use strict';
/* ===== أدوات ===== */
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const num=v=>{const n=parseFloat(v);return isNaN(n)?0:n};
const usd=v=>'$'+num(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const syp=v=>num(v).toLocaleString('en-US',{maximumFractionDigits:Math.abs(num(v))<1000?2:0})+' ل.س';
const dayDiff=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
const MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const fmtD=d=>{if(!d)return '';const p=String(d).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:d};
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.remove('act');e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}

/* ===== قاعدة البيانات (IndexedDB) ===== */
const STORES=['animals','weights','treatments','rates','feed'];
let db;const D={animals:[],weights:[],treatments:[],rates:[],feed:[]};let S={farmName:'',ownerName:'',rate:154.75};
function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open('farm-db',1);
 r.onupgradeneeded=()=>{const d=r.result;STORES.forEach(s=>d.createObjectStore(s,{keyPath:'id',autoIncrement:true}));d.createObjectStore('settings',{keyPath:'key'})};
 r.onsuccess=()=>{db=r.result;res()};r.onerror=()=>rej(r.error)})}
const tx=(s,m='readonly')=>db.transaction(s,m).objectStore(s);
const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const dbAll=s=>req(tx(s).getAll());
/* ===== التراجع العام: كل تعديل بالسجلات بيتسجّل وبيرجع بزر «تراجع» ===== */
const UNDO=[];let UG=null,UT=null;
const SN={animals:'حيوان',weights:'وزنة',treatments:'علاج/دفعة',rates:'سعر صرف',feed:'حركة علف'};
function uRec(e){if(UNDO.busy||UNDO.off)return;if(!UG)UG={ops:[]};UG.ops.push(e);clearTimeout(UT);UT=setTimeout(()=>{if(UG&&UG.ops.length){const g=UG,o=g.ops,ad=o.filter(x=>x.op==='add').length,dl=o.filter(x=>x.op==='del').length,ed=o.length-ad-dl,st=[...new Set(o.map(x=>SN[x.s]))].join('/');
  g.label=(dl?'حذف '+dl:ad&&!ed?'إضافة '+ad:'تعديل '+(ed||o.length))+' '+st;UNDO.push(g);if(UNDO.length>15)UNDO.shift();undoUI(true)}UG=null},700)}
const dbPut=async(s,o)=>{const tr=STORES.includes(s)&&!UNDO.busy&&!UNDO.off;let prev=null;if(tr&&o&&o.id!==undefined)prev=await req(tx(s).get(o.id));const r=await req(tx(s,'readwrite').put(o));if(tr)uRec(prev?{s,op:'put',prev}:{s,op:'add',id:r});return r};
const dbDel=async(s,id)=>{const tr=STORES.includes(s)&&!UNDO.busy&&!UNDO.off;const prev=tr?await req(tx(s).get(id)):null;const r=await req(tx(s,'readwrite').delete(id));if(tr&&prev)uRec({s,op:'del',prev});return r};
const dbClr=s=>{UNDO.length=0;UNDO.off=true;return req(tx(s,'readwrite').clear())};
async function doUndo(){const g=UNDO.pop();if(!g)return toast('ما في شي للتراجع');UNDO.busy=true;
 try{for(const e of g.ops.slice().reverse()){if(e.op==='add')await req(tx(e.s,'readwrite').delete(e.id));else await req(tx(e.s,'readwrite').put(e.prev))}}finally{UNDO.busy=false}
 for(const s of STORES)D[s]=await dbAll(s);render();undoUI();toast('↩️ تم التراجع: '+g.label)}
function undoUI(show){const b=$('#btnUndo');if(b){b.hidden=!UNDO.length;b.title=UNDO.length?'تراجع عن: '+UNDO[UNDO.length-1].label:''}
 if(show&&UNDO.length){const t=$('#toast');t.innerHTML='';t.append(document.createTextNode(UNDO[UNDO.length-1].label+' ✔  '));const u=document.createElement('button');u.textContent='↩️ تراجع';u.className='ub';u.onclick=doUndo;t.append(u);t.classList.add('on','act');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on','act'),6000)}}
async function loadAll(){for(const s of STORES)D[s]=await dbAll(s);const st=await dbAll('settings');st.forEach(x=>S[x.key]=x.value);if(num(S.rate)>5000){S.rate=154.75;await dbPut('settings',{key:'rate',value:154.75})}for(const a of D.animals){if(a.no===undefined||a.no===''||a.no===null){const n=parseNo(a.tag);if(n!==null){a.no=n;await dbPut('animals',a)}}}}
const setSet=(k,v)=>{S[k]=v;return dbPut('settings',{key:k,value:v})};

/* ===== حسابات ===== */
function rateOn(date){const r=D.rates.filter(x=>x.date<=date).sort((a,b)=>b.date.localeCompare(a.date))[0];return r?num(r.rate):num(S.rate)}
const curRate=()=>rateOn(today());
function badBuyRates(){const o=[];D.animals.forEach(a=>{if(!a.buyDate||num(a.buyRate)!==num(S.rate))return;const ri=rateInfo(a.buyDate);if(ri&&ri.gap<=7&&ri.rate!==num(a.buyRate))o.push({a,ri})});return o}
function rateInfo(date){const r=D.rates.filter(x=>x.date<=date).sort((a,b)=>b.date.localeCompare(a.date))[0];return r?{rate:num(r.rate),date:r.date,gap:dayDiff(r.date,date)}:null}
const buyUSD=a=>a.buyPriceSYP&&num(a.buyRate)?num(a.buyPriceSYP)/num(a.buyRate):0;
const saleUSD=a=>a.salePriceSYP&&num(a.saleRate)?num(a.salePriceSYP)/num(a.saleRate):0;
const tKind=t=>t.kind||'شراء نقدي';
const treatUSD=tag=>D.treatments.filter(t=>t.tag===tag&&tKind(t)!=='دفعة على الحساب').reduce((s,t)=>s+num(t.costUSD),0);
function pharmData(){const m={};D.treatments.forEach(t=>{const p=(t.pharmacy||'').trim()||'(بدون اسم)';const o=m[p]=m[p]||{name:p,loc:'',phone:'',cash:0,debt:0,paid:0,rows:[]};
 if(t.pharmLoc)o.loc=t.pharmLoc;if(t.pharmPhone)o.phone=t.pharmPhone;const k=tKind(t),c=num(t.costUSD);
 if(k==='شراء نقدي')o.cash+=c;else if(k==='شراء دين')o.debt+=c;else o.paid+=c;o.rows.push(t)});
 Object.values(m).forEach(o=>{o.total=o.cash+o.debt;o.owed=o.debt-o.paid});return m}
const isSold=a=>!!a.saleDate;
const parseNo=tag=>{const m=String(tag||'').trim().match(/^[A-Za-z](\d)(\d+)$/);return m?+m[2]:null};
const noOf=a=>(a.no!==undefined&&a.no!==''&&a.no!==null)?+a.no:parseNo(a.tag);
const byNo=(a,b)=>{const x=noOf(a),y=noOf(b);return (x===null)-(y===null)||(x-y)||String(a.tag).localeCompare(String(b.tag))};
const nextNo=()=>Math.max(0,...D.animals.map(a=>noOf(a)||0))+1;
function weightsOf(a){const l=D.weights.filter(w=>w.tag===a.tag).map(w=>({date:w.date,w:num(w.weight)}));
 if(a.buyWeight&&a.buyDate)l.push({date:a.buyDate,w:num(a.buyWeight)});
 if(a.saleWeight&&a.saleDate)l.push({date:a.saleDate,w:num(a.saleWeight)});
 return l.sort((x,y)=>x.date.localeCompare(y.date))}
function adg(a){const l=weightsOf(a);if(l.length<2)return null;const d=dayDiff(l[0].date,l[l.length-1].date);return d>0?(l[l.length-1].w-l[0].w)/d:null}
const lastW=a=>{const l=weightsOf(a);return l.length?l[l.length-1]:null};
const present=(a,d)=>(!a.buyDate||a.buyDate<=d)&&(!a.saleDate||a.saleDate>=d);
const treatUSDa=a=>treatUSD(a.tag)+D.treatments.filter(t=>t.tag==='الكل'&&tKind(t)!=='دفعة على الحساب'&&present(a,t.date)).reduce((s,t)=>s+num(t.costUSD)/Math.max(1,D.animals.filter(x=>present(x,t.date)).length),0);
const profitBeforeFeed=a=>isSold(a)?saleUSD(a)-buyUSD(a)-treatUSDa(a):null;
function supplierBalances(){const m={};D.feed.forEach(f=>{const s=f.supplier||'—';m[s]=m[s]||0;const t=num(f.totalUSD);
 if(f.kind==='شراء دين')m[s]+=t;else if(f.kind==='دفعة'||f.kind==='سلفة')m[s]-=t});return m}

/* ===== الكيانات ===== */
const TYPES=['عجل','بكيرة','بقرة','ثور'];
const BREEDS=['هولشتاين','فريزيان','سمنتال','بلدي (عكشي)','شامي','براون سويس','جيرسي','شاروليه','ليموزين','أنجوس','هجين','أخرى'];
const ENT={
 animals:{title:'عجول وبقر',one:'حيوان',icon:'🐂',fields:[
  {k:'tag',l:'الوسم (مثل E116)',t:'text',req:1},{k:'no',l:'رقم الحيوان بالمزرعة (بيتحسب من الوسم)',t:'number'},{k:'type',l:'النوع',t:'select',o:TYPES},{k:'breed',l:'السلالة',t:'text',list:BREEDS},
  {k:'buyDate',l:'تاريخ الشراء / الولادة',t:'date'},{k:'buyWeight',l:'وزن الشراء (كغ)',t:'number'},
  {k:'seller',l:'البائع',t:'text'},{k:'buyPriceSYP',l:'سعر الشراء (ل.س)',t:'number'},{k:'buyRate',l:'سعر الصرف يوم الشراء (ثابت، ما بيتغير مع سعر اليوم)',t:'number'},
  {k:'saleDate',l:'تاريخ البيع (فاضي = بالمزرعة)',t:'date'},{k:'saleWeight',l:'وزن البيع (كغ)',t:'number'},
  {k:'buyer',l:'المشتري',t:'text'},{k:'salePriceSYP',l:'سعر البيع (ل.س)',t:'number'},{k:'saleRate',l:'سعر الصرف يوم البيع',t:'number'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 weights:{title:'الأوزان',one:'وزنة',icon:'⚖️',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'tag',l:'رقم الحيوان',t:'tag',req:1},{k:'weight',l:'الوزن (كغ)',t:'number',req:1}]},
 treatments:{title:'العلاجات واللقاحات',one:'علاج',icon:'💉',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'kind',l:'نوع الحركة',t:'select',o:['شراء نقدي','شراء دين','دفعة على الحساب'],d:()=>'شراء دين',nb:1},
  {k:'tag',l:'رقم الحيوان (أو الكل)',t:'tag',all:1},{k:'name',l:'اللقاح / الدواء',t:'text'},
  {k:'costUSD',l:'المبلغ ($)',t:'number',req:1},{k:'pharmacy',l:'اسم الصيدلية / صاحبها',t:'text',dyn:'pharmacy'},
  {k:'pharmLoc',l:'مكان الصيدلية (الرحيبة، القطيفة...)',t:'text',dyn:'pharmLoc'},{k:'pharmPhone',l:'رقم صاحب الصيدلية (اختياري)',t:'tel'},{k:'doctor',l:'بيد الدكتور (اسم الدكتور اللي أعطى الدوا / اللقاح)',t:'text',dyn:'doctor'},
  {k:'remindDays',l:'🔔 نبّهني بعد كم يوم؟ (فاضي = بدون تنبيه، مرة وحدة). مثال: 2 للالتهاب، 90 للدمية والطباق',t:'number'},{k:'nextDue',l:'أو حدّد تاريخ التنبيه بنفسك (اختياري)',t:'date'},{k:'withdrawDays',l:'مدة السحب (أيام) — اختياري، بيحذّرك قبل بيع الحيوان',t:'number'},{k:'docFee',l:'أجرة الدكتور ($) اختياري — بتتسجل بسطر مستقل وبتتوزع على كل الحيوانات',t:'number'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 feed:{title:'العلف والموردين',one:'حركة',icon:'🌾',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'supplier',l:'المورد / التاجر',t:'text',req:1,sup:1},
  {k:'kind',l:'نوع الحركة',t:'select',o:['شراء نقدي','شراء دين','دفعة','سلفة'],req:1},{k:'item',l:'المادة (علف / خضير...)',t:'text'},
  {k:'kg',l:'الكمية (كغ)',t:'number'},{k:'totalUSD',l:'المبلغ ($)',t:'number',req:1},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 rates:{title:'أسعار الصرف',one:'سعر',icon:'💱',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'rate',l:'ل.س مقابل 1$',t:'number',req:1}]}
};

