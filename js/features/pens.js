/* الحضائر: صفحة الحضائر، تفاصيل الحضيرة، وعمليات (نفوق، بيع، نقل، وزن، علف، علاج) */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {PEN_TYPES,feedDay,headsOn,logOf,medsOf,members,penById,penSummary,penTag,perHeadOn,salesOf,weightsOfPen} from '../domain/pens.js';
import {pharmGroups} from '../domain/accounts.js';
import {feedItems,itemPrice} from '../domain/mixes.js';
import {byNo,isSold,noOf} from '../domain/animals.js';
import {rateInfo} from '../domain/rates.js';
import {esc,farmName,fmtD,num,today,usd} from '../domain/format.js';
import {incUSD} from '../domain/incomes.js';
import {qrCanvas} from '../services/qr-render.js';
import {cvBlob,downloadBlob,shareFiles} from '../services/share.js';
import {D,S} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {fieldHTML,wireDt} from '../ui/fields.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';
const refresh=async()=>{D.pens=await dbAll('pens');D.treatments=await dbAll('treatments');D.incomes=await dbAll('incomes');D.animals=await dbAll('animals')};
const q1=(v,n)=>v===null||v===undefined||!isFinite(v)?'—':(Math.round(num(v)*Math.pow(10,n||1))/Math.pow(10,n||1)).toLocaleString('en-US');
const n0=v=>Math.round(num(v)).toLocaleString('en-US');
const uid=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const modeTxt=p=>p.mode==='tagged'?'بوسم':'بالعدد';
function ask(title,body,onOk,back){
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${title}</h3>${body}<div class="acts stk"><button class="btn" type="submit">${ic('save',18)} حفظ</button><button class="btn ghost" type="button" id="xc">إلغاء</button></div></form>`;
 const f=$('form',dlg());wireDt(f);$('#xc',dlg()).onclick=back;f.onsubmit=async e=>{e.preventDefault();if(f.date&&!f.date.value)return toast('تاريخ غير صالح — اكتب اليوم والشهر والسنة',f.querySelector('.dt'));await onOk(f)};showDlg();return f}
const dt=(v)=>fieldHTML({k:'date',l:'التاريخ',t:'date',req:1},v||today(),'pens');
const fld=(l,name,v,extra)=>`<div class="f"><label>${l}</label><input name="${name}" autocomplete="off" value="${esc(v??'')}" ${extra||''}></div>`;
const num_=(l,name,v,extra)=>fld(l,name,v,'type="number" min="0" step="any" inputmode="decimal" '+(extra||''));
/* ===== الصفحة ===== */
export function pensView(){
 const L=D.pens.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar')),Ss=L.map(p=>penSummary(p));
 const th=Ss.reduce((s,x)=>s+x.heads,0),tc=Ss.reduce((s,x)=>s+x.cost,0);
 $('#view').innerHTML=`<h2 class="ph">${ic('building',26)}الحضائر</h2>
 <div class="kpis k2"><div class="kpi"><small>عدد الحضائر</small><b>${L.length}</b></div><div class="kpi"><small>إجمالي الرؤوس</small><b>${th}</b></div><div class="kpi"><small>تكلفة الحضائر ($)</small><b>${usd(tc)}</b></div><div class="kpi"><small>متوسط تكلفة الرأس</small><b>${th>0?usd(tc/th):'—'}</b></div></div>
 <button class="btn" id="pnew" type="button">${ic('plus',18)} حضيرة جديدة</button>
 <div class="list">${L.length?L.map((p,i)=>{const x=Ss[i];return `<div class="row" data-pen="${p.id}"><div class="ico">${ic('building',20)}</div><div class="main"><b>${esc(p.name)}</b> <span class="pill">${esc(p.type||'')}</span> <span class="pill">${modeTxt(p)}</span><div class="meta">${x.heads} رأس · تكلفة الرأس ${usd(x.perHead)}${x.avgW!==null?' · متوسط الوزن '+q1(x.avgW)+' كغ':''}</div></div><div class="side"><b>${usd(x.cost)}</b><small>تكلفة</small></div></div>`}).join(''):'<div class="note">ما في حضائر بعد. اضغط «حضيرة جديدة».</div>'}</div>`;
 $('#pnew').onclick=()=>openPenForm();
 document.querySelectorAll('#view .row[data-pen]').forEach(r=>r.onclick=()=>openPen(+r.dataset.pen))}
/* ===== نموذج حضيرة ===== */
export function openPenForm(id){
 const edit=id?penById(id):null,o=edit||{mode:'count',type:PEN_TYPES[0]};
 const f=ask(edit?'تعديل حضيرة':'حضيرة جديدة',`${fld('اسم أو رقم الحضيرة *','name',o.name||'','required')}
 <div class="f"><label>النوع</label><select name="type">${PEN_TYPES.map(t=>`<option ${t===o.type?'selected':''}>${t}</option>`).join('')}</select></div>
 <div class="f"><label>طريقة التسجيل</label><select name="mode" ${edit?'disabled':''}><option value="count" ${o.mode==='count'?'selected':''}>بالعدد فقط (دفعة بدون وسم لكل رأس)</option><option value="tagged" ${o.mode==='tagged'?'selected':''}>حيوانات بوسم (أرقامها مسجّلة)</option></select></div>
 <div id="cnt">${fieldHTML({k:'buyDate',l:'تاريخ شراء الدفعة',t:'date'},o.buyDate||today(),'pens')}${num_('عدد الرؤوس عند الشراء *','headStart',o.headStart)}${num_('سعر شراء الدفعة كاملة ($)','buyUSD',o.buyUSD)}${num_('الوزن الكلي للدفعة عند الشراء (كغ) — اختياري','buyKg',o.buyKg)}</div>
 <div class="f"><label>ملاحظات</label><textarea name="notes" rows="2">${esc(o.notes||'')}</textarea></div>`,
 async f=>{const name=f.name.value.trim();if(!name)return toast('اكتب اسم الحضيرة',f.name);
  if(D.pens.some(p=>p.name===name&&p.id!==o.id))return toast('في حضيرة بنفس الاسم',f.name);
  const mode=edit?o.mode:f.mode.value,rec={...o,name,type:f.type.value,mode,notes:f.notes.value.trim()};
  if(mode==='count'){if(!(num(f.headStart.value)>0))return toast('اكتب عدد الرؤوس',f.headStart);rec.buyDate=f.buyDate.value||'';rec.headStart=num(f.headStart.value);rec.buyUSD=num(f.buyUSD.value);rec.buyKg=num(f.buyKg.value);rec.log=o.log||[];rec.feeds=o.feeds||[]}
  const nid=await dbPut('pens',rec);await refresh();toast('انحفظت الحضيرة');render();openPen(edit?o.id:nid)},()=>edit?openPen(id):dlg().close());
 const sync=()=>{$('#cnt',dlg()).hidden=f.mode.value!=='count'};f.mode.onchange=sync;sync()}
/* ===== تفاصيل الحضيرة ===== */
export function openPen(id){
 const p=penById(id);if(!p)return toast('الحضيرة غير موجودة');
 const x=penSummary(p),t=p.mode==='tagged',M=members(p);
 const kp=(l,v)=>`<div class="kpi"><small>${l}</small><b>${v}</b></div>`;
 dlg().innerHTML=`<div class="dl" id="pdl"><h3>${ic('building',22)} ${esc(p.name)}</h3>
 <div class="meta">${esc(p.type||'')} · ${modeTxt(p)}${p.buyDate?' · شراء '+fmtD(p.buyDate):''}${p.notes?' · '+esc(p.notes):''}</div>
 <div class="kpis k2">${kp('الرؤوس الحالية',x.heads)}${kp('تكلفة الرأس',usd(x.perHead))}${kp('إجمالي التكلفة',usd(x.cost))}${kp('متوسط وزن الرأس',x.avgW!==null?q1(x.avgW)+' كغ':'—')}${kp('الوزن الكلي',x.totalW!==null?n0(x.totalW)+' كغ':'—')}${kp('الزيادة اليومية',x.adg!==null&&x.adg!==undefined?'+'+q1(x.adg,2)+' كغ':'—')}</div>
 <div class="sum"><div>الشراء: <b>${usd(x.buy)}</b></div><div>العلف: <b>${usd(x.feed)}</b> (${n0(x.feedKg)} كغ)</div><div>العلاجات: <b>${usd(x.med)}</b></div>
 ${x.sold.n||x.dead.n||(x.moved&&x.moved.n)?`<div class="meta">${x.sold.n?'مباع '+x.sold.n+' رأس (تكلفتها '+usd(x.sold.cost)+(x.sold.income?' · إيراد '+usd(x.sold.income)+' · '+(x.sold.income-x.sold.cost>=0?'ربح ':'خسارة ')+usd(Math.abs(x.sold.income-x.sold.cost)):'')+')':''}${x.dead.n?' · نافق '+x.dead.n+' (خسارة '+usd(x.dead.cost)+')':''}${x.moved&&x.moved.n?' · منقول '+x.moved.n:''}</div>`:''}</div>
 <div class="acts noprint" style="flex-wrap:wrap">${t?`<button class="btn" id="p_add">${ic('plus',18)} إضافة حيوانات</button><button class="btn" id="p_mv">${ic('refresh',18)} نقل حيوانات لحضيرة</button>`:`<button class="btn" id="p_w">${ic('scale',18)} وزن</button><button class="btn" id="p_f">${ic('wheat',18)} علف</button><button class="btn" id="p_sell">${ic('dollar',18)} بيع</button><button class="btn" id="p_dead">${ic('alert',18)} نفوق</button><button class="btn" id="p_mv">${ic('refresh',18)} نقل / استلام</button>`}<button class="btn" id="p_med">${ic('syringe',18)} علاج</button><button class="btn ghost" id="p_qr">QR</button><button class="btn ghost" id="p_ed">${ic('edit',18)} تعديل</button><button class="btn ghost" id="pcl">إغلاق</button></div>
 ${t?`<h4>الحيوانات (${M.length})</h4><div class="list">${M.sort(byNo).map(a=>`<div class="row" data-a="${esc(a.tag)}"><div class="main"><b>${esc(a.tag)}</b>${isSold(a)?' <span class="pill">'+(a.dead?'نافق':'مباع')+'</span>':''}<div class="meta">${esc(a.breed||'')}</div></div></div>`).join('')||'<div class="note">ما في حيوانات. اضغط «إضافة حيوانات».</div>'}</div>`:eventsHTML(p)}
 ${medsOf(p).length?`<h4>علاجات الحضيرة</h4><div class="list">${medsOf(p).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(m=>`<div class="row" data-med="${m.id}"><div class="main"><b>${esc(m.name||'علاج')}</b><div class="meta">${fmtD(m.date)} · ${esc(m.kind)}${m.pharmacy?' · '+esc(m.pharmacy):''}${m.perHead?' · '+usd(m.perHead)+' للرأس × '+m.heads:''}</div></div><div class="side"><b>${usd(m.costUSD)}</b></div></div>`).join('')}</div>`:''}
 <div class="acts noprint"><button class="btn red" id="p_del">${ic('trash',18)} حذف الحضيرة</button></div></div>`;
 const d=dlg(),go=()=>openPen(id);
 $('#pcl',d).onclick=()=>d.close();$('#p_ed',d).onclick=()=>openPenForm(id);$('#p_qr',d).onclick=()=>penQR(p);$('#p_med',d).onclick=()=>penMed(p);
 if(t){$('#p_add',d).onclick=()=>addMembers(p);$('#p_mv',d).onclick=()=>moveMembers(p);
  d.querySelectorAll('[data-a]').forEach(r=>r.onclick=async()=>{const a=D.animals.find(z=>z.tag===r.dataset.a);if(a){const m=await import('./animal.js');m.openAnimal(a)}})}
 else{$('#p_w',d).onclick=()=>penWeight(p);$('#p_f',d).onclick=()=>penFeed(p);$('#p_sell',d).onclick=()=>penSell(p);$('#p_dead',d).onclick=()=>penDead(p);$('#p_mv',d).onclick=()=>penMove(p);
  d.querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>delEvent(p,+b.dataset.ev))}
 d.querySelectorAll('[data-med]').forEach(r=>r.onclick=()=>delMed(p,+r.dataset.med));
 $('#p_del',d).onclick=async()=>{if(medsOf(p).length||salesOf(p).length)return toast('احذف علاجات ومبيعات الحضيرة أول');
  if(!confirm('حذف الحضيرة «'+p.name+'»؟'+(t?' الحيوانات بتضل بالمزرعة بدون حضيرة.':' بتنحذف كل أحداثها.')))return;
  for(const a of members(p)){delete a.pen;await dbPut('animals',a)}await dbDel('pens',p.id);await refresh();toast('انحذفت الحضيرة');render();d.close()};
 showDlg()}
function eventsHTML(p){
 const E=logOf(p).slice().reverse(),F=(p.feeds||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
 const fd=feedDay(p,today());
 return `<h4>العلف</h4>${F.length?`<div class="note">اليوم: ${q1(fd.kg)} كغ للحضيرة (${q1(fd.perHeadKg,2)} كغ للرأس) · ${usd(fd.usd)}</div>`:'<div class="note">ما سجّلت علف للحضيرة. زر «علف».</div>'}<div class="list">${F.map(f=>`<div class="row" data-ev="${f.uid}"><div class="main"><b>${fmtD(f.date)}</b><div class="meta">للرأس باليوم: ${(f.parts||[]).map(z=>esc(z.item)+' '+z.kg+' كغ').join(' + ')}</div></div></div>`).join('')}</div>
 <h4>الأحداث</h4><div class="list">${E.length?E.map(e=>`<div class="row" data-ev="${e.uid}"><div class="main"><b>${esc(e.type)}</b> · ${fmtD(e.date)}<div class="meta">${e.n?e.n+' رأس':''}${e.kg?' · '+n0(e.kg)+' كغ':''}${e.usd?' · '+usd(e.usd):''}${e.buyer?' · '+esc(e.buyer):''}${e.to?' · إلى '+esc(e.to):''}${e.from?' · من '+esc(e.from):''}${e.note?' · '+esc(e.note):''}</div></div></div>`).join(''):'<div class="note">ما في أحداث.</div>'}</div>`}
async function save(p,fn){const r=penById(p.id)||p;fn(r);r.log=r.log||[];await dbPut('pens',r);await refresh();render()}
/* ===== أحداث حضيرة بالعدد ===== */
function penWeight(p){
 ask('وزن الحضيرة',`${dt()}<div class="f"><label>نوع الوزن</label><select name="wt"><option value="عينة">وزن عينة (عدد من الرؤوس)</option><option value="كلي">وزن كلي لكل الحضيرة</option></select></div>
 <div id="wn">${num_('عدد رؤوس العينة','n','')}</div>${num_('الوزن (كغ) — مجموع وزن العينة أو الوزن الكلي','kg','')}<div class="note" id="wsum"></div>`,
 async f=>{const ty=f.wt.value,kg=num(f.kg.value),n=num(f.n.value);if(!(kg>0))return toast('اكتب الوزن',f.kg);if(ty==='عينة'&&!(n>0))return toast('اكتب عدد رؤوس العينة',f.n);
  if(ty==='عينة'&&n>headsOn(p,f.date.value))return toast('عدد العينة أكبر من رؤوس الحضيرة',f.n);
  await save(p,r=>{r.log=r.log||[];r.log.push({uid:uid(),date:f.date.value,type:ty==='عينة'?'وزن عينة':'وزن كلي',n:ty==='عينة'?n:0,kg})});toast('انسجّل الوزن');openPen(p.id)},()=>openPen(p.id));
 const f=$('form',dlg()),up=()=>{$('#wn',dlg()).hidden=f.wt.value!=='عينة';const kg=num(f.kg.value),n=num(f.n.value),h=headsOn(p,f.date.value||today());$('#wsum').textContent=f.wt.value==='عينة'?(kg>0&&n>0?'متوسط وزن الرأس: '+q1(kg/n)+' كغ':''):(kg>0&&h>0?'متوسط وزن الرأس ('+h+' رأس): '+q1(kg/h)+' كغ':'')};
 f.wt.onchange=up;f.kg.oninput=f.n.oninput=up;up()}
function penFeed(p){
 const items=feedItems(),cur=(p.feeds||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0],pr=cur?cur.parts:[];
 const row=(i,it,kg)=>`<div class="f2 pr"><div class="f"><label>المادة ${i+1}</label><input name="it${i}" list="pitems" autocomplete="off" value="${esc(it||'')}"></div>${num_('كغ للرأس باليوم','kg'+i,kg||'')}</div>`;
 ask('علف الحضيرة',`<div class="note">اكتب كمية العلف <b>للرأس الواحد باليوم</b>. التطبيق بيضرب بعدد الرؤوس كل يوم وبيحسب التكلفة بسعر المستودع. بيضل ساري لحد توزيع جديد.</div>${dt()}<datalist id="pitems">${items.map(i=>`<option value="${esc(i)}">`).join('')}</datalist>${[0,1,2,3].map(i=>row(i,pr[i]&&pr[i].item,pr[i]&&pr[i].kg)).join('')}<div class="note" id="fsum"></div>`,
 async f=>{const parts=[0,1,2,3].map(i=>({item:f['it'+i].value.trim(),kg:num(f['kg'+i].value)})).filter(z=>z.item&&z.kg>0);if(!parts.length)return toast('اكتب مادة وكمية وحدة على الأقل',f.it0);
  const bad=parts.find(z=>!(itemPrice(z.item,f.date.value)>0));if(bad&&!confirm('«'+bad.item+'» ما إلها سعر مسجّل (التكلفة صفر). كمّل؟'))return;
  await save(p,r=>{r.feeds=(r.feeds||[]).filter(z=>z.date!==f.date.value);r.feeds.push({uid:uid(),date:f.date.value,parts})});toast('انسجّل علف الحضيرة');openPen(p.id)},()=>openPen(p.id));
 const f=$('form',dlg()),up=()=>{const h=headsOn(p,f.date.value||today());let kg=0,u=0;[0,1,2,3].forEach(i=>{const k=num(f['kg'+i].value),it=f['it'+i].value.trim();kg+=k;u+=k*(it?itemPrice(it,f.date.value||today()):0)});$('#fsum').innerHTML=h>0?'للحضيرة ('+h+' رأس): <b>'+q1(kg*h)+' كغ</b> باليوم · تكلفة اليوم <b>'+usd(u*h)+'</b> ('+usd(u)+' للرأس)':'عدد الرؤوس صفر بهالتاريخ'};
 f.addEventListener('input',up);up()}
function penDead(p){
 ask('نفوق بالحضيرة',`${dt()}${num_('عدد النافق *','n','1')}${fld('السبب','note','')}<div class="note" id="dsum"></div>`,
 async f=>{const n=num(f.n.value);if(!(n>0))return toast('اكتب العدد',f.n);if(n>headsOn(p,f.date.value))return toast('العدد أكبر من رؤوس الحضيرة بهالتاريخ',f.n);
  await save(p,r=>{r.log.push({uid:uid(),date:f.date.value,type:'نفوق',n,note:f.note.value.trim()})});toast('انسجّل النفوق');openPen(p.id)},()=>openPen(p.id));
 const f=$('form',dlg()),up=()=>{const n=num(f.n.value),per=perHeadOn(p,f.date.value||today());$('#dsum').innerHTML=n>0?'خسارة تقديرية: <b>'+usd(per*n)+'</b> ('+usd(per)+' للرأس)':''};f.n.oninput=up;f.date.addEventListener('change',up);up()}
function penSell(p){
 const ri=rateInfo(today());
 ask('بيع من الحضيرة',`${dt()}${num_('عدد الرؤوس المباعة *','n','')}${num_('الوزن الحي الإجمالي للمباع (كغ) *','kg','')}${num_('سعر الكيلو (ل.س) *','price','')}${num_('سعر الصرف (ل.س مقابل 1$) *','rate',ri&&ri.gap<=7?ri.rate:'')}${fld('اسم المشتري','buyer','')}
 <div class="f"><label>نوع البيع</label><select name="pay"><option value="cash">نقدي</option><option value="credit">مؤجل</option></select></div><div id="due" hidden>${fieldHTML({k:'dueDate',l:'تاريخ استلام المبلغ المتفق عليه',t:'date'},'','pens')}</div><div class="note" id="ssum"></div>`,
 async f=>{const n=num(f.n.value),kg=num(f.kg.value),pr=num(f.price.value),r=num(f.rate.value),cr=f.pay.value==='credit',due=cr?f.dueDate.value:'';
  if(!(n>0))return toast('اكتب عدد الرؤوس',f.n);if(n>headsOn(p,f.date.value))return toast('العدد أكبر من رؤوس الحضيرة بهالتاريخ',f.n);if(!(kg>0))return toast('اكتب الوزن',f.kg);if(!(pr>0))return toast('اكتب سعر الكيلو بالليرة',f.price);if(!(r>0))return toast('اكتب سعر الصرف',f.rate);
  if(cr){if(!due)return toast('اكتب تاريخ استلام المبلغ',f.querySelector('.dt[data-k=dueDate]'));if(due<f.date.value)return toast('تاريخ الاستلام أقدم من تاريخ البيع',f.querySelector('.dt[data-k=dueDate]'))}
  const pu=uid(),id=await dbPut('incomes',{type:'أخرى',date:f.date.value,unit:'كغ حيّ',qty:kg,price:pr,rate:r,buyer:f.buyer.value.trim(),payType:cr?'credit':'cash',dueDate:due,received:false,note:'بيع '+n+' رأس من الحضيرة «'+p.name+'»',pen:p.id,penEv:pu,att:[]});
  await save(p,rr=>{rr.log.push({uid:pu,date:f.date.value,type:'بيع',n,kg,usd:kg*pr/r,buyer:f.buyer.value.trim(),inc:id})});toast('انسجّل البيع');openPen(p.id)},()=>openPen(p.id));
 const f=$('form',dlg()),up=()=>{const n=num(f.n.value),kg=num(f.kg.value),pr=num(f.price.value),r=num(f.rate.value),per=perHeadOn(p,f.date.value||today());$('#due',dlg()).hidden=f.pay.value!=='credit';
  $('#ssum').innerHTML=(kg>0&&pr>0?'الإجمالي: <b>'+n0(kg*pr)+' ل.س</b>'+(r>0?' ≈ <b>'+usd(kg*pr/r)+'</b>':''):'')+(n>0?'<br>تكلفة المباع التقديرية: <b>'+usd(per*n)+'</b>'+(kg>0&&pr>0&&r>0?' · '+(kg*pr/r-per*n>=0?'ربح ':'خسارة ')+'<b>'+usd(Math.abs(kg*pr/r-per*n))+'</b>':''):'')};
 f.addEventListener('input',up);f.addEventListener('change',up);up()}
function penMove(p){
 const others=D.pens.filter(z=>z.id!==p.id&&z.mode==='count');
 ask('نقل / استلام رؤوس',`${dt()}<div class="f"><label>العملية</label><select name="dir"><option value="out">نقل رؤوس من هالحضيرة إلى حضيرة تانية</option><option value="in">استلام رؤوس من حضيرة تانية</option></select></div>
 <div class="f"><label>الحضيرة التانية (بالعدد)</label><select name="oth">${others.map(z=>`<option value="${z.id}">${esc(z.name)}</option>`).join('')}</select></div>${num_('عدد الرؤوس *','n','')}${num_('وزن الرؤوس المنقولة الإجمالي (كغ) — اختياري','kg','')}<div class="note" id="msum"></div>`,
 async f=>{if(!others.length)return toast('ما في حضيرة تانية بالعدد. أنشئ وحدة');const n=num(f.n.value),o=penById(+f.oth.value),out=f.dir.value==='out',src=out?p:o,dst=out?o:p,d=f.date.value;
  if(!(n>0))return toast('اكتب عدد الرؤوس',f.n);if(n>headsOn(src,d))return toast('العدد أكبر من رؤوس «'+src.name+'» بهالتاريخ',f.n);
  const per=perHeadOn(src,d),cost=per*n,kg=num(f.kg.value),u=uid();
  const a=penById(src.id),b=penById(dst.id);a.log=a.log||[];b.log=b.log||[];
  a.log.push({uid:u,date:d,type:'نقل خارج',n,usd:cost,kg,to:dst.name,toId:dst.id});b.log.push({uid:u+1,date:d,type:'استلام',n,usd:cost,kg,from:src.name,fromId:src.id});
  await dbPut('pens',a);await dbPut('pens',b);await refresh();render();toast('تم النقل');openPen(p.id)},()=>openPen(p.id));
 const f=$('form',dlg()),up=()=>{const n=num(f.n.value),o=penById(+f.oth.value),src=f.dir.value==='out'?p:o;$('#msum').innerHTML=n>0&&src?'تكلفة الرؤوس المنقولة (متوسط «'+src.name+'»): <b>'+usd(perHeadOn(src,f.date.value||today())*n)+'</b>':''};f.addEventListener('input',up);f.addEventListener('change',up);up()}
async function delEvent(p,uidv){
 const e=(p.log||[]).find(z=>z.uid===uidv),fe=(p.feeds||[]).find(z=>z.uid===uidv);
 if(!e&&!fe)return;if(!confirm('حذف هالسجل؟'+(e&&e.type==='بيع'?' (وبينحذف إيراد البيع المرتبط)':'')+(e&&(e.type==='نقل خارج'||e.type==='استلام')?' (وبينحذف الطرف التاني من النقل)':'')))return;
 if(fe){await save(p,r=>{r.feeds=r.feeds.filter(z=>z.uid!==uidv)});return openPen(p.id)}
 if(e.type==='بيع'&&e.inc)await dbDel('incomes',e.inc);
 if(e.type==='نقل خارج'||e.type==='استلام'){const oid=e.type==='نقل خارج'?e.toId:e.fromId,o=penById(oid);if(o){o.log=(o.log||[]).filter(z=>!((z.uid===uidv-1||z.uid===uidv+1)&&(z.type==='استلام'||z.type==='نقل خارج')&&z.n===e.n&&z.date===e.date));await dbPut('pens',o)}}
 await save(p,r=>{r.log=r.log.filter(z=>z.uid!==uidv)});toast('انحذف السجل');openPen(p.id)}
/* ===== علاج الحضيرة (بالنوعين) ===== */
function penMed(p){
 const G=pharmGroups(),names=Object.keys(G).filter(n=>n!=='(بدون اسم)').sort();
 ask('علاج للحضيرة',`${dt()}${fld('اسم العلاج / اللقاح *','name','','required')}<div class="f"><label>نوع الدفع</label><select name="kind"><option>شراء نقدي</option><option>شراء دين</option></select></div>
 <div class="f"><label>الصيدلية</label><input name="pharm" list="ppharm" autocomplete="off"><datalist id="ppharm">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>${fld('الدكتور (اختياري)','doctor','')}
 <div class="f"><label>طريقة الحساب</label><select name="how"><option value="tot">مبلغ إجمالي للحضيرة</option><option value="ph">سعر للرأس × عدد الرؤوس</option></select></div>${num_('المبلغ ($) *','amt','')}<div class="note" id="msm"></div>${fld('ملاحظات','notes','')}`,
 async f=>{const name=f.name.value.trim(),amt=num(f.amt.value),h=headsOn(p,f.date.value),ph=f.how.value==='ph';if(!name)return toast('اكتب اسم العلاج',f.name);if(!(amt>0))return toast('اكتب المبلغ',f.amt);if(ph&&!(h>0))return toast('عدد الرؤوس صفر بهالتاريخ',f.how);
  const g=G[f.pharm.value.trim()],tot=ph?amt*h:amt;
  await dbPut('treatments',{date:f.date.value,kind:f.kind.value,tag:penTag(p),name,costUSD:Math.round(tot*100)/100,nextDue:'',notes:f.notes.value.trim(),pharmacy:f.pharm.value.trim(),pharmLoc:(g&&g.loc)||'',pharmPhone:(g&&g.phone)||'',doctor:f.doctor.value.trim(),pen:p.id,...(ph?{perHead:amt,heads:h}:{})});
  await refresh();render();toast('انسجّل العلاج');openPen(p.id)},()=>openPen(p.id));
 const f=$('form',dlg()),up=()=>{const a=num(f.amt.value),h=headsOn(p,f.date.value||today());$('#msm').innerHTML=a>0?(f.how.value==='ph'?'الإجمالي: <b>'+usd(a*h)+'</b> ('+h+' رأس)':'للرأس: <b>'+usd(h>0?a/h:0)+'</b> ('+h+' رأس)'):''};f.addEventListener('input',up);f.addEventListener('change',up);up()}
async function delMed(p,id){const m=D.treatments.find(z=>z.id===id);if(!m)return;if(!confirm('حذف علاج «'+(m.name||'')+'»؟'))return;await dbDel('treatments',id);await refresh();render();toast('انحذف العلاج');openPen(p.id)}
/* ===== حضيرة بوسم: إضافة ونقل حيوانات (اختيار متعدد) ===== */
function pickList(title,list,okTxt,onOk,back,extra){
 const sel=new Set();
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${title}</h3>${extra||''}<div class="f"><input id="pq" placeholder="ابحث برقم الحيوان..." autocomplete="off"></div><div class="list" id="pl"></div><div class="note" id="pn"></div><div class="acts stk"><button class="btn" type="submit">${ic('save',18)} ${okTxt}</button><button class="btn ghost" type="button" id="xc">إلغاء</button></div></form>`;
 const pl=$('#pl',dlg()),draw=()=>{const q=$('#pq',dlg()).value.trim().toLowerCase();pl.innerHTML=list.filter(a=>!q||String(a.tag).toLowerCase().includes(q)).map(a=>`<label class="chk pk"><input type="checkbox" value="${esc(a.tag)}" ${sel.has(a.tag)?'checked':''}> <b>${esc(a.tag)}</b> ${a.pen?'<small>(حضيرة: '+esc(D.pens.find(z=>z.id===a.pen)?.name||'')+')</small>':''}</label>`).join('')||'<div class="note">ما في نتائج</div>';
  pl.querySelectorAll('input').forEach(c=>c.onchange=()=>{c.checked?sel.add(c.value):sel.delete(c.value);$('#pn',dlg()).textContent='المحدد: '+sel.size})};
 $('#pq',dlg()).oninput=draw;draw();$('#xc',dlg()).onclick=back;
 const f=$('form',dlg());f.onsubmit=async e=>{e.preventDefault();if(!sel.size)return toast('اختر حيوان واحد على الأقل',$('#pl',dlg()));await onOk([...sel],f)};showDlg()}
