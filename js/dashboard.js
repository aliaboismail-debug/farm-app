'use strict';
/* ===== حسابات لوحة القيادة (منفصلة عن الواجهة؛ ما بتغيّر أي قاعدة مالية) ===== */
function dashData(){
 const A=D.animals,inF=A.filter(a=>!isSold(a)),sold=A.filter(isSold);
 const buy=A.reduce((s,a)=>s+buyUSD(a),0);
 const trs=D.treatments.filter(t=>tKind(t)!=='دفعة على الحساب'),tr=trs.reduce((s,t)=>s+num(t.costUSD),0);
 const PH=Object.values(pharmData()),owedPh=PH.filter(p=>p.owed>0).reduce((s,p)=>s+p.owed,0);
 const fbuy=D.feed.filter(f=>f.kind==='شراء نقدي'||f.kind==='شراء دين'),feedT=fbuy.reduce((s,f)=>s+num(f.totalUSD),0);
 const owed=Object.values(supplierBalances()).filter(v=>v>0).reduce((s,v)=>s+v,0);
 const paid=PH.reduce((s,p)=>s+num(p.cash)+num(p.paid),0)+D.feed.filter(f=>f.kind==='شراء نقدي'||f.kind==='دفعة'||f.kind==='سلفة').reduce((s,f)=>s+num(f.totalUSD),0);
 const ad=inF.map(adg).filter(v=>v!==null),avgAdg=ad.length?ad.reduce((s,v)=>s+v,0)/ad.length:null;
 const pf=sold.reduce((s,a)=>s+(profitBeforeFeed(a)||0),0),dueSoon=dueAll();
 /* سلاسل شهرية للرسوم */
 const mk=d=>d&&String(d).length>=7?String(d).slice(0,7):null,B={},F={},T={},S2={};let neg=false;
 const add=(o,d,v)=>{const m=mk(d);if(m)o[m]=(o[m]||0)+v};
 A.forEach(a=>add(B,a.buyDate,buyUSD(a)));sold.forEach(a=>add(S2,a.saleDate,saleUSD(a)));
 fbuy.forEach(f=>add(F,f.date,num(f.totalUSD)));trs.forEach(t=>{const v=num(t.costUSD);if(v<0)neg=true;add(T,t.date,v)});
 const all=[...new Set([...Object.keys(B),...Object.keys(F),...Object.keys(T),...Object.keys(S2)])].sort(),months=[];
 if(all.length){let [y,m]=all[0].split('-').map(Number);const last=all[all.length-1];while(true){const k=y+'-'+String(m).padStart(2,'0');months.push(k);if(k>=last)break;m++;if(m>12){m=1;y++}}}
 const ms=months.slice(-12),cl=v=>Math.max(0,v||0);
 const eom=k=>{const [y,m]=k.split('-').map(Number),d=new Date(y,m,0),e=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return e>today()?today():e};
 return{inF,sold,buy,tr,owedPh,feedT,owed,paid,avgAdg,pf,dueSoon,total:buy+feedT+tr,debts:owed+owedPh,neg,
  months:ms,B:ms.map(k=>cl(B[k])),F:ms.map(k=>cl(F[k])),T:ms.map(k=>cl(T[k])),S:ms.map(k=>cl(S2[k])),cnt:ms.map(k=>A.filter(a=>present(a,eom(k))).length)}}
