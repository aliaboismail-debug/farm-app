/* قوائم السجلات: بحث، فلترة، تحديد جماعي */
import {dbAll,dbDel,dbPut,req,tx} from '../data/db.js';
import {FACC,TACC,feedGroups,negRows,pharmCalc,pharmGroups,supplierBalances,tKind} from '../domain/accounts.js';
import {adg,buyUSD,byNo,isSold,lastW,noOf,withdrawInfo} from '../domain/animals.js';
import {overdue} from '../domain/dashboard.js';
import {ENT} from '../domain/entities.js';
import {esc,fmtD,num,sgn,syp,today,usd} from '../domain/format.js';
import {badBuyRates} from '../domain/rates.js';
import {D,S,V,sel} from '../state.js';
import {$,toast} from '../ui/dom.js';
import {render} from '../ui/shell.js';
import {openAnimal} from './animal.js';
import {openBulk,openForm} from './forms.js';
import {openQRSheet,openScan} from './qr.js';
import {openFeedPay,openFeedStmt,openPay,openPharm} from './statements.js';
const clip=o=>o.att&&o.att.length?` <span class="tag sold">📎${o.att.length}</span>`:'';
function rowHTML(k,o){
 if(k==='animals'){const w=lastW(o),g=adg(o);return `<div class="main"><b>${noOf(o)!==null?'<span class="no">#'+noOf(o)+'</span> ':''}${esc(o.tag)} ${esc(o.type||'')} <span class="tag ${isSold(o)?'sold':''}">${isSold(o)?'مباع':'في المزرعة'}</span></b><small>${esc(o.breed||'')} ${w?'· آخر وزن '+w.w+' كغ':''} ${g!==null?'· زيادة '+sgn(g)+' كغ/يوم':''}${(()=>{const wi=withdrawInfo(o);return wi&&wi.until>today()&&!isSold(o)?' <span class="tag late">🔒 سحب لـ '+fmtD(wi.until)+'</span>':''})()}</small></div>${o.photo?`<img class="th" data-tag="${esc(o.tag)}" src="${o.photo}" alt="" loading="lazy">`:''}`}
 if(k==='weights')return `<div class="main"><b>${esc(o.tag)} — ${num(o.weight)} كغ${clip(o)}</b><small>${fmtD(o.date)}</small></div>`;
 if(k==='treatments'){const kd=tKind(o);return `<div class="main"><b>${kd==='دفعة على الحساب'?'💵 دفعة':esc(o.name)+' — '+esc(o.tag)} <span class="tag ${kd==='شراء دين'?'sold':''}">${esc(kd)}</span>${clip(o)}</b><small>${(()=>{const x=overdue().find(t=>t.id===o.id);return x?'<span class="tag late">⏰ متأخر '+x.late+' يوم</span> ':''})()}${fmtD(o.date)} · ${usd(o.costUSD)}${kd==='دفعة على الحساب'&&o.paySYP?' ('+syp(o.paySYP)+')':''} ${o.pharmacy?'· '+esc(o.pharmacy)+(o.pharmLoc?' ('+esc(o.pharmLoc)+')':''):''}${o.doctor?' · 👨‍⚕️ '+esc(o.doctor):''} ${o.nextDue?'· القادمة '+fmtD(o.nextDue):''}</small></div>`}
 if(k==='feed')return `<div class="main"><b>${esc(o.supplier)} — ${esc(o.kind)}${clip(o)}</b><small>${fmtD(o.date)} · ${usd(o.totalUSD)}${o.paySYP?' ('+syp(o.paySYP)+')':''} ${o.item?'· '+esc(o.item):''} ${o.kg?'· '+num(o.kg)+' كغ':''}</small></div>`;
 return `<div class="main"><b>${fmtD(o.date)}</b><small>${syp(o.rate)} مقابل 1$</small></div>`}