const cur=a=>!isSold(a);
function addMembers(p){
 pickList('إضافة حيوانات للحضيرة',D.animals.filter(a=>cur(a)&&a.pen!==p.id).sort(byNo),'إضافة',async tags=>{
  for(const t of tags){const a=D.animals.find(z=>z.tag===t);a.pen=p.id;await dbPut('animals',a)}await refresh();render();toast('انضافت '+tags.length+' حيوان');openPen(p.id)},()=>openPen(p.id))}
function moveMembers(p){
 const others=D.pens.filter(z=>z.id!==p.id&&z.mode==='tagged');
 if(!others.length)return toast('ما في حضيرة تانية بوسم. أنشئ وحدة');
 pickList('نقل حيوانات لحضيرة تانية',members(p).filter(cur).sort(byNo),'نقل',async(tags,f)=>{const o=penById(+f.oth.value);
  for(const t of tags){const a=D.animals.find(z=>z.tag===t);a.pen=o.id;await dbPut('animals',a)}await refresh();render();toast('انتقلت '+tags.length+' حيوان إلى «'+o.name+'»');openPen(p.id)},()=>openPen(p.id),
  `<div class="f"><label>إلى الحضيرة</label><select name="oth">${others.map(z=>`<option value="${z.id}">${esc(z.name)}</option>`).join('')}</select></div>`)}
/* ===== QR الحضيرة ===== */
async function penQR(p){
 const c=qrCanvas('PEN:'+p.id,{px:720,kind:'calf',label:p.name,caption:[farmName(),'حضيرة: '+p.name]}),url=c.toDataURL('image/png');
 dlg().innerHTML=`<div class="dl"><h3>${ic('building',22)} QR الحضيرة</h3><img class="qrimg" src="${url}" alt="QR"><div class="meta">امسحو من «مسح باركود» بالتطبيق لتفتح بيانات الحضيرة.</div><div class="acts"><button class="btn" id="qs">مشاركة</button><button class="btn" id="qd">حفظ كصورة</button><button class="btn ghost" id="qb">رجوع</button></div></div>`;
 const name='QR-حضيرة-'+String(p.name).replace(/[^A-Za-z0-9؀-ۿ_-]/g,'_')+'.png';
 $('#qs',dlg()).onclick=async()=>{const b=await cvBlob(c),file=new File([b],name,{type:'image/png'});if(await shareFiles([file],'QR '+p.name)!=='ok')downloadBlob(b,name)};
 $('#qd',dlg()).onclick=async()=>downloadBlob(await cvBlob(c),name);$('#qb',dlg()).onclick=()=>openPen(p.id);showDlg()}
