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

/* ===== واجهة ===== */
const TABS=[['home','🏠','الرئيسية'],['animals','🐂','عجول وبقر'],['weights','⚖️','الأوزان'],['treatments','💉','العلاجات'],['feed','🌾','العلف']];
let tab='home',query='';
const stack=[];let skipPop=0,popClosing=false;
function nav(t){if(t===tab)return;stack.push(tab);history.pushState({n:1},'');tab=t;query='';render()}
function showDlg(){if(!dlg().open){dlg()['showModal']();history.pushState({d:1},'')}decorate();syncBack()}
function decorate(){const d=dlg(),h=$('.dl h3',d);if(h&&!$('.x',h)&&!d.dataset.first){h.insertAdjacentHTML('beforeend','<button type="button" class="x" aria-label="إغلاق">✕</button>');$('.x',h).onclick=()=>d.close()}
 const a=$('.dl .acts',d);if(a)a.classList.add('stk')}
function syncBack(){$('#btnBack').hidden=!(stack.length||dlg().open)}
function goBack(){if(dlg().open||stack.length)history.back()}
function renderTabs(){$('#tabs').innerHTML=TABS.map(([k,i,l])=>`<button data-t="${k}" class="${k===tab?'on':''}"><span>${i}</span>${l}</button>`).join('');
 $('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){nav(b.dataset.t)}}}
function renderHeader(){$('#farmTitle').textContent=S.farmName||'إدارة مزرعة';$('#ownerTitle').textContent=S.ownerName?('المالك: '+S.ownerName):'العجول والأبقار'}
function render(){renderTabs();renderHeader();({home,animals:listView,weights:listView,treatments:listView,feed:listView})[tab](tab);scrollTo(0,0);syncBack()}

const ODL0=()=>overdue();
function home(){
 const A=D.animals,inF=A.filter(a=>!isSold(a)),sold=A.filter(isSold);
 const buy=A.reduce((s,a)=>s+buyUSD(a),0),tr=D.treatments.filter(t=>tKind(t)!=='دفعة على الحساب').reduce((s,t)=>s+num(t.costUSD),0);
 const PH=Object.values(pharmData()),owedPh=PH.filter(p=>p.owed>0).reduce((s,p)=>s+p.owed,0);
 const feedT=D.feed.filter(f=>f.kind==='شراء نقدي'||f.kind==='شراء دين').reduce((s,f)=>s+num(f.totalUSD),0);
 const owed=Object.values(supplierBalances()).filter(v=>v>0).reduce((s,v)=>s+v,0);
 const ad=inF.map(adg).filter(v=>v!==null);const avgAdg=ad.length?ad.reduce((s,v)=>s+v,0)/ad.length:null;
 const pf=sold.reduce((s,a)=>s+(profitBeforeFeed(a)||0),0);
 const totalCost=buy+feedT+tr;
 const soon=dueAll().filter(t=>t.late>=-14);
 const late=ODL0().length;
 const C=(go,n,l,cls='')=>`<div class="card ${cls}" data-go="${go}"><div class="n">${n}</div><div class="l">${l}</div></div>`;
 const ODL=overdue();
 const rr=D.rates.slice().sort((a,b)=>a.date.localeCompare(b.date)).pop(),age=rr?dayDiff(today(),rr.date):null;
 const rateCard=`<div class="ratecard ${age!==null&&age>3?'old':''}" data-go="rates"><div><small>💵 سعر الدولار اليوم</small><b>${syp(curRate())}</b><small>${rr?(age>3?'⏳ آخر تحديث قبل '+age+' يوم · ':'آخر تحديث: '+fmtD(rr.date)+(rr.auto?' · تلقائي':' · يدوي')):'ما في سعر مسجّل'}</small></div><button class="btn gold sm" data-go="fetch">🔄 تحديث</button></div>`;
 $('#view').innerHTML=`<h2>لوحة القيادة</h2>${rateCard}${ODL.length?`<div class="alert" data-go="alerts">⚠️ <b>${ODL.length} جرعة / دواء متأخر عن موعده</b><small>اضغط لعرض التفاصيل</small></div>`:''}<div class="grid">
 ${C('animals',inF.length,'في المزرعة')}${C('animals',sold.length,'المباعة','gold')}
 ${C('animals',usd(buy),'قيمة الشراء','gold')}${C('feed',usd(feedT),'مشتريات العلف','gold')}
 ${C('treatments',usd(tr),'العلاجات (نقد + دين)','gold')}${C('feed',usd(owed),'عليّ للموردين','red')}
 ${C('treatments',usd(owedPh),'عليّ للصيدليات','red')}${C('feed',usd(owed+owedPh),'إجمالي الديون','red')}
 ${C('animals',usd(totalCost),'إجمالي التكاليف (شراء + علف + علاج)','gold')}
 ${C('weights',avgAdg===null?'—':sgn(avgAdg)+' كغ','متوسط الزيادة اليومية')}${C('animals',usd(pf),'ربح المباع قبل العلف')}
 ${C('alerts',soon.filter(t=>t.late<=0).length,'جرعات خلال 14 يوم','red')}${C('alerts',late,'جرعات متأخرة','red')}
 </div>
 <div class="card help" data-go="help" style="margin-top:12px"><div class="l">ℹ️ مساعدة وتواصل مع المطوّر</div></div>
 ${A.length?'':'<p class="empty">ابدأ بإضافة أول حيوان من تبويب «عجول وبقر» ➕</p>'}`;
 $('#view').onclick=e=>{const c=e.target.closest('[data-go]');if(!c)return;const g=c.dataset.go;if(g==='rates')return openRates();if(g==='fetch')return openFetchRate();if(g==='help')return openHelp();if(g==='alerts')return openAlerts();nav(g)}
}
function dueAll(){return D.treatments.filter(t=>t.nextDue&&tKind(t)!=='دفعة على الحساب'&&!D.treatments.some(u=>u.tag===t.tag&&(u.group||u.name)===(t.group||t.name)&&u.date>t.date)).map(t=>({...t,late:dayDiff(t.nextDue,today())}))}
const overdue=()=>dueAll().filter(t=>t.late>0);
function openAlerts(){
 const od=overdue(),soon=dueAll().filter(t=>t.late<=0&&t.late>=-14);
 const grp=l=>{const m={};l.forEach(t=>{const k=t.name+'|'+t.nextDue;(m[k]=m[k]||{name:t.name,due:t.nextDue,late:t.late,tags:[]}).tags.push(t.tag)});return Object.values(m).sort((a,b)=>b.late-a.late)};
 const card=(g,red)=>`<div class="row"><div class="main"><b>${esc(g.name)} <span class="tag ${red?'late':'sold'}">${red?'متأخر '+g.late+' يوم':'بعد '+(-g.late)+' يوم'}</span></b><small>الموعد: ${fmtD(g.due)} · ${g.tags.length} حيوان: ${g.tags.map(esc).join('، ')}</small></div></div>`;
 dlg().innerHTML=`<div class="dl"><h3>⚠️ تنبيهات الأدوية واللقاحات</h3>
 ${od.length?`<div class="note red">⏰ <b>متأخرة (${od.length})</b></div><div class="list">${grp(od).map(g=>card(g,1)).join('')}</div>`:'<p class="empty">ما في أدوية متأخرة ✔</p>'}
 ${soon.length?`<div class="note"><b>قريباً خلال 14 يوم (${soon.length})</b></div><div class="list">${grp(soon).map(g=>card(g,0)).join('')}</div>`:''}
 <div class="acts"><button class="btn ghost" id="ac">إغلاق</button></div></div>`;
 $('#ac',dlg()).onclick=()=>dlg().close();showDlg()}
function rowHTML(k,o){
 if(k==='animals'){const w=lastW(o),g=adg(o);return `<div class="main"><b>${noOf(o)!==null?'<span class="no">#'+noOf(o)+'</span> ':''}${esc(o.tag)} ${esc(o.type||'')} <span class="tag ${isSold(o)?'sold':''}">${isSold(o)?'مباع':'في المزرعة'}</span></b><small>${esc(o.breed||'')} ${w?'· آخر وزن '+w.w+' كغ':''} ${g!==null?'· زيادة '+sgn(g)+' كغ/يوم':''}${(()=>{const wi=withdrawInfo(o);return wi&&wi.until>today()&&!isSold(o)?' <span class="tag late">🔒 سحب لـ '+fmtD(wi.until)+'</span>':''})()}</small></div>${o.photo?`<img class="th" data-tag="${esc(o.tag)}" src="${o.photo}" alt="" loading="lazy">`:''}`}
 if(k==='weights')return `<div class="main"><b>${esc(o.tag)} — ${num(o.weight)} كغ</b><small>${fmtD(o.date)}</small></div>`;
 if(k==='treatments'){const kd=tKind(o);return `<div class="main"><b>${kd==='دفعة على الحساب'?'💵 دفعة':esc(o.name)+' — '+esc(o.tag)} <span class="tag ${kd==='شراء دين'?'sold':''}">${esc(kd)}</span></b><small>${(()=>{const x=overdue().find(t=>t.id===o.id);return x?'<span class="tag late">⏰ متأخر '+x.late+' يوم</span> ':''})()}${fmtD(o.date)} · ${usd(o.costUSD)}${kd==='دفعة على الحساب'&&o.paySYP?' ('+syp(o.paySYP)+')':''} ${o.pharmacy?'· '+esc(o.pharmacy)+(o.pharmLoc?' ('+esc(o.pharmLoc)+')':''):''}${o.doctor?' · 👨‍⚕️ '+esc(o.doctor):''} ${o.nextDue?'· القادمة '+fmtD(o.nextDue):''}</small></div>`}
 if(k==='feed')return `<div class="main"><b>${esc(o.supplier)} — ${esc(o.kind)}</b><small>${fmtD(o.date)} · ${usd(o.totalUSD)}${o.paySYP?' ('+syp(o.paySYP)+')':''} ${o.item?'· '+esc(o.item):''} ${o.kg?'· '+num(o.kg)+' كغ':''}</small></div>`;
 return `<div class="main"><b>${fmtD(o.date)}</b><small>${syp(o.rate)} مقابل 1$</small></div>`}
let selMode=false,selTab='',negOnly=false,aFilter='in';const sel=new Set();
function listView(k){
 if(selTab!==k){selTab=k;selMode=false;negOnly=false;sel.clear()}
 const E=ENT[k];let items=D[k].slice().sort((a,b)=>(b.date||b.buyDate||'').localeCompare(a.date||a.buyDate||'')||b.id-a.id);
 if(k==='animals')items=D.animals.filter(a=>aFilter==='all'||(aFilter==='sold'?isSold(a):!isSold(a))).sort(byNo);
 if(query)items=items.filter(o=>JSON.stringify(o).includes(query));
 if(negOnly&&(k==='treatments'||k==='feed')){const ids=new Set(negRows(k).map(r=>r.id));items=items.filter(o=>ids.has(o.id))}
 let extra='';
 if(k==='animals'){const fx=badBuyRates();if(fx.length)extra+=`<div class="note red">⚠️ <b>${fx.length}</b> حيوان سعر الصرف المسجّل يوم شرائهم هو السعر الافتراضي (${num(S.rate)}) وليس سعر يوم الشراء الحقيقي من جدول الأسعار. مثال: ${esc(fx[0].a.tag)} اشتريته ${fmtD(fx[0].a.buyDate)} وسعر الجدول ${fx[0].ri.rate}. <button class="btn sm" id="fxr">🛠 صحّحها من جدول الأسعار</button></div><br>`}
 if(k==='feed'){const b=supplierBalances();const ks=Object.keys(b);if(ks.length)extra='<div class="note"><b>حساب الموردين:</b> '+ks.map(s=>`${esc(s)}: ${b[s]>0?'عليّ '+usd(b[s]):b[s]<0?'لي عنده '+usd(-b[s]):'مسدد'}`).join(' · ')+'</div><br>'}

 if(k==='treatments'||k==='feed'){const ng=negRows(k);
  if(ng.length)extra+=`<div class="note red">⚠️ في <b>${ng.length}</b> سجل بمبلغ <b>سالب</b> (غالباً صار بالغلط من عجلة الماوس وإنت كاتب بخانة رقم). <button class="btn sm" id="ngv">${negOnly?'إظهار الكل':'عرض السالبة وتصحيحها'}</button> <button class="btn ghost sm" id="ngabs">اجعلها موجبة</button></div><br>`;
  const gs=Object.values((k==='feed'?feedGroups:pharmGroups)()).map(g=>g.rows);
  if(gs.length){const R=pharmCalc(gs,'last','',k==='feed'?FACC:TACC);
   if(R.debtUSD>0||R.paidUSD>0)extra+=`<div class="note">${k==='feed'?'':'<b>حساب الصيدليات:</b> '+(R.owedUSD>0.005?'عليّ '+usd(R.owedUSD)+' ≈ '+syp(R.owedSYP):R.owedUSD<-0.005?'لي عندهم '+usd(-R.owedUSD):'مسدد')+' · '}الدين مقابل النقد: <b>${R.diffSYP>0.5?'كلّفني زيادة '+syp(R.diffSYP):R.diffSYP<-0.5?'وفّر عليّ '+syp(-R.diffSYP):'ما في فرق'}</b> <button class="btn sm" id="stmb">📄 الكشف والمقارنة</button></div><br>`}}
 const n=sel.size;
 const selBar=selMode?`<div class="selbar"><b>محدد: ${n} من ${items.length}</b><button class="btn sm" id="sa">☑️ تحديد الكل</button><button class="btn ghost sm" id="sn">إلغاء التحديد</button><button class="btn gold sm" id="sb" ${n?'':'disabled'}>✏️ تعديل (${n})</button><button class="btn red sm" id="sd" ${n?'':'disabled'}>🗑 حذف</button><button class="btn ghost sm" id="sx">✖ خروج</button></div>`:'';
 $('#view').innerHTML=`<h2>${E.icon} ${E.title}</h2>${extra}${k==='animals'?`<div class="seg">${[['in','الحالية ('+D.animals.filter(a=>!isSold(a)).length+')'],['sold','المباعة ('+D.animals.filter(isSold).length+')'],['all','الكل ('+D.animals.length+')']].map(([v,l])=>`<button type="button" data-af="${v}" class="${aFilter===v?'on':''}">${l}</button>`).join('')}</div>`:''}<div class="bar"><input id="q" name="farmsearch" autocomplete="off" placeholder="بحث..." value="${esc(query)}"><button class="btn gold" id="add">➕ إضافة</button>${k==='treatments'?'<button class="btn ghost" id="ph">🏥 كشف الصيدليات</button><button class="btn ghost" id="pay">💵 دفعة</button>':''}${k==='feed'?'<button class="btn ghost" id="fst">📄 كشف حساب</button><button class="btn ghost" id="fpay">💵 دفعة</button>':''}${k==='animals'?'<button class="btn ghost" id="qsh">🔳 QR</button><button class="btn ghost" id="qsc">📷 مسح</button>':''}${selMode?'':'<button class="btn ghost" id="st">☑️ تحديد</button>'}</div>${selBar}
 <div class="list">${items.map(o=>{const on=sel.has(String(o.id));return `<div class="row ${on?'sel':''}" data-id="${o.id}">${selMode?`<input type="checkbox" class="ck" ${on?'checked':''} tabindex="-1">`:''}${rowHTML(k,o)}${selMode?'':`<button class="btn ghost sm" data-e="${o.id}">✏️</button>`}</div>`}).join('')||'<p class="empty">ما في سجلات بعد</p>'}</div>`;
 $('#q').oninput=e=>{query=e.target.value;const p=e.target.selectionStart;listView(k);const q=$('#q');q.focus();q.setSelectionRange(p,p)};
 $('#add').onclick=()=>openForm(k);
 document.querySelectorAll('[data-af]').forEach(b=>b.onclick=()=>{aFilter=b.dataset.af;sel.clear();listView(k)});
 if($('#ph'))$('#ph').onclick=()=>openPharm();
 if($('#pay'))$('#pay').onclick=()=>openPay();
 if($('#fst'))$('#fst').onclick=()=>openFeedStmt();if($('#fpay'))$('#fpay').onclick=()=>openFeedPay();
 if($('#ngv'))$('#ngv').onclick=()=>{negOnly=!negOnly;listView(k)};if($('#ngabs'))$('#ngabs').onclick=async()=>{const ng=negRows(k);if(!confirm('تحويل '+ng.length+' سجل لقيمة موجبة (نفس الرقم بدون سالب)؟ راجع المبالغ بعدها.'))return;const K=k==='feed'?'totalUSD':'costUSD';for(const r of ng){r[K]=Math.abs(num(r[K]));await dbPut(k,r)}D[k]=await dbAll(k);negOnly=false;toast('تم');render()};if($('#stmb'))$('#stmb').onclick=()=>k==='feed'?openFeedStmt('*'):openPharm('*');
 if($('#fxr'))$('#fxr').onclick=async()=>{const fx=badBuyRates();const tot=fx.reduce((m,x)=>m+buyUSD(x.a),0),tot2=fx.reduce((m,x)=>m+(num(x.a.buyPriceSYP)/x.ri.rate||0),0);if(!confirm('بدّل سعر الصرف لـ '+fx.length+' حيوان بسعر يوم شرائهم من الجدول؟\nإجمالي قيمة الشراء: '+usd(tot)+' ← '+usd(tot2)+'\n(بتقدر ترجّع بزر ⟲ تراجع)'))return;for(const x of fx){const o=await req(tx('animals').get(x.a.id));o.buyRate=x.ri.rate;await dbPut('animals',o)}D.animals=await dbAll('animals');toast('تم تصحيح '+fx.length+' حيوان ✔');render()};
 if($('#qsh'))$('#qsh').onclick=()=>openQRSheet();if($('#qsc'))$('#qsc').onclick=()=>openScan();
 if($('#st'))$('#st').onclick=()=>{selMode=true;sel.clear();listView(k)};
 if(selMode){
  $('#sa').onclick=()=>{items.forEach(o=>sel.add(String(o.id)));listView(k)};
  $('#sn').onclick=()=>{sel.clear();listView(k)};
  $('#sx').onclick=()=>{selMode=false;sel.clear();listView(k)};
  $('#sb').onclick=()=>openBulk(k);
  $('#sd').onclick=async()=>{if(!sel.size)return;let cas=false;
   if(k==='animals'){const tg=new Set([...sel].map(id=>(D.animals.find(x=>String(x.id)===id)||{}).tag));const nw=D.weights.filter(w=>tg.has(w.tag)).length,nt=D.treatments.filter(t=>tg.has(t.tag)).length;
    if(!confirm('حذف '+sel.size+' حيوان نهائياً؟\n\nنصيحة: صدّر ملف Excel من الإعدادات قبل الحذف للاحتفاظ بالأرشيف.'))return;
    cas=(nw+nt>0)&&confirm('كمان احذف سجلاتها: '+nw+' وزنة و '+nt+' علاج؟\n\nموافق = احذفها كمان (بتنقص من التكاليف الإجمالية)\nإلغاء = خلّي الأوزان والعلاجات'); if(cas){for(const w of D.weights.filter(w=>tg.has(w.tag)))await dbDel('weights',w.id);for(const t of D.treatments.filter(t=>tg.has(t.tag)))await dbDel('treatments',t.id);D.weights=await dbAll('weights');D.treatments=await dbAll('treatments')}}
   else if(!confirm('حذف '+sel.size+' سجل نهائياً؟'))return;
   for(const id of [...sel]){const r=D[k].find(x=>String(x.id)===id);if(r)await dbDel(k,r.id)}
   D[k]=await dbAll(k);const c=sel.size;sel.clear();selMode=false;toast('تم حذف '+c);render()}}
 $('#view').onclick=e=>{const r=e.target.closest('.row');
  if(selMode){if(r&&r.dataset.id){const id=r.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);listView(k)}return}
  const b=e.target.closest('[data-e]');
  if(b)return openForm(k,D[k].find(x=>x.id==b.dataset.e));
  if(r&&k==='animals')return openAnimal(D.animals.find(x=>x.id==r.dataset.id))}}

function wireDt(form){form.querySelectorAll('.dt').forEach(w=>{const h=form[w.dataset.k],dd=$('.dd',w),mm=$('.mm',w),yy=$('.yy',w);
  const upd=()=>{const d=+dd.value,m=+mm.value,y=+yy.value;let v='';
   if(d&&m&&y&&y>=2000&&y<=2100){const t=new Date(y,m-1,d);if(t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d)v=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
   w.classList.toggle('bad',!v&&!!(dd.value||mm.value||yy.value));if(h.value!==v){h.value=v;h.dispatchEvent(new Event('change'))}};
  [dd,mm,yy].forEach(x=>{x.addEventListener('input',upd);x.addEventListener('change',upd)})})}
const dateBad=(form,FL)=>{for(const f of FL.filter(x=>x.t==='date')){const w=form.querySelector('.dt[data-k="'+f.k+'"]');if(!w)continue;const anyv=[...w.querySelectorAll('input,select')].some(x=>x.value);if(!form[f.k].value&&(f.req||anyv))return f.l}return ''};

/* ===== تعديل جماعي ===== */
function openBulk(k){
 const E=ENT[k],ids=[...sel];if(!ids.length)return;
 const FL=E.fields.filter(f=>f.k!=='docFee'&&!(k==='animals'&&(f.k==='tag'||f.k==='no'))).map(f=>{const g={...f,req:0};if(k==='treatments'&&f.k==='kind')g.o=f.o.filter(x=>x!=='دفعة على الحساب');return g});
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>✏️ تعديل جماعي (${ids.length} ${esc(E.one)})</h3><div class="note">عبّي بس الخانات اللي بدك تغيّرها، وبتنطبق على كل المحدد. <b>الخانات الفاضية ما بتتغير.</b></div><div class="f2">${FL.map(f=>fieldHTML(f,'',k)).join('')}</div>
 <div class="acts stk"><button class="btn" type="submit">💾 تطبيق على ${ids.length}</button><button class="btn ghost" type="button" id="bc">إلغاء</button></div></form>`;
 const f=$('form',dlg());wireDt(f);$('#bc',dlg()).onclick=()=>dlg().close();
 f.onsubmit=async e=>{e.preventDefault();
  const bd=dateBad(f,FL);if(bd)return toast('تاريخ غير صالح: '+bd);
  const ch={};FL.forEach(g=>{let v=(f[g.k].value||'').trim();if(v==='')return;if(g.t==='number')v=parseFloat(v);ch[g.k]=v});
  if(!Object.keys(ch).length)return toast('ما غيّرت أي خانة');
  const recs=ids.map(id=>({...D[k].find(x=>String(x.id)===id),...ch}));
  let bad=0;
  if(k==='treatments')recs.forEach(r=>{const kd=tKind(r);if(kd==='دفعة على الحساب'){if(!r.pharmacy)bad++}else if(!r.tag||!r.name||(kd==='شراء دين'&&!r.pharmacy))bad++});
  if(k==='weights')recs.forEach(r=>{const a=D.animals.find(x=>x.tag===r.tag);if(a&&a.buyDate&&r.date<a.buyDate)bad++});
  if(k==='animals')recs.forEach(r=>{if(r.saleDate&&r.buyDate&&r.saleDate<r.buyDate)bad++});
  if(bad)return toast(bad+' سجل ما بيصير صالح بعد التعديل (ناقصه اسم الصيدلية أو الدواء، أو تاريخ غير منطقي). ما انطبق شي');
  if(!confirm('تعديل '+recs.length+' سجل؟'))return;
  for(const r of recs)await dbPut(k,r);
  D[k]=await dbAll(k);sel.clear();selMode=false;dlg().close();toast('تم تعديل '+recs.length+' ✔');render()}
 showDlg()}

/* ===== النماذج ===== */
const dlg=()=>$('#dlg');
function fieldHTML(f,v,k){
 let inp='';const val=v??'';
 if(f.t==='date'){const p=String(val).split('-');const y=p[0]||'',m=p[1]?+p[1]:0,d=p[2]?+p[2]:'';
  return `<div class="f"><label>${esc(f.l)}${f.req?' *':''} <small>(يوم / شهر / سنة)</small></label><div class="dt" data-k="${f.k}"><input type="number" class="dd" inputmode="numeric" min="1" max="31" placeholder="يوم" autocomplete="off" value="${d}"><select class="mm"><option value="">الشهر</option>${MONTHS.map((n,i)=>`<option value="${i+1}" ${m===i+1?'selected':''}>${i+1} - ${n}</option>`).join('')}</select><input type="number" class="yy" inputmode="numeric" min="2000" max="2100" placeholder="سنة" autocomplete="off" value="${y}"></div><input type="hidden" name="${f.k}" value="${esc(val)}"></div>`}
 if(f.dyn){const L=[...new Set(D.treatments.map(x=>(x[f.dyn]||'').trim()).filter(Boolean))];
  return `<div class="f"><label>${esc(f.l)}</label><input name="${f.k}" type="${f.t==='tel'?'tel':'text'}" autocomplete="off" list="dl_${f.k}" value="${esc(val)}"><datalist id="dl_${f.k}">${L.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>`}
 if(f.t==='select')inp=`<select name="${f.k}"><option value=""></option>${f.o.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 else if(f.t==='tag'){const tags=D.animals.filter(a=>!isSold(a)||a.tag===val).sort(byNo).map(a=>a.tag);inp=`<select name="${f.k}"><option value=""></option>${f.all?'<option '+(val==='الكل'?'selected':'')+'>الكل</option>':''}${tags.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='textarea')inp=`<textarea name="${f.k}" rows="2" autocomplete="off">${esc(val)}</textarea>`;
 else inp=`<input name="${f.k}" autocomplete="off" type="${f.t==='number'?'number':f.t}" ${f.t==='number'?'min="0" step="any" inputmode="decimal"':''} value="${esc(val)}" ${f.list?'list="dl_'+f.k+'"':''} ${f.sup?'list="dl_sup"':''} ${f.req?'required':''}>`+(f.list?`<datalist id="dl_${f.k}">${f.list.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'')+(f.sup?`<datalist id="dl_sup">${[...new Set(D.feed.map(x=>x.supplier))].map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'');
 return `<div class="f"><label>${esc(f.l)}${f.req?' *':''}</label>${inp}</div>`}
function openForm(k,item){
 if(k==='feed'&&item&&(item.kind==='دفعة'||item.kind==='سلفة'))return openFeedPay(item.supplier,item);
 if(k==='treatments'&&item&&tKind(item)==='دفعة على الحساب')return openPay(item.pharmacy,item);
 const E=ENT[k],o=item||{};const FL=E.fields.filter(f=>!(f.k==='docFee'&&item));
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${item?'تعديل':'إضافة'} ${E.one}</h3>${k==='animals'?`<div class="phb"><img id="phv" class="phv" alt=""><div class="phc"><label class="btn sm">📷 تصوير<input type="file" accept="image/*" capture="environment" id="phc" hidden></label><label class="btn ghost sm">🖼 من المعرض<input type="file" accept="image/*" id="phg" hidden></label><button type="button" class="btn ghost sm" id="phd">🗑 حذف الصورة</button><button type="button" class="btn ghost sm" id="phu">↩️ الصورة السابقة</button></div><div id="phs" class="phs" hidden><img id="phsi" alt=""><div class="phc"><button type="button" class="btn sm" id="pha">✔ اعتماد</button><button type="button" class="btn ghost sm" id="phr">🔄 إعادة التصوير</button><button type="button" class="btn ghost sm" id="phx">إلغاء</button></div></div></div>`:''}<div class="f2">${FL.map(f=>fieldHTML(f,item?(f.k==='no'&&(o.no===undefined)?noOf(o):o[f.k]):(f.k==='no'&&k==='animals'?nextNo():(f.d?f.d():'')),k)).join('')}</div>
 <div class="acts"><button class="btn" value="ok">💾 حفظ</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button>${item?'<button class="btn red" type="button" id="del" style="margin-inline-start:auto">🗑 حذف</button>':''}</div></form>`;
 const form=$('form',dlg());
 let phCur=(item&&item.photo)||'',phOrig=phCur,phStage=null;
 if(k==='animals'){const pv=$('#phv',form),ps=$('#phs',form),psi=$('#phsi',form);
  const show=()=>{pv.src=phCur||'icons/icon-96.png';pv.style.opacity=phCur?1:.35;$('#phd',form).hidden=!phCur;$('#phu',form).hidden=phCur===phOrig};show();
  const pick=async f=>{if(!f)return;try{phStage=await resizePhoto(f);psi.src=phStage;ps.hidden=false}catch(x){toast('ما قدرت أقرأ الصورة')}};
  $('#phc',form).onchange=e=>{pick(e.target.files[0]);e.target.value=''};$('#phg',form).onchange=e=>{pick(e.target.files[0]);e.target.value=''};
  $('#pha',form).onclick=()=>{phCur=phStage;phStage=null;ps.hidden=true;show()};
  $('#phr',form).onclick=()=>{phStage=null;ps.hidden=true;$('#phc',form).click()};
  $('#phx',form).onclick=()=>{phStage=null;ps.hidden=true};
  $('#phd',form).onclick=()=>{phCur='';show()};$('#phu',form).onclick=()=>{phCur=phOrig;show()};
  pv.onclick=()=>{if(phCur){const t=D.animals.find(a=>a.photo===phCur);if(t)openPhoto(t)}}}
 wireDt(form);
 if(k==='treatments'){const PER=[[/طباق/,90],[/دمي/,90],[/رباعي/,90],[/فيتامين/,30]];const nm=form.name,rd=form.remindDays;if(!item)nm.addEventListener('change',()=>{if(rd.value)return;const m=PER.find(p=>p[0].test(nm.value));if(m){rd.value=m[1];toast('اقترحت تنبيه بعد '+m[1]+' يوم (تقدر تعدّله أو تمسحه)')}});
  const ph=form.pharmacy;const fill=()=>{const r=D.treatments.filter(t=>(t.pharmacy||'').trim()===ph.value.trim()).pop();if(r){if(!form.pharmLoc.value)form.pharmLoc.value=r.pharmLoc||'';if(!form.pharmPhone.value)form.pharmPhone.value=r.pharmPhone||''}};ph.addEventListener('change',fill);ph.addEventListener('blur',fill)}
 if(k==='animals'){form.tag.addEventListener('input',()=>{const n=parseNo(form.tag.value);if(n!==null)form.no.value=n});const bd=form.buyDate,br=form.buyRate,sd=form.saleDate,sr=form.saleRate;
  const hint=(inp,dateEl,priceName)=>{const box=document.createElement('small');box.className='rh';inp.closest('.f').appendChild(box);
   const upd=()=>{const ri=dateEl.value?rateInfo(dateEl.value):null,pr=num(form[priceName].value),rt=num(inp.value);let h='';
    if(dateEl.value&&!ri&&!inp.value)h='<span style="color:#c0392b">⚠️ ما في سعر مسجّل بجدول الأسعار قبل هالتاريخ. اكتب سعر الصرف يدوياً.</span> ';
    else if(ri&&ri.gap>7&&!inp.value)h='<span style="color:#c0392b">⚠️ أقرب سعر مسجّل بتاريخ '+fmtD(ri.date)+' (قبل '+ri.gap+' يوم). تأكد من الرقم.</span> ';
    else if(ri&&!inp.value)h='السعر المقترح من الجدول: '+ri.rate+' ('+fmtD(ri.date)+') ';
    if(pr>0&&rt>0)h+='<b>= '+usd(pr/rt)+'</b> (ثابت)';box.innerHTML=h};
   inp.addEventListener('input',upd);form[priceName].addEventListener('input',upd);dateEl.addEventListener('change',upd);return upd};
  const u1=hint(br,bd,'buyPriceSYP'),u2=hint(sr,sd,'salePriceSYP');
  bd.onchange=()=>{const ri=bd.value?rateInfo(bd.value):null;if(!br.value&&ri&&ri.gap<=7)br.value=ri.rate;u1()};sd.onchange=()=>{const ri=sd.value?rateInfo(sd.value):null;if(!sr.value&&ri&&ri.gap<=7)sr.value=ri.rate;u2()};u1();u2()}
 form.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;
  for(const f of FL.filter(x=>x.t==='date')){const w=form.querySelector('.dt[data-k="'+f.k+'"]');const anyv=[...w.querySelectorAll('input,select')].some(x=>x.value);
   if(!form[f.k].value&&(f.req||anyv)){e.preventDefault();return toast('تاريخ غير صالح — اكتب اليوم والشهر والسنة: '+f.l)}}
  const n={...o};FL.forEach(f=>{let v=form[f.k].value.trim();if(f.t==='number'&&v!=='')v=parseFloat(v);n[f.k]=v});
  if(k==='animals'){if(phStage&&!confirm('في صورة جديدة ما اعتمدتها. تحفظ الحيوان بدونها؟')){e.preventDefault();return}if(phCur)n.photo=phCur;else delete n.photo}
  if(k==='animals'){if(!n.tag){e.preventDefault();return toast('اكتب رقم الحيوان')}if(n.no===''||n.no===undefined){const pn=parseNo(n.tag);n.no=pn!==null?pn:nextNo()}
   if(n.buyDate&&n.buyDate>today()&&!confirm('تاريخ الشراء بالمستقبل ('+fmtD(n.buyDate)+'). متأكد؟')){e.preventDefault();return}
   if(n.saleDate&&n.buyDate&&n.saleDate<n.buyDate){e.preventDefault();return toast('تاريخ البيع أقدم من تاريخ الشراء — راجع اليوم والشهر')}
   if(n.saleDate){const wi=withdrawInfo(n);if(wi&&wi.until>n.saleDate&&!confirm('⚠️ فترة سحب «'+wi.name+'» بتنتهي '+fmtD(wi.until)+'، وتاريخ البيع '+fmtD(n.saleDate)+' قبلها. أكمل؟')){e.preventDefault();return}}}
  if(k==='weights'){const a=D.animals.find(x=>x.tag===n.tag);
   if(a&&a.buyDate&&n.date<a.buyDate){e.preventDefault();return toast('تاريخ الوزنة ('+fmtD(n.date)+') أقدم من تاريخ شراء الحيوان ('+fmtD(a.buyDate)+') — راجع اليوم والشهر')}
   if(n.date>today()&&!confirm('تاريخ الوزنة بالمستقبل. متأكد؟')){e.preventDefault();return}}
  if(k==='treatments'){const kd=n.kind||'شراء دين';n.kind=kd;
   if(kd==='دفعة على الحساب'){if(!n.pharmacy){e.preventDefault();return toast('اكتب اسم الصيدلية للدفعة')}}
   else{if(n.remindDays!==''&&n.remindDays!==undefined&&num(n.remindDays)>0&&!n.nextDue&&n.date)n.nextDue=addDays(n.date,Math.round(num(n.remindDays)));
    if(!n.tag){e.preventDefault();return toast('اختر الحيوان (أو «الكل»)')}if(!n.name){e.preventDefault();return toast('اكتب اسم اللقاح / الدواء')}
    if(kd==='شراء دين'&&!n.pharmacy){e.preventDefault();return toast('الدين لازم يكون معه اسم الصيدلية')}}}
  if(k==='animals'){if(!item&&D.animals.some(a=>a.tag===n.tag)){e.preventDefault();return toast('الرقم موجود من قبل')}
   if(item&&n.tag!==o.tag){for(const s of ['weights','treatments'])for(const r of D[s].filter(x=>x.tag===o.tag)){r.tag=n.tag;await dbPut(s,r)}}
   if(n.buyDate&&!num(n.buyRate)){const ri=rateInfo(n.buyDate);if(!ri||ri.gap>7){e.preventDefault();return toast('اكتب سعر الصرف يوم الشراء (ما في سعر مسجّل قريب من هالتاريخ)')}n.buyRate=ri.rate}
   if(n.saleDate&&!num(n.saleRate)){const ri=rateInfo(n.saleDate);if(!ri||ri.gap>7){e.preventDefault();return toast('اكتب سعر الصرف يوم البيع (ما في سعر مسجّل قريب من هالتاريخ)')}n.saleRate=ri.rate}}
  let fee=0;if(k==='rates')n.auto=0;if(k==='treatments'){fee=num(n.docFee);delete n.docFee}
  await dbPut(k,n);
  if(fee>0&&!item){await dbPut('treatments',{date:n.date,kind:n.kind,tag:'الكل',name:'أجرة الدكتور',doctor:n.doctor||'',costUSD:fee,pharmacy:n.pharmacy||'',pharmLoc:n.pharmLoc||'',pharmPhone:n.pharmPhone||''})}
  D[k]=await dbAll(k);if(k==='animals'){D.weights=await dbAll('weights');D.treatments=await dbAll('treatments')}toast('تم الحفظ ✔');render();if(k==='animals'&&!item){const na=D.animals.find(x=>x.tag===n.tag);if(na)setTimeout(()=>openQR(na,true),450)}};
 const del=$('#del',dlg());if(del)del.onclick=async()=>{if(!confirm('حذف نهائي؟'))return;await dbDel(k,o.id);D[k]=await dbAll(k);dlg().close();toast('تم الحذف');render()};
 showDlg()}
/* ===== كشوفات الحسابات (صيدليات + موردين علف): دفعات + أساس سعر الدولار + نقدي مقابل دين ===== */
const pm={mode:'last',custom:''};
const TACC={amt:t=>num(t.costUSD),cls:t=>{const k=tKind(t);return k==='دفعة على الحساب'?'pay':k==='شراء دين'?'debt':'cash'}};
const FACC={amt:t=>num(t.totalUSD),cls:t=>{const k=t.kind;return(k==='دفعة'||k==='سلفة')?'pay':k==='شراء دين'?'debt':'cash'}};
function pharmGroups(){const M=pharmData(),m={};Object.keys(M).forEach(n=>m[n]={name:n,rows:M[n].rows,loc:M[n].loc,phone:M[n].phone});return m}
function feedGroups(){const m={};D.feed.forEach(f=>{const s=(f.supplier||'').trim()||'(بدون اسم)';(m[s]=m[s]||{name:s,rows:[]}).rows.push(f)});return m}
function pharmCalc(groups,mode,custom,acc){acc=acc||TACC;
 const last=rateOn(today()),vr=(mode==='custom'&&num(custom)>0)?num(custom):last;
 const mr=d=>mode==='day'?rateOn(d):vr;
 const R={vr,last,mode,cashUSD:0,debtUSD:0,paidUSD:0,paidSYP:0,owedUSD:0,owedSYP:0,buySYP:0,debtSYP:0,wouldCashSYP:0,rowSYP:{},rowRate:{}};
 groups.forEach(rows=>{const debts=[],pays=[];
  rows.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id)).forEach(t=>{const c=acc.cls(t),u=acc.amt(t);
   if(c==='pay'){pays.push(t);return}
   R.rowRate[t.id]=mr(t.date);R.rowSYP[t.id]=u*mr(t.date);R.buySYP+=u*mr(t.date);
   if(c==='cash')R.cashUSD+=u;else{R.debtUSD+=u;debts.push({t,u,rem:u,paid:0})}});
  let extra=0;
  pays.forEach(p=>{const u=acc.amt(p),psyp=num(p.paySYP)>0?num(p.paySYP):u*(num(p.payRate)>0?num(p.payRate):rateOn(p.date)),eff=u>0?psyp/u:0;
   R.paidUSD+=u;R.paidSYP+=psyp;R.rowSYP[p.id]=psyp;R.rowRate[p.id]=eff;
   let a=u;for(const d of debts){if(a<=1e-9)break;const tk=Math.min(a,d.rem);d.rem-=tk;d.paid+=tk*eff;a-=tk}extra+=a});
  debts.forEach(d=>{const un=d.rem*mr(d.t.date);R.debtSYP+=d.paid+un;R.wouldCashSYP+=d.u*rateOn(d.t.date);R.owedUSD+=d.rem;R.owedSYP+=un});
  if(extra>1e-9){R.owedUSD-=extra;R.owedSYP-=extra*vr}});
 R.diffSYP=R.debtSYP-R.wouldCashSYP;R.diffUSD=vr>0?R.diffSYP/vr:0;return R}
const pmLabel=R=>R.mode==='day'?'سعر يوم كل حركة':R.mode==='custom'?'سعر محدد وقت الحساب: '+syp(R.vr):'آخر سعر: '+syp(R.vr);
const ST={
 pharm:{title:'🏥 كشف حساب صيدلية',noun:'الصيدلية',allTxt:'كل الصيدليات',acc:TACC,groups:pharmGroups,empty:'ما في حركات صيدليات بعد',
  who:t=>(t.pharmacy||'').trim()||'(بدون اسم)',kind:t=>tKind(t),
  desc:(t,pay)=>pay?'دفعة':esc(t.name||'')+' '+esc(t.tag||'')+(t.doctor?' <small>(د. '+esc(t.doctor)+')</small>':''),
  pay:s=>openPay(s),open:s=>openPharm(s)},
 feed:{title:'🌾 كشف حساب مورد علف',noun:'المورد',allTxt:'كل الموردين',acc:FACC,groups:feedGroups,empty:'ما في حركات علف بعد',
  who:t=>(t.supplier||'').trim()||'(بدون اسم)',kind:t=>t.kind||'',
  desc:(t,pay)=>pay?esc(t.kind||'دفعة'):esc(t.item||'علف')+(t.kg?' · '+num(t.kg)+' كغ':''),
  pay:s=>openFeedPay(s),open:s=>openFeedStmt(s)}};
function openPharm(sel){openStmt('pharm',sel)}
function openFeedStmt(sel){openStmt('feed',sel)}
function openStmt(key,sel){
 const cf=ST[key],G=cf.groups(),names=Object.keys(G).sort();if(!names.length){toast(cf.empty);return}
 sel=(sel==='*'||(sel&&G[sel]))?sel:names[0];const all=sel==='*';
 const groups=all?names.map(n=>G[n].rows):[G[sel].rows];
 const rows=[].concat(...groups).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id));
 const R=pharmCalc(groups,pm.mode,pm.custom,cf.acc),p=all?null:G[sel];
 const owedTxt=R.owedUSD>0.005?'المتبقي عليّ: '+usd(R.owedUSD)+' ≈ '+syp(R.owedSYP):R.owedUSD<-0.005?'لي عنده: '+usd(-R.owedUSD):'الحساب مسدد ✔';
 dlg().innerHTML=`<div class="dl" id="stm"><h3>${cf.title}</h3>
 <div class="f noprint"><label>اختر ${cf.noun}</label><select id="psel"><option value="*" ${all?'selected':''}>— ${cf.allTxt} —</option>${names.map(n=>`<option ${n===sel?'selected':''}>${esc(n)}</option>`).join('')}</select></div>
 <div class="f noprint"><label>أساس سعر الدولار بالحساب</label><select id="pmode"><option value="day" ${pm.mode==='day'?'selected':''}>سعر يوم كل حركة</option><option value="last" ${pm.mode==='last'?'selected':''}>آخر سعر (${syp(R.last)})</option><option value="custom" ${pm.mode==='custom'?'selected':''}>سعر أحدده (وقت الحساب)</option></select>
 <input id="pcus" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" placeholder="اكتب السعر ل.س مقابل 1$" value="${esc(pm.custom)}" style="margin-top:6px;${pm.mode==='custom'?'':'display:none'}"></div>
 <div class="pt"><b>${esc(farmName())}</b><br>${all?'<b>'+cf.allTxt+'</b>':cf.noun+': <b>'+esc(p.name)+'</b> '+(p.loc?'· '+esc(p.loc):'')+' '+(p.phone?'· ☎ '+esc(p.phone):'')}<br><small>تاريخ الكشف: ${fmtD(today())} · أساس السعر: ${esc(pmLabel(R))}</small></div>
 ${rows.some(t=>cf.acc.amt(t)<0)?'<div class="note red">⚠️ في سجلات بمبلغ سالب بهالكشف، فالأرقام غير دقيقة. صحّحها من القائمة (زر «عرض السالبة»).</div>':''}
 <div class="tbw"><table class="tb"><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th>$</th><th>السعر</th><th>ل.س</th></tr>
 ${rows.map(t=>{const pay=cf.acc.cls(t)==='pay';return `<tr><td>${fmtD(t.date)}</td><td>${cf.desc(t,pay)}${all?' <small>('+esc(cf.who(t))+')</small>':''}</td><td>${esc(cf.kind(t).replace('شراء ','').replace(' على الحساب',''))}</td><td>${cf.acc.amt(t).toFixed(2)}</td><td>${num(R.rowRate[t.id]).toLocaleString('en-US',{maximumFractionDigits:2})}</td><td>${Math.round(num(R.rowSYP[t.id])).toLocaleString('en-US')}</td></tr>`}).join('')}</table></div>
 <div class="sum"><div>إجمالي التكلفة (نقد + دين): <b>${usd(R.cashUSD+R.debtUSD)}</b> ≈ ${syp(R.buySYP)}</div><div>مدفوع نقداً: <b>${usd(R.cashUSD)}</b></div><div>مشتريات دين: <b>${usd(R.debtUSD)}</b></div><div>دفعات على الحساب: <b>${usd(R.paidUSD)}</b> (دفعت فعلياً ${syp(R.paidSYP)})</div>
 <div class="due">${owedTxt}</div></div>
 ${R.debtUSD>0?`<div class="cmp"><b>مقارنة: نقدي مقابل دين</b><br>لو دفعت الدين نقداً يوم كل شراء: <b>${syp(R.wouldCashSYP)}</b><br>كدين فعلياً (المسدد بسعر يوم الدفع + المتبقي بسعر الحساب): <b>${syp(R.debtSYP)}</b><br><b>${R.diffSYP>0.5?'الدين كلّفني زيادة':R.diffSYP<-0.5?'الدين وفّر عليّ':'ما في فرق'}: ${syp(Math.abs(R.diffSYP))} ≈ ${usd(Math.abs(R.diffUSD))}</b></div>`:''}
 <div class="acts noprint"><button class="btn gold" id="ppay">💵 تسجيل دفعة</button><button class="btn" id="pp">🖨 طباعة</button><button class="btn ghost" id="pc">إغلاق</button></div></div>`;
 $('#psel',dlg()).onchange=e=>cf.open(e.target.value);$('#pc',dlg()).onclick=()=>dlg().close();
 $('#pmode',dlg()).onchange=e=>{pm.mode=e.target.value;if(pm.mode==='custom'&&!pm.custom)pm.custom=String(R.last);cf.open(sel)};
 $('#pcus',dlg()).onchange=e=>{pm.custom=e.target.value;cf.open(sel)};
 $('#ppay',dlg()).onclick=()=>cf.pay(all?'':sel);
 $('#pp',dlg()).onclick=printDlg;
 showDlg()}

/* ===== تسجيل دفعة (صيدلية أو مورد علف) ===== */
function openPay(ph,item){openPayX('pharm',ph,item)}
function openFeedPay(s,item){openPayX('feed',s,item)}
function openPayX(key,ph,item){
 const cf=ST[key],G=cf.groups(),names=Object.keys(G).filter(n=>n!=='(بدون اسم)').sort();
 const isF=key==='feed',AK=isF?'totalUSD':'costUSD',WK=isF?'supplier':'pharmacy',store=isF?'feed':'treatments';
 const o=item||{date:today(),[WK]:ph||'',[AK]:'',payRate:'',paySYP:'',kind:'دفعة'};
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>💵 ${item?'تعديل دفعة':'تسجيل دفعة'} ${isF?'لمورد علف':'لصيدلية'}</h3>
 <div class="note" id="powed"></div>
 <div class="f2">${fieldHTML({k:'date',l:'تاريخ الدفعة',t:'date',req:1},o.date,store)}
 <div class="f"><label>${cf.noun} *</label><input name="who" list="dl_pn" autocomplete="off" value="${esc(o[WK])}" required><datalist id="dl_pn">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
 ${isF?`<div class="f"><label>نوع الدفعة</label><select name="pkind"><option ${o.kind!=='سلفة'?'selected':''}>دفعة</option><option ${o.kind==='سلفة'?'selected':''}>سلفة</option></select></div>`:''}
 <div class="f"><label>المبلغ المسدّد ($) *</label><input name="usdv" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o[AK])}"></div>
 <div class="f"><label>سعر الصرف يوم الدفع (ل.س مقابل 1$)</label><input name="payRate" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o.payRate)}"></div>
 <div class="f"><label>المبلغ المدفوع بالليرة (بيتحسب لحاله، وبتقدر تكتبه)</label><input name="paySYP" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o.paySYP)}"></div>
 <div class="f"><label>ملاحظات</label><textarea name="notes" rows="2" autocomplete="off">${esc(o.notes||'')}</textarea></div></div>
 <div class="acts stk"><button class="btn" type="submit">💾 حفظ الدفعة</button><button class="btn ghost" type="button" id="pcn">إلغاء</button>${item?'<button class="btn red" type="button" id="pdel" style="margin-inline-start:auto">🗑 حذف</button>':''}</div></form>`;
 const f=$('form',dlg());wireDt(f);
 const r2=v=>Math.round(v*100)/100;let touched=!!(o.payRate);
 const owed=()=>{const g=G[f.who.value.trim()];if(!g)return null;return pharmCalc([g.rows.filter(x=>!item||x.id!==item.id)],'last','',cf.acc).owedUSD};
 const syncSYP=()=>{const u=num(f.usdv.value),r=num(f.payRate.value);if(u>0&&r>0)f.paySYP.value=r2(u*r)};
 const info=()=>{const v=owed(),b=$('#powed',dlg());b.innerHTML=v===null?'اكتب أو اختر الاسم':(v>0.005?'المتبقي عليك: <b>'+usd(v)+'</b> <button type="button" class="btn sm" id="pfull">تسديد كامل المتبقي</button>':v<-0.005?'عندك رصيد زائد: '+usd(-v):'الحساب مسدد ✔');
  const pf=$('#pfull',dlg());if(pf)pf.onclick=()=>{f.usdv.value=r2(v);syncSYP()}};
 if(!f.payRate.value&&f.date.value)f.payRate.value=rateOn(f.date.value);
 f.date.addEventListener('change',()=>{if(!touched&&f.date.value){f.payRate.value=rateOn(f.date.value);syncSYP()}});
 f.usdv.addEventListener('input',syncSYP);
 f.payRate.addEventListener('input',()=>{touched=true;syncSYP()});
 f.paySYP.addEventListener('input',()=>{const s=num(f.paySYP.value),r=num(f.payRate.value);if(s>0&&r>0)f.usdv.value=r2(s/r)});
 f.who.addEventListener('input',info);f.who.addEventListener('change',info);info();
 $('#pcn',dlg()).onclick=()=>item?cf.open(item[WK]):dlg().close();
 const pd=$('#pdel',dlg());if(pd)pd.onclick=async()=>{if(!confirm('حذف هالدفعة؟'))return;await dbDel(store,item.id);D[store]=await dbAll(store);toast('تم الحذف');render();cf.open(item[WK])};
 f.onsubmit=async e=>{e.preventDefault();
  if(dateBad(f,[{k:'date',l:'تاريخ الدفعة',t:'date',req:1}]))return toast('تاريخ غير صالح');
  const who=f.who.value.trim(),u=num(f.usdv.value);if(!who)return toast('اكتب الاسم');if(!(u>0))return toast('اكتب المبلغ المسدّد بالدولار (أكبر من صفر)');
  if(num(f.payRate.value)<0||num(f.paySYP.value)<0)return toast('ما بيصير تكتب رقم سالب');
  if(!G[who]&&!confirm('«'+who+'» ما إله حركات سابقة. متأكد من الاسم؟'))return;
  const ov=owed();if(!(isF&&f.pkind.value==='سلفة')&&ov!==null&&u>ov+0.005&&!confirm('المبلغ ('+usd(u)+') أكبر من المتبقي ('+usd(Math.max(ov,0))+'). متأكد؟'))return;
  if(f.date.value>today()&&!confirm('تاريخ الدفعة بالمستقبل. متأكد؟'))return;
  const rate=num(f.payRate.value)||rateOn(f.date.value),syps=num(f.paySYP.value)||r2(u*rate);
  const n={...o,date:f.date.value,[WK]:who,[AK]:u,payRate:rate,paySYP:syps,notes:f.notes.value.trim()};
  if(isF)n.kind=f.pkind.value;else{n.kind='دفعة على الحساب';n.tag='';n.name='';const g=G[who];n.pharmLoc=o.pharmLoc||(g&&g.loc)||'';n.pharmPhone=o.pharmPhone||(g&&g.phone)||''}
  await dbPut(store,n);D[store]=await dbAll(store);toast('تم تسجيل الدفعة ✔');render();cf.open(who)};
 showDlg()}

/* ===== حماية الأرقام + سجلات سالبة ===== */
document.addEventListener('wheel',()=>{const a=document.activeElement;if(a&&a.tagName==='INPUT'&&a.type==='number')a.blur()},{capture:true,passive:true});
const negRows=k=>D[k].filter(r=>(k==='feed'?num(r.totalUSD):num(r.costUSD))<0);

/* ===== أزرار صعود / نزول ===== */
function fabUpdate(){const f=$('#fab');if(!f)return;const on=tab!=='home'&&!dlg().open;f.style.display=on?'flex':'none';if(!on)return;
 const y=window.scrollY,max=document.documentElement.scrollHeight-window.innerHeight;$('#fup').style.opacity=y>200?1:.35;$('#fdn').style.opacity=y<max-200?1:.35}
function fabInit(){if($('#fab'))return;document.body.insertAdjacentHTML('beforeend','<div id="fab"><button id="fup" aria-label="للأعلى">⬆️</button><button id="fdn" aria-label="للأسفل">⬇️</button></div>');
 const hold=(el,dir)=>{let tm=null,run=false,raf=0,moved=false;
  const step=()=>{if(!run)return;window.scrollBy(0,dir*18);raf=requestAnimationFrame(step)};
  const stop=()=>{clearTimeout(tm);if(run){run=false;cancelAnimationFrame(raf)}};
  el.addEventListener('pointerdown',e=>{e.preventDefault();run=false;moved=false;tm=setTimeout(()=>{run=true;moved=true;step()},350)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>{const wasHold=moved;stop();if(ev==='pointerup'&&!wasHold)window.scrollBy({top:dir*Math.round(window.innerHeight*0.6),behavior:'smooth'})}));
  el.addEventListener('contextmenu',e=>e.preventDefault())};
 hold($('#fup'),-1);hold($('#fdn'),1);
 window.addEventListener('scroll',fabUpdate,{passive:true});window.addEventListener('resize',fabUpdate);dlg().addEventListener('close',fabUpdate);setInterval(fabUpdate,700)}

const farmName=()=>S.farmName||'إدارة مزرعة';
function openAnimal(a){
 const w=weightsOf(a),g=adg(a),tr=D.treatments.filter(t=>t.tag===a.tag),pf=profitBeforeFeed(a);
 dlg().innerHTML=`<div class="dl"><h3>${esc(a.tag)} — ${esc(a.type||'')} ${esc(a.breed||'')}</h3>${a.photo?`<img class="th thl" data-tag="${esc(a.tag)}" src="${a.photo}" alt="">`:''}
 <div class="grid"><div class="card"><div class="n">${w.length?w[w.length-1].w:'—'}</div><div class="l">آخر وزن (كغ)</div></div>
 <div class="card"><div class="n">${g===null?'—':sgn(g)}</div><div class="l">زيادة الوزن اليومية (كغ)</div></div>
 <div class="card gold"><div class="n">${usd(buyUSD(a))}</div><div class="l">سعر الشراء</div></div>
 <div class="card gold"><div class="n">${usd(treatUSDa(a))}</div><div class="l">علاجات (تشمل حصته من «الكل»)</div></div>
 ${isSold(a)?`<div class="card gold"><div class="n">${usd(saleUSD(a))}</div><div class="l">سعر البيع</div></div><div class="card ${pf<0?'red':''}"><div class="n">${usd(pf)}</div><div class="l">الربح قبل العلف</div></div>`:''}</div>
 ${(()=>{const wi=withdrawInfo(a);return wi&&wi.until>today()?'<div class="note red">🔒 فترة سحب «'+esc(wi.name)+'» بتنتهي '+fmtD(wi.until)+' (باقي '+dayDiff(today(),wi.until)+' يوم). لا تبيع الحيوان قبلها.</div>':''})()}
 ${a.notes?'<div class="note">'+esc(a.notes)+'</div>':''}
 <small>الأوزان: ${w.map(x=>fmtD(x.date)+' = '+x.w).join(' ، ')||'لا يوجد'}</small>
 <small>العلاجات: ${tr.map(t=>fmtD(t.date)+' '+esc(t.name)).join(' ، ')||'لا يوجد'}</small>
 <div class="acts"><button class="btn" id="e1">✏️ تعديل</button><button class="btn gold" id="w1">⚖️ وزنة</button><button class="btn ghost" id="q1">🔳 QR</button><button class="btn ghost" id="c1">إغلاق</button></div></div>`;
 $('#c1',dlg()).onclick=()=>dlg().close();$('#q1',dlg()).onclick=()=>openQR(a);$('#e1',dlg()).onclick=()=>openForm('animals',a);
 $('#w1',dlg()).onclick=()=>{openForm('weights');$('form',dlg()).tag.value=a.tag};showDlg()}
function openRates(){
 const l=D.rates.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
 dlg().innerHTML=`<div class="dl"><h3>💱 أسعار الصرف</h3><div class="note">السعر الحالي المعتمد: <b>${syp(curRate())}</b>. بيتعبّى تلقائياً بخانة سعر الصرف حسب تاريخ الشراء والبيع.</div>
 <div class="list">${l.map(r=>`<div class="row"><div class="main"><b>${esc(r.date)}</b><small>${syp(r.rate)}</small></div><button class="btn ghost sm" data-r="${r.id}">✏️</button></div>`).join('')||'<p class="empty">ما في أسعار مسجلة. بيتم استعمال السعر الافتراضي من الإعدادات.</p>'}</div>
 <div class="acts stk"><button class="btn" id="rf">🔄 جلب سعر اليوم</button><button class="btn gold" id="ra">➕ سعر جديد</button><button class="btn ghost" id="rc">إغلاق</button></div></div>`;
 $('#rf',dlg()).onclick=()=>openFetchRate();$('#rc',dlg()).onclick=()=>dlg().close();$('#ra',dlg()).onclick=()=>openForm('rates');
 dlg().onclick=e=>{const b=e.target.closest('[data-r]');if(b)openForm('rates',D.rates.find(x=>x.id==b.dataset.r))};showDlg()}

/* ===== جلب سعر الصرف من SPToday ===== */
const SP_URL='https://api-v2.sp-today.com/api/v1/currency/usd?city=damascus';
const spNorm=v=>{v=num(v);return v>1000?v/100:v};
async function spFetch(key){
 let r;try{r=await fetch(SP_URL,{headers:{'X-API-Key':key}})}catch(e){throw new Error('تعذّر الاتصال. تأكد من النت، أو إن الموقع ما سمح للتطبيق بالطلب.')}
 let j=null;try{j=await r.json()}catch(e){}
 if(!r.ok||!j||!j.ok){const c=j&&j.error&&j.error.code;throw new Error(c==='INVALID_API_KEY'||c==='MISSING_API_KEY'?'المفتاح غير صحيح أو ملغي.':c==='QUOTA_EXCEEDED'?'خلصت طلبات هالشهر. دخّل السعر يدوي.':'رد غير متوقع من الموقع ('+r.status+').')}
 const cur=j.data&&j.data.currency,c=cur&&cur.cities&&cur.cities.damascus;if(!c)throw new Error('ما لقيت سعر دمشق بالرد.');
 return{buy:spNorm(c.buy),sell:spNorm(c.sell),at:c.updated_at||cur.updated_at||'',left:r.headers.get('X-RateLimit-Remaining'),ts:Date.now()}}
function openFetchRate(){
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>🔄 جلب سعر الدولار</h3>
 <div class="note">المصدر: SPToday (سوق دمشق). الطلبات المجانية 100 بالشهر، فبنخزّن آخر سعر ولا نطلب إلا بالضغط.</div>
 <div class="f"><label>مفتاح SPToday (بيتخزّن على جهازك بس، ومو داخل النسخة الاحتياطية)</label><input name="key" type="password" autocomplete="off" value="${esc(S.spKey||'')}" placeholder="الصق المفتاح هون"></div>
 <div id="spo"></div>
 <div class="acts stk"><button class="btn" id="spg" type="submit">🔄 جلب السعر</button><button class="btn ghost" type="button" id="spc">رجوع</button></div></form>`;
 const f=$('form',dlg()),o=$('#spo',dlg());
 $('#spc',dlg()).onclick=()=>openRates();
 const show=(d,cached)=>{o.innerHTML=`<div class="sum"><div>شراء: <b>${syp(d.buy)}</b></div><div>مبيع: <b>${syp(d.sell)}</b></div><small>${d.at?'تحديث الموقع: '+esc(String(d.at).replace('T',' ').slice(0,16)):''}${d.left!=null&&d.left!==''?' · المتبقي من الطلبات: '+esc(d.left):''}${cached?' · (من الذاكرة)':''}</small></div>
  <div class="f"><label>السعر اللي بدك تعتمده (ل.س مقابل 1$)</label><input name="v" type="number" step="any" autocomplete="off" value="${d.sell}"></div>
  <div class="acts"><button class="btn gold" type="button" id="spa">✔ اعتماد وحفظ</button></div>`;
  $('#spa',dlg()).onclick=async()=>{const v=num(f.v.value);if(!(v>0))return toast('اكتب سعر صحيح');if((v<50||v>1000)&&!confirm('السعر '+v+' يبدو غير منطقي بالليرة الجديدة. متأكد؟'))return;
   let rec=D.rates.find(x=>x.date===today())||{};rec.date=today();rec.rate=v;rec.auto=v===d.sell?1:0;await dbPut('rates',rec);D.rates=await dbAll('rates');await setSet('rate',v);renderHeader();render();toast('تم اعتماد السعر ✔');openRates()}};
 const c=S.spCache;if(c&&Date.now()-c.ts<3*3600e3)show(c,true);
 f.onsubmit=async e=>{e.preventDefault();const k=f.key.value.trim();if(!k)return toast('الصق المفتاح أولاً');const b=$('#spg',dlg());b.disabled=true;b.textContent='جارٍ الجلب…';o.innerHTML='';
  try{const d=await spFetch(k);await setSet('spKey',k);await setSet('spCache',d);show(d,false)}catch(x){o.innerHTML='<div class="note" style="border-color:#c0392b">⚠️ '+esc(x.message)+'<br>بتقدر تدخل السعر يدوي من «➕ سعر جديد».</div>'}
  b.disabled=false;b.textContent='🔄 جلب السعر'};
 showDlg()}