export function listView(k){
 if(V.selTab!==k){V.selTab=k;V.selMode=false;V.negOnly=false;sel.clear()}
 const E=ENT[k];let items=D[k].slice().sort((a,b)=>(b.date||b.buyDate||'').localeCompare(a.date||a.buyDate||'')||b.id-a.id);
 if(k==='animals')items=D.animals.filter(a=>V.aFilter==='all'||(V.aFilter==='sold'?isSold(a):!isSold(a))).sort(byNo);
 if(V.query)items=items.filter(o=>JSON.stringify(o).includes(V.query));
 if(V.negOnly&&(k==='treatments'||k==='feed')){const ids=new Set(negRows(k).map(r=>r.id));items=items.filter(o=>ids.has(o.id))}
 let extra='';
 if(k==='animals'){const fx=badBuyRates();if(fx.length)extra+=`<div class="note red">⚠️ <b>${fx.length}</b> حيوان سعر الصرف المسجّل يوم شرائهم هو السعر الافتراضي (${num(S.rate)}) وليس سعر يوم الشراء الحقيقي من جدول الأسعار. مثال: ${esc(fx[0].a.tag)} اشتريته ${fmtD(fx[0].a.buyDate)} وسعر الجدول ${fx[0].ri.rate}. <button class="btn sm" id="fxr">🛠 صحّحها من جدول الأسعار</button></div><br>`}
 if(k==='feed'){const b=supplierBalances();const ks=Object.keys(b);if(ks.length)extra='<div class="note"><b>حساب الموردين:</b> '+ks.map(s=>`${esc(s)}: ${b[s]>0?'عليّ '+usd(b[s]):b[s]<0?'لي عنده '+usd(-b[s]):'مسدد'}`).join(' · ')+'</div><br>'}

 if(k==='treatments'||k==='feed'){const ng=negRows(k);
  if(ng.length)extra+=`<div class="note red">⚠️ في <b>${ng.length}</b> سجل بمبلغ <b>سالب</b> (غالباً صار بالغلط من عجلة الماوس وإنت كاتب بخانة رقم). <button class="btn sm" id="ngv">${V.negOnly?'إظهار الكل':'عرض السالبة وتصحيحها'}</button> <button class="btn ghost sm" id="ngabs">اجعلها موجبة</button></div><br>`;
  const gs=Object.values((k==='feed'?feedGroups:pharmGroups)()).map(g=>g.rows);
  if(gs.length){const R=pharmCalc(gs,'last','',k==='feed'?FACC:TACC);
   if(R.debtUSD>0||R.paidUSD>0)extra+=`<div class="note">${k==='feed'?'':'<b>حساب الصيدليات:</b> '+(R.owedUSD>0.005?'عليّ '+usd(R.owedUSD)+' ≈ '+syp(R.owedSYP):R.owedUSD<-0.005?'لي عندهم '+usd(-R.owedUSD):'مسدد')+' · '}الدين مقابل النقد: <b>${R.diffSYP>0.5?'كلّفني زيادة '+syp(R.diffSYP):R.diffSYP<-0.5?'وفّر عليّ '+syp(-R.diffSYP):'ما في فرق'}</b> <button class="btn sm" id="stmb">📄 الكشف والمقارنة</button></div><br>`}}
 const n=sel.size;
 const selBar=V.selMode?`<div class="selbar"><b>محدد: ${n} من ${items.length}</b><button class="btn sm" id="sa">☑️ تحديد الكل</button><button class="btn ghost sm" id="sn">إلغاء التحديد</button><button class="btn gold sm" id="sb" ${n?'':'disabled'}>✏️ تعديل (${n})</button><button class="btn red sm" id="sd" ${n?'':'disabled'}>🗑 حذف</button><button class="btn ghost sm" id="sx">✖ خروج</button></div>`:'';
 $('#view').innerHTML=`<h2>${E.icon} ${E.title}</h2>${extra}${k==='animals'?`<div class="seg">${[['in','الحالية ('+D.animals.filter(a=>!isSold(a)).length+')'],['sold','المباعة ('+D.animals.filter(isSold).length+')'],['all','الكل ('+D.animals.length+')']].map(([v,l])=>`<button type="button" data-af="${v}" class="${V.aFilter===v?'on':''}">${l}</button>`).join('')}</div>`:''}<div class="bar"><input id="q" name="farmsearch" autocomplete="off" placeholder="بحث..." value="${esc(V.query)}"><button class="btn gold" id="add">➕ إضافة</button>${k==='treatments'?'<button class="btn ghost" id="ph">🏥 كشف الصيدليات</button><button class="btn ghost" id="pay">💵 دفعة</button>':''}${k==='feed'?'<button class="btn ghost" id="fst">📄 كشف حساب</button><button class="btn ghost" id="fpay">💵 دفعة</button>':''}${k==='animals'?'<button class="btn ghost" id="qsh">🔳 QR</button><button class="btn ghost" id="qsc">📷 مسح</button>':''}${V.selMode?'':'<button class="btn ghost" id="st">☑️ تحديد</button>'}</div>${selBar}
 <div class="list">${items.map(o=>{const on=sel.has(String(o.id));return `<div class="row ${on?'sel':''}" data-id="${o.id}">${V.selMode?`<input type="checkbox" class="ck" ${on?'checked':''} tabindex="-1">`:''}${rowHTML(k,o)}${V.selMode?'':`<button class="btn ghost sm" data-e="${o.id}">✏️</button>`}</div>`}).join('')||'<p class="empty">ما في سجلات بعد</p>'}</div>`;
 $('#q').oninput=e=>{V.query=e.target.value;const p=e.target.selectionStart;listView(k);const q=$('#q');q.focus();q.setSelectionRange(p,p)};
 $('#add').onclick=()=>openForm(k);
 document.querySelectorAll('[data-af]').forEach(b=>b.onclick=()=>{V.aFilter=b.dataset.af;sel.clear();listView(k)});
 if($('#ph'))$('#ph').onclick=()=>openPharm();
 if($('#pay'))$('#pay').onclick=()=>openPay();
 if($('#fst'))$('#fst').onclick=()=>openFeedStmt();if($('#fpay'))$('#fpay').onclick=()=>openFeedPay();
 if($('#ngv'))$('#ngv').onclick=()=>{V.negOnly=!V.negOnly;listView(k)};if($('#ngabs'))$('#ngabs').onclick=async()=>{const ng=negRows(k);if(!confirm('تحويل '+ng.length+' سجل لقيمة موجبة (نفس الرقم بدون سالب)؟ راجع المبالغ بعدها.'))return;const K=k==='feed'?'totalUSD':'costUSD';for(const r of ng){r[K]=Math.abs(num(r[K]));await dbPut(k,r)}D[k]=await dbAll(k);V.negOnly=false;toast('تم');render()};if($('#stmb'))$('#stmb').onclick=()=>k==='feed'?openFeedStmt('*'):openPharm('*');
 if($('#fxr'))$('#fxr').onclick=async()=>{const fx=badBuyRates();const tot=fx.reduce((m,x)=>m+buyUSD(x.a),0),tot2=fx.reduce((m,x)=>m+(num(x.a.buyPriceSYP)/x.ri.rate||0),0);if(!confirm('بدّل سعر الصرف لـ '+fx.length+' حيوان بسعر يوم شرائهم من الجدول؟\nإجمالي قيمة الشراء: '+usd(tot)+' ← '+usd(tot2)+'\n(بتقدر ترجّع بزر ⟲ تراجع)'))return;for(const x of fx){const o=await req(tx('animals').get(x.a.id));o.buyRate=x.ri.rate;await dbPut('animals',o)}D.animals=await dbAll('animals');toast('تم تصحيح '+fx.length+' حيوان ✔');render()};
 if($('#qsh'))$('#qsh').onclick=()=>openQRSheet();if($('#qsc'))$('#qsc').onclick=()=>openScan();
 if($('#st'))$('#st').onclick=()=>{V.selMode=true;sel.clear();listView(k)};
 if(V.selMode){
  $('#sa').onclick=()=>{items.forEach(o=>sel.add(String(o.id)));listView(k)};
  $('#sn').onclick=()=>{sel.clear();listView(k)};
  $('#sx').onclick=()=>{V.selMode=false;sel.clear();listView(k)};
  $('#sb').onclick=()=>openBulk(k);
  $('#sd').onclick=async()=>{if(!sel.size)return;let cas=false;
   if(k==='animals'){const tg=new Set([...sel].map(id=>(D.animals.find(x=>String(x.id)===id)||{}).tag));const nw=D.weights.filter(w=>tg.has(w.tag)).length,nt=D.treatments.filter(t=>tg.has(t.tag)).length;
    if(!confirm('حذف '+sel.size+' حيوان نهائياً؟\n\nنصيحة: صدّر ملف Excel من الإعدادات قبل الحذف للاحتفاظ بالأرشيف.'))return;
    cas=(nw+nt>0)&&confirm('كمان احذف سجلاتها: '+nw+' وزنة و '+nt+' علاج؟\n\nموافق = احذفها كمان (بتنقص من التكاليف الإجمالية)\nإلغاء = خلّي الأوزان والعلاجات'); if(cas){for(const w of D.weights.filter(w=>tg.has(w.tag)))await dbDel('weights',w.id);for(const t of D.treatments.filter(t=>tg.has(t.tag)))await dbDel('treatments',t.id);D.weights=await dbAll('weights');D.treatments=await dbAll('treatments')}}
   else if(!confirm('حذف '+sel.size+' سجل نهائياً؟'))return;
   for(const id of [...sel]){const r=D[k].find(x=>String(x.id)===id);if(r)await dbDel(k,r.id)}
   D[k]=await dbAll(k);const c=sel.size;sel.clear();V.selMode=false;toast('تم حذف '+c);render()}}
 $('#view').onclick=e=>{const r=e.target.closest('.row');
  if(V.selMode){if(r&&r.dataset.id){const id=r.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);listView(k)}return}
  const b=e.target.closest('[data-e]');
  if(b)return openForm(k,D[k].find(x=>x.id==b.dataset.e));
  if(r&&k==='animals')return openAnimal(D.animals.find(x=>x.id==r.dataset.id))}}