function home(){
 const A=D.animals,X=dashData(),late=ODL0().length,ODL=overdue();
 const K=(go,ico,val,lab,cls='')=>`<button type="button" class="kpi ${cls}" data-go="${go}"><span class="ki">${ic(ico,22)}</span><span class="kv">${ltr(val)}</span><span class="kl">${lab}</span></button>`;
 const rr=D.rates.slice().sort((a,b)=>a.date.localeCompare(b.date)).pop(),age=rr?dayDiff(today(),rr.date):null;
 const rateCard=`<div class="ratecard ${age!==null&&age>3?'old':''}" data-go="rates"><div class="ri">${ic('dollar',24)}</div><div><small>سعر الدولار اليوم (دمشق)</small><b>${ltr(syp(curRate()))}</b><small>${rr?(age>3?'آخر تحديث قبل '+age+' يوم — حدّثه':'آخر تحديث: '+fmtD(rr.date)+(rr.auto?' · تلقائي':' · يدوي')):'ما في سعر مسجّل'}</small></div><button class="btn gold sm" data-go="fetch" aria-label="تحديث السعر">${ic('refresh',18)} تحديث</button></div>`;
 const hero=`<section class="hero"><div class="hero-main"><div class="hero-num">${ltr(X.inF.length)}</div><div class="hero-lab">رأس في المزرعة<small>${X.sold.length?X.sold.length+' مباع':'ما في مبيعات بعد'}</small></div></div>
  <div class="hero-stats"><div><small>إجمالي المصاريف</small><b>${ltr(usd(X.total))}</b></div><div><small>الديون المستحقة</small><b>${ltr(usd(X.debts))}</b></div><div><small>المبالغ المدفوعة</small><b>${ltr(usd(X.paid))}</b></div></div></section>`;
 const legend=a=>'<div class="legend">'+a.map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')+'</div>';
 const CH=(t,sub,svg,lg)=>`<div class="chart"><h4>${t}</h4><div class="cs">${sub}</div>${svg}${lg||''}<div class="ctip" aria-live="polite"></div></div>`;
 const G='#1f5d3a',Y='#c9971c',N='#8d8a7d',L=X.months.map(monLbl),m2=v=>usd(v),hasM=X.months.length>0;
 let charts='';
 if(hasM){
  charts+=CH('تطور المصاريف','شهرياً بالدولار (شراء + علف + علاج)',barChart({title:'تطور المصاريف',labels:L,stack:true,fmt:m2,series:[{n:'شراء حيوانات',c:G,v:X.B},{n:'علف',c:Y,v:X.F},{n:'علاجات',c:N,v:X.T}]}),legend([[G,'شراء حيوانات'],[Y,'علف'],[N,'علاجات']])+(X.neg?'<div class="cs">ملاحظة: سجلات علاج سالبة تم تجاهلها بالرسم.</div>':''));
  if(X.F.some(v=>v>0))charts+=CH('مشتريات الأعلاف','شهرياً بالدولار',barChart({title:'مشتريات الأعلاف',labels:L,fmt:m2,series:[{n:'علف',c:Y,v:X.F}]}));
  if(X.cnt.some(v=>v>0))charts+=CH('تطور أعداد الحيوانات','عدد الرؤوس بنهاية كل شهر',lineChart({title:'أعداد الحيوانات',labels:L,values:X.cnt,unit:'رأس'}));
  if(X.S.some(v=>v>0))charts+=CH('المبيعات مقابل المشتريات','شهرياً بالدولار',barChart({title:'المبيعات مقابل المشتريات',labels:L,fmt:m2,series:[{n:'مشتريات',c:G,v:X.B},{n:'مبيعات',c:Y,v:X.S}]}),legend([[G,'مشتريات'],[Y,'مبيعات']]))}
 $('#view').innerHTML=`<h2>لوحة القيادة</h2>${hero}${rateCard}${ODL.length?`<div class="alert" data-go="alerts">${ic('alert',26)}<div><b>${ODL.length} جرعة / دواء متأخر عن موعده</b><small>اضغط لعرض التفاصيل</small></div></div>`:''}
 <div class="sec">الحيوانات</div><div class="kgrid">
 ${K('animals','cow',X.inF.length,'في المزرعة')}${K('animals','check',X.sold.length,'المباعة','gold')}
 ${K('weights','trend',X.avgAdg===null?'—':sgn(X.avgAdg)+' كغ','متوسط الزيادة اليومية')}${K('animals','wallet',X.sold.length?usd(X.pf):'—','ربح المباع قبل العلف','gold')}</div>
 <div class="sec">المصاريف</div><div class="kgrid">
 ${K('animals','wallet',usd(X.total),'إجمالي المصاريف (شراء + علف + علاج)','gold')}${K('animals','tag',usd(X.buy),'قيمة الشراء','gold')}
 ${K('feed','wheat',usd(X.feedT),'مشتريات العلف','gold')}${K('treatments','flask',usd(X.tr),'العلاجات (نقد + دين)','gold')}</div>
 <div class="sec">الديون والمدفوعات</div><div class="kgrid">
 ${K('feed','wallet',usd(X.debts),'إجمالي الديون','red')}${K('feed','wheat',usd(X.owed),'عليّ للموردين','red')}
 ${K('treatments','flask',usd(X.owedPh),'عليّ للصيدليات','red')}${K('feed','check',usd(X.paid),'المبالغ المدفوعة (نقد + دفعات)','grey')}</div>
 <div class="sec">التنبيهات</div><div class="kgrid">
 ${K('alerts','bell',X.dueSoon.filter(t=>t.late<=0&&t.late>=-14).length,'جرعات خلال 14 يوم','gold')}${K('alerts','alert',late,'جرعات متأخرة','red')}</div>
 ${charts?`<div class="sec">الرسوم البيانية</div><div class="charts">${charts}</div>`:''}
 <div class="helpcard" data-go="help">${ic('info',22)}<span>مساعدة وتواصل مع المطوّر</span></div>
 ${A.length?'':'<p class="empty">ابدأ بإضافة أول حيوان من تبويب «عجول وبقر»</p>'}`;
 $('#view').onclick=e=>{const tp=e.target.closest('[data-tip]');if(tp){const b=tp.closest('.chart');if(b)b.querySelector('.ctip').textContent=tp.dataset.tip;return}
  const c=e.target.closest('[data-go]');if(!c)return;const g=c.dataset.go;if(g==='rates')return openRates();if(g==='fetch')return openFetchRate();if(g==='help')return openHelp();if(g==='alerts')return openAlerts();nav(g)}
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