/* تحديث تلقائي: مرتين باليوم (بعد 6 صباحاً وبعد 2 ظهراً) */
async function spAuto(){
 try{if(!S.spKey||S.spAuto===false||!navigator.onLine)return;
  const h=new Date().getHours(),slot=h>=14?2:h>=6?1:0;if(!slot)return;
  const t=today(),key=t+'#'+slot;if(S.spAutoKey===key)return;
  const ex=D.rates.find(x=>x.date===t);
  if(ex&&!ex.auto){await setSet('spAutoKey',key);return}
  if(S.spTry&&Date.now()-S.spTry<3*3600e3)return;
  await setSet('spTry',Date.now());
  const d=await spFetch(S.spKey);const v=d.sell;if(!(v>=50&&v<=1000))return;
  const rec=D.rates.find(x=>x.date===t)||{};if(rec.id&&!rec.auto){await setSet('spAutoKey',key);return}
  rec.date=t;rec.rate=v;rec.auto=1;await dbPut('rates',rec);D.rates=await dbAll('rates');
  await setSet('rate',v);await setSet('spCache',d);await setSet('spAutoKey',key);renderHeader();render();toast('تم تحديث سعر الدولار: '+syp(v))}catch(e){}}
function openSettings(first){dlg().dataset.first=first?'1':'';
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${first?'👋 أهلاً بك في إدارة مزرعة':'⚙️ الإعدادات'}</h3>
 <div class="f"><label>اسم المزرعة</label><input name="farm" autocomplete="off" value="${esc(S.farmName)}" placeholder="مثلاً: مزرعة الشريدة" ${first?'required':''}></div>
 <div class="f"><label>اسم المالك</label><input name="owner" autocomplete="off" value="${esc(S.ownerName)}"></div>
 <div class="f"><label>سعر الصرف الافتراضي (ل.س مقابل 1$)</label><input name="rate" autocomplete="off" type="number" step="any" value="${esc(S.rate)}"></div>
 ${first?'':`<label class="chk"><input type="checkbox" name="sa" ${S.spAuto===false?'':'checked'}> تحديث سعر الدولار تلقائياً مرتين باليوم: بعد 6 صباحاً وبعد 2 ظهراً (بيحتاج مفتاح SPToday)</label>`}
 <div class="acts"><button class="btn" value="ok">💾 حفظ</button>${first?'':'<button class="btn ghost" value="cancel" formnovalidate>إلغاء</button>'}</div>
 ${first?'':`<hr><div class="acts"><button type="button" class="btn ghost" id="rt">💱 أسعار الصرف</button><button type="button" class="btn ghost" id="hp">ℹ️ مساعدة وتواصل</button><button type="button" class="btn ghost" id="ex">⬇️ نسخة احتياطية</button><button type="button" class="btn ghost" id="xl">📊 تصدير Excel</button><label class="btn ghost" style="margin:0">⬆️ استرجاع<input type="file" id="im" accept=".json" hidden></label></div><small>ملاحظة: بياناتك محفوظة على هالجهاز. خد نسخة احتياطية بشكل دوري.</small>`}
 <small>الإصدار ${APPV} · تطوير: م. علي إسماعيل شريدة</small></form>`;
 const f=$('form',dlg());
 f.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;await setSet('farmName',f.farm.value.trim());await setSet('ownerName',f.owner.value.trim());await setSet('rate',num(f.rate.value)||154.75);if(f.sa)await setSet('spAuto',f.sa.checked);renderHeader();toast('تم الحفظ ✔');render()};
 if(!first){$('#rt',dlg()).onclick=()=>openRates();$('#hp',dlg()).onclick=openHelp;$('#xl',dlg()).onclick=exportXlsx;
  $('#ex',dlg()).onclick=async()=>{const st={...S};delete st.spKey;delete st.spCache;delete st.spTry;delete st.spAutoKey;delete st.spAutoDate;const out={app:'farm',v:1,settings:st};for(const s of STORES)out[s]=await dbAll(s);
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='farm-backup-'+today()+'.json';a.click()};
  $('#im',dlg()).onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const j=JSON.parse(await file.text());if(j.app!=='farm')throw 0;if(!confirm('استرجاع النسخة بيستبدل كل البيانات الحالية. متأكد؟'))return;
    for(const s of STORES){await dbClr(s);for(const o of(j[s]||[]))await dbPut(s,o)}for(const k in(j.settings||{}))await setSet(k,j.settings[k]);UNDO.off=false;await loadAll();dlg().close();toast('تم الاسترجاع ✔');render()}catch(x){toast('الملف غير صالح')}}}
 showDlg()}

/* ===== فترة السحب ===== */
const addDays=(d,n)=>{const t=new Date(d+'T00:00:00');t.setDate(t.getDate()+n);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
function withdrawInfo(a){let best=null,nm='';D.treatments.forEach(t=>{const w=num(t.withdrawDays);if(!(w>0)||tKind(t)==='دفعة على الحساب')return;
 if(!(t.tag===a.tag||(t.tag==='الكل'&&present(a,t.date))))return;const u=addDays(t.date,w);if(!best||u>best){best=u;nm=t.name}});return best?{until:best,name:nm}:null}

/* ===== باركود QR للحيوانات ===== */
const APPV='2.0';
/* ===== صور الحيوانات (للباركود والقائمة) ===== */
const PIMG=new Map();
function loadImg(src){return new Promise(r=>{if(!src)return r(null);if(PIMG.has(src))return r(PIMG.get(src));const i=new Image();i.onload=()=>{PIMG.set(src,i);r(i)};i.onerror=()=>r(null);i.src=src})}
async function preloadPhotos(list){for(const a of list)if(a.photo)await loadImg(a.photo)}
function resizePhoto(file,max=640,q=0.82){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const sc=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*sc);c.height=Math.round(i.height*sc);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',q))};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u})}
function openPhoto(a){if(!a||!a.photo)return;
 dlg().innerHTML=`<div class="dl"><h3>📷 ${esc(a.tag)}</h3><img class="bigph" src="${a.photo}" alt=""><div class="acts stk"><button class="btn ghost" id="pc">إغلاق</button></div></div>`;
 $('#pc',dlg()).onclick=()=>dlg().close();showDlg()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.th');if(!t)return;e.stopPropagation();e.preventDefault();openPhoto(D.animals.find(a=>a.tag===t.dataset.tag))},true);

/* ===== باركود QR للحيوانات ===== */
const kindOf=a=>/بقر|بكير/.test(a.type||'')?'cow':'calf';
const qrText=a=>'FARM:'+a.tag;
function qrFor(a,px){const n=noOf(a);return qrCanvas(qrText(a),{px:px||720,kind:kindOf(a),label:n!==null?n:a.tag,img:a.photo?PIMG.get(a.photo):null,caption:[farmName(),(n!==null?'#'+n+' · ':'')+a.tag+(a.type?' · '+a.type:'')]})}
const cvBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));
const qrName=a=>'QR-'+(noOf(a)!==null?noOf(a)+'-':'')+String(a.tag).replace(/[^A-Za-z0-9؀-ۿ_-]/g,'_')+'.png';
const qrBlobs=new Map();
const qrBlob=a=>{const key=a.tag+'|'+(a.photo?a.photo.length:0)+'|'+noOf(a)+'|'+(a.type||'')+'|'+farmName();let p=qrBlobs.get(key);if(!p){p=cvBlob(qrFor(a,720));qrBlobs.set(key,p)}return p};
function downloadBlob(b,name){const u=URL.createObjectURL(b),el=document.createElement('a');el.href=u;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
/* يرجع 'ok' | 'cancel' | false */
async function shareFiles(files,title){try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title});return 'ok'}}catch(e){if(e&&e.name==='AbortError')return 'cancel'}return false}
async function zipQR(list){const files=[];for(const a of list){const b=await qrBlob(a);files.push({name:qrName(a),data:new Uint8Array(await b.arrayBuffer())})}return XLSX.zip(files,'application/zip')}
function printDlg(){document.body.classList.add('pd');window.print();setTimeout(()=>document.body.classList.remove('pd'),600)}
async function openQR(a,fresh){
 await preloadPhotos([a]);const c=qrFor(a,720);
 dlg().innerHTML=`<div class="dl" id="qrd"><h3>🔳 باركود ${esc(a.tag)}</h3>${fresh?'<div class="note">تم حفظ الحيوان ✔ وهاد باركوده (بيتولّد تلقائياً لكل حيوان).</div>':''}
 <img class="qrimg" alt="QR" src="${c.toDataURL('image/png')}">
 <small class="noprint">الباركود فيه رقم الحيوان بس. معلوماته الكاملة بتطلع لما تمسحه من التطبيق (زر «📷 مسح» بصفحة الحيوانات). ${a.photo?'':'أضف صورة الحيوان من «تعديل» وبتظهر بنص الباركود. '}</small>
 <div class="acts stk"><button class="btn" id="qs">📤 مشاركة</button><button class="btn gold" id="qd">⬇️ حفظ صورة</button><button class="btn ghost" id="qp">🖨 طباعة</button><button class="btn ghost" id="qc">إغلاق</button></div></div>`;
 $('#qc',dlg()).onclick=()=>dlg().close();$('#qp',dlg()).onclick=printDlg;
 $('#qd',dlg()).onclick=async()=>downloadBlob(await qrBlob(a),qrName(a));
 $('#qs',dlg()).onclick=async()=>{const b=await qrBlob(a);const f=new File([b],qrName(a),{type:'image/png'});const r=await shareFiles([f],'باركود '+a.tag);if(r===false){downloadBlob(b,qrName(a));toast('المشاركة غير متاحة هون، انحفظت الصورة')}};
 showDlg()}
async function openQRSheet(){
 const st=openQRSheet.st||(openQRSheet.st={f:'in',sel:null});
 const list=D.animals.filter(a=>st.f==='all'||(st.f==='sold'?isSold(a):!isSold(a))).sort(byNo);
 await preloadPhotos(list);
 if(!st.sel)st.sel=new Set(list.filter(a=>!a.qrPrinted).map(a=>a.tag));
 const vis=new Set(list.map(a=>a.tag));st.sel=new Set([...st.sel].filter(t=>vis.has(t)));
 dlg().innerHTML=`<div class="dl" id="qrd"><h3>🔳 باركودات الحيوانات (${list.length})</h3>
 <div class="seg noprint">${[['in','الحالية'],['sold','المباعة'],['all','الكل']].map(([v,l])=>`<button type="button" data-f="${v}" class="${st.f===v?'on':''}">${l}</button>`).join('')}</div>
 <div class="selbar noprint" style="position:static"><b id="qn"></b><button type="button" class="btn sm" id="qa">☑️ الكل</button><button type="button" class="btn sm gold" id="qu">🆕 غير المطبوعة</button><button type="button" class="btn ghost sm" id="qx">إلغاء التحديد</button></div>
 <small class="noprint">اضغط على الباركود لتحديده. بعد الطباعة أو المشاركة بيتعلّم «✔ مطبوع» (وبتقدر ترجّعه بزر «إزالة علامة مطبوع» أو بزر ⟲ تراجع).</small>
 <div class="qrg">${list.map(a=>`<div class="qrc ${st.sel.has(a.tag)?'on':''}" data-tag="${esc(a.tag)}"><img alt="${esc(a.tag)}" src="${qrFor(a,420).toDataURL('image/png')}"><span class="pb">${a.qrPrinted?'✔ مطبوع':'🆕 جديد'}</span></div>`).join('')||'<p class="empty">ما في حيوانات بهالقسم</p>'}</div>
 <div class="acts stk"><button class="btn" id="qp">🖨 طباعة المحدد</button><button class="btn gold" id="qsa">📤 مشاركة المحدد</button><button class="btn ghost" id="qzp">🗜 ZIP</button><button class="btn ghost" id="qun">↩️ إزالة علامة مطبوع</button><button class="btn ghost" id="qc">إغلاق</button></div></div>`;
 const d=dlg(),selList=()=>list.filter(a=>st.sel.has(a.tag)),cnt=()=>{$('#qn',d).textContent='المحدد: '+st.sel.size+' من '+list.length;$('#qp',d).textContent='🖨 طباعة ('+st.sel.size+')';$('#qsa',d).textContent='📤 مشاركة ('+st.sel.size+')'};
 const paint=()=>{d.querySelectorAll('.qrc').forEach(c=>c.classList.toggle('on',st.sel.has(c.dataset.tag)));cnt()};cnt();
 d.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{st.f=b.dataset.f;st.sel=null;openQRSheet()});
 d.querySelectorAll('.qrc').forEach(c=>c.onclick=()=>{const t=c.dataset.tag;st.sel.has(t)?st.sel.delete(t):st.sel.add(t);paint()});
 $('#qa',d).onclick=()=>{list.forEach(a=>st.sel.add(a.tag));paint()};
 $('#qu',d).onclick=()=>{st.sel=new Set(list.filter(a=>!a.qrPrinted).map(a=>a.tag));paint()};
 $('#qx',d).onclick=()=>{st.sel.clear();paint()};
 $('#qc',d).onclick=()=>d.close();
 const setMark=async v=>{for(const a of selList()){const o=await req(tx('animals').get(a.id));if(v)o.qrPrinted=today();else delete o.qrPrinted;await dbPut('animals',o)}D.animals=await dbAll('animals');st.sel=new Set();openQRSheet()};
 $('#qp',d).onclick=()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');printDlg();setTimeout(()=>{if(confirm('هل انطبعت الباركودات المحددة؟ (بعلّمها «مطبوع»، وبتقدر ترجّع)'))setMark(true)},900)};
 $('#qun',d).onclick=()=>{if(!st.sel.size)return toast('حدد الباركودات اللي بدك تشيل منها علامة «مطبوع»');setMark(false)};
 $('#qzp',d).onclick=async()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');toast('جارٍ التجهيز…');downloadBlob(await zipQR(selList()),'barcodes-'+today()+'.zip');toast('انحفظ ملف ZIP ✔')};
 $('#qsa',d).onclick=async()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');const sl=selList();
  const blobs=await Promise.all(sl.map(qrBlob)),files=sl.map((a,i)=>new File([blobs[i]],qrName(a),{type:'image/png'}));
  let r=false;for(let i=0;i<files.length;i+=30){r=await shareFiles(files.slice(i,i+30),'باركودات المزرعة');if(r!=='ok')break}
  if(r==='ok'){setMark(true)}else if(r===false){if(confirm('المشاركة المباشرة مو متاحة على هالجهاز/المتصفح. تحفظهم كملف ZIP؟'))$('#qzp',d).click()}};
 showDlg();
 (async()=>{for(const a of list){if(!d.open)return;await qrBlob(a);await new Promise(r=>setTimeout(r,0))}})()}

function openHelp(){
 dlg().innerHTML=`<div class="dl"><h3>ℹ️ مساعدة وتواصل</h3>
 <div class="note"><b>إدارة مزرعة</b> — العجول والأبقار<br><small>الإصدار ${APPV} · تطوير: م. علي إسماعيل شريدة</small></div>
 <p>لأي استفسار أو مشكلة أو اقتراح، تواصل معي:</p>
 <div class="hl"><a class="btn" href="https://wa.me/963937095736" target="_blank" rel="noopener">💬 واتساب: +963 937 095 736</a>
 <a class="btn ghost" href="mailto:sharedaa4@gmail.com">✉️ sharedaa4@gmail.com</a>
 <a class="btn ghost" href="https://www.facebook.com/share/1NFx4UyzeK/" target="_blank" rel="noopener">📘 صفحتي على فيسبوك</a></div>
 <h4>نصائح سريعة</h4><ul class="tips"><li>خذ <b>نسخة احتياطية</b> من الإعدادات بشكل دوري، وخزّنها خارج الجهاز.</li><li>بياناتك محفوظة على جهازك ويشتغل التطبيق <b>بدون إنترنت</b>.</li><li>لتثبيته: افتح الرابط بـ Chrome ثم ⋮ ← «تثبيت التطبيق».</li><li>الباركود: من صفحة «عجول وبقر» ← «🔳 QR».</li></ul>
 <div class="acts stk"><button class="btn ghost" id="hc">إغلاق</button></div></div>`;
 $('#hc',dlg()).onclick=()=>dlg().close();showDlg()}

/* ===== مسح باركود ===== */
let scanStream=null;
function stopScan(){if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}}
async function openScan(){
 dlg().innerHTML=`<div class="dl"><h3>📷 مسح باركود حيوان</h3><div id="scmsg" class="note">...</div><video id="scv" playsinline muted style="width:100%;border-radius:12px;background:#000;display:none"></video>
 <div class="f"><label>أو اكتب رقم الحيوان (مثلاً 16 أو E116)</label><input id="scn" autocomplete="off"></div>
 <div class="acts stk"><button class="btn" id="scg">🔍 فتح</button><button class="btn ghost" id="scc">إغلاق</button></div></div>`;
 const find=txt=>{const m=String(txt).match(/^FARM:(.+)$/);const t=(m?m[1]:String(txt)).trim();return D.animals.find(a=>a.tag===t)||D.animals.find(a=>String(noOf(a))===t)||D.animals.find(a=>a.tag.toLowerCase()===t.toLowerCase())};
 const go=a=>{stopScan();openAnimal(a)};
 $('#scc',dlg()).onclick=()=>dlg().close();
 $('#scg',dlg()).onclick=()=>{const a=find($('#scn',dlg()).value);a?go(a):toast('ما لقيت هالرقم')};
 $('#scn',dlg()).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#scg',dlg()).click()}};
 dlg().addEventListener('close',stopScan,{once:true});
 showDlg();const msg=$('#scmsg',dlg());
 if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent='مسح الكاميرا بيشتغل لما التطبيق يكون على رابط HTTPS (بعد الرفع على GitHub Pages). هلق اكتب الرقم.';return}
 if(!('BarcodeDetector' in window)){msg.textContent='هالمتصفح ما بيدعم قراءة الباركود. استعمل Chrome على الموبايل، أو اكتب الرقم.';return}
 try{const det=new BarcodeDetector({formats:['qr_code']});scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  const v=$('#scv',dlg());v.srcObject=scanStream;v.style.display='block';await v.play();msg.textContent='وجّه الكاميرا عالباركود';
  const tick=async()=>{if(!scanStream)return;try{const r=await det.detect(v);if(r.length){const a=find(r[0].rawValue);if(a)return go(a);msg.textContent='باركود غير معروف: '+r[0].rawValue}}catch(e){}setTimeout(tick,300)};tick()}
 catch(e){msg.textContent='ما قدرت أفتح الكاميرا. تأكد إنك سمحت للتطبيق باستعمال الكاميرا.'}}

/* ===== تصدير Excel ===== */
function exportRows(k,extraCols){const E=ENT[k];const F=E.fields.filter(f=>f.k!=='docFee');
 const head=F.map(f=>f.l).concat((extraCols||[]).map(c=>c[0]));
 const items=D[k].slice().sort((a,b)=>k==='animals'?byNo(a,b):(a.date||a.buyDate||'').localeCompare(b.date||b.buyDate||''));
 return [head].concat(items.map(o=>F.map(f=>{const v=(f.k==='no'&&k==='animals')?noOf(o):o[f.k];return v===undefined?'':v}).concat((extraCols||[]).map(c=>c[1](o)))))}
function exportXlsx(){
 const rnd=v=>Math.round(num(v)*100)/100;
 const M=pharmData(),ph=[['الصيدلية','المكان','الهاتف','نقدي $','دين $','دفعات $','المتبقي عليّ $','الإجمالي $']].concat(Object.values(M).map(o=>[o.name,o.loc,o.phone,rnd(o.cash),rnd(o.debt),rnd(o.paid),rnd(o.owed),rnd(o.total)]));
 const sup=supplierBalances(),sp=[['المورد','الرصيد $ (موجب = عليّ)']].concat(Object.keys(sup).map(s=>[s,rnd(sup[s])]));
 const sheets=[
  {name:'الحيوانات',rows:exportRows('animals',[['سعر الشراء $',a=>rnd(buyUSD(a))],['سعر البيع $',a=>isSold(a)?rnd(saleUSD(a)):''],['آخر وزن كغ',a=>{const w=lastW(a);return w?w.w:''}],['زيادة يومية كغ',a=>{const g=adg(a);return g===null?'':rnd(g)}],['تكلفة العلاجات $',a=>rnd(treatUSDa(a))],['ربح قبل العلف $',a=>{const p=profitBeforeFeed(a);return p===null?'':rnd(p)}]])},
  {name:'الأوزان',rows:exportRows('weights')},
  {name:'العلاجات',rows:exportRows('treatments',[['سعر الصرف يوم الدفع',t=>t.payRate||''],['المدفوع بالليرة',t=>t.paySYP||'']])},
  {name:'الصيدليات',rows:ph},
  {name:'العلف',rows:exportRows('feed')},
  {name:'الموردين',rows:sp},
  {name:'أسعار الصرف',rows:exportRows('rates')}];
 const blob=XLSX.build(sheets);downloadBlob(blob,'farm-export-'+today()+'.xlsx');toast('تم تصدير ملف Excel ✔')}

/* ===== تشغيل ===== */
(async function(){
 try{await openDB();await loadAll()}catch(e){document.body.insertAdjacentHTML('afterbegin','<p class="note">تعذّر فتح قاعدة البيانات. جرّب متصفح آخر.</p>')}
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 $('#btnSettings').onclick=()=>openSettings(false);$('#btnUndo').onclick=doUndo;$('#btnBack').onclick=goBack;
 dlg().addEventListener('close',()=>{dlg().dataset.first='';if(popClosing){popClosing=false;syncBack();return}skipPop++;history.back();syncBack()});
 window.addEventListener('popstate',()=>{if(skipPop){skipPop--;return}if(dlg().open){popClosing=true;dlg().close();return}if(stack.length){tab=stack.pop();query='';render()}syncBack()});
 render();fabInit();fabUpdate();
 setTimeout(()=>$('#splash').classList.add('hide'),1500);
 if(!S.farmName)setTimeout(()=>openSettings(true),1700);
 setTimeout(spAuto,2500);
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
