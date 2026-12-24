/* إيرادات أخرى (بيع الروث وغيره): الكمية بالسيارة أو بالمتر المربع × سعر الوحدة، نقدي أو مؤجل. بتدخل بالملخصات وبالمبالغ المؤجلة */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {SECOPTS,secsText} from '../domain/alloc.js';
import {INCOME_TYPES,UNITS,incNo,incSYP,incUSD} from '../domain/incomes.js';
import {rateInfo} from '../domain/rates.js';
import {dayDiff,esc,fmtD,num,today,usd} from '../domain/format.js';
import {D} from '../state.js';
import {attachHTML,fmtStamp,wireAttach} from '../ui/attach.js';
import {openImage,showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {fieldHTML,wireDt} from '../ui/fields.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';
const refresh=async()=>{D.incomes=await dbAll('incomes')};
const n0=v=>Math.round(num(v)).toLocaleString('en-US');
const q1=v=>(Math.round(num(v)*100)/100).toLocaleString('en-US');
const badge=i=>{if(i.payType!=='credit')return'<span class="pill pay">نقدي</span>';if(i.received)return'<span class="pill pay">مؤجل — مستلم</span>';const l=dayDiff(i.dueDate,today());return l>0?`<span class="pill" style="background:var(--red-c);color:var(--red)">متأخر ${l} يوم</span>`:`<span class="pill" style="background:#f6e2c4;color:#7a4b00">مؤجل — ${fmtD(i.dueDate)}</span>`};
const payTxt=i=>i.payType!=='credit'?'نقدي':(i.received?'مؤجل — انستلم'+(i.receivedDate?' بتاريخ '+fmtD(i.receivedDate):''):'مؤجل — تاريخ الاستلام المتفق: '+fmtD(i.dueDate));
/* ===== الصفحة ===== */
export function incomesView(){
 const L=[...(D.incomes||[])].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id-a.id),ym=today().slice(0,7);
 const mo=L.filter(i=>(i.date||'').startsWith(ym)).reduce((s,i)=>s+incUSD(i),0),out=L.filter(i=>i.payType==='credit'&&!i.received),ou=out.reduce((s,i)=>s+incUSD(i),0);
 $('#view').innerHTML=`<h2>إيرادات أخرى (روث وغيره)</h2><button class="btn gold" type="button" id="inew">${ic('plus',18)} إيراد جديد</button>
 <div class="kpis"><div class="kpi"><small>إيراد هالشهر</small><b>${usd(mo)}</b></div><div class="kpi"><small>مؤجل غير مستلم</small><b>${out.length} · ${usd(ou)}</b></div></div>
 <div class="list">${L.length?L.map(i=>`<div class="row" data-iid="${i.id}"><div class="ico">${ic('dollar',20)}</div><div class="main"><b>${esc(i.type)} — ${q1(i.qty)} ${esc(i.unit||'')}</b><div class="meta">${fmtD(i.date)}${i.buyer?' · '+esc(i.buyer):''} · ${badge(i)}</div></div><div class="side"><b>${usd(incUSD(i))}</b><small>${n0(incSYP(i))} ل.س</small></div></div>`).join(''):'<div class="note">ما في إيرادات مسجّلة. اضغط «إيراد جديد» لتسجّل بيع روث مثلاً.</div>'}</div>
 <div class="note">الإيرادات بتنحسب بصفحة الملخصات ضمن الدخل. الدولار بسعر صرف تاريخ الإيراد.</div>`;
 $('#inew').onclick=()=>openIncomeForm();
 $('#view').onclick=e=>{const r=e.target.closest('[data-iid]');if(r)openIncomeDetail(+r.dataset.iid)}}
/* ===== التفاصيل ===== */
export function openIncomeDetail(id){
 const i=(D.incomes||[]).find(x=>x.id===id);if(!i)return;
 dlg().innerHTML=`<div class="dl"><h3>${ic('dollar',22)} ${esc(i.type)} ${esc(incNo(i))}</h3>
 <div class="note"><b>${esc(i.buyer||'بدون اسم مشتري')}</b> · ${fmtD(i.date)}<br>${esc(payTxt(i))}</div>
 <div class="kpis k2"><div class="kpi"><small>الكمية</small><b>${q1(i.qty)}<span class="u"> ${esc(i.unit||'')}</span></b></div><div class="kpi"><small>سعر الوحدة</small><b>${n0(i.price)}<span class="u"> ل.س</span></b></div></div>
 <div class="kpis k2"><div class="kpi"><small>الإجمالي</small><b>${usd(incUSD(i))}</b></div><div class="kpi"><small>بالليرة الجديدة</small><b>${n0(incSYP(i))}<span class="u"> ل.س</span></b></div></div>
 ${num(i.rate)?`<div class="meta">سعر الصرف: <b>${num(i.rate)}</b></div>`:''}
 <div class="meta">الإيراد لـ: <b>${esc(secsText(i.secs))}</b></div>
 ${i.note?`<p>${esc(i.note)}</p>`:''}
 ${(i.att||[]).length?`<div class="attl">${i.att.map((x,k)=>`<figure class="atf"><img src="${x.d}" data-i="${k}" alt=""><figcaption>${fmtStamp(x.t)}</figcaption></figure>`).join('')}</div>`:''}
 <div class="acts">${i.payType==='credit'&&!i.received?`<button class="btn gold" id="idr">${ic('check',18)} تم الاستلام</button>`:''}<button class="btn ghost" id="ide">${ic('edit',18)} تعديل</button><button class="btn red" id="idd">${ic('trash',18)} حذف</button><button class="btn ghost" id="idc">إغلاق</button></div></div>`;
 showDlg();const d=dlg();
 d.querySelectorAll('.atf img').forEach(im=>im.onclick=()=>{const x=i.att[+im.dataset.i];openImage(x.d,'صورة الإيراد',fmtStamp(x.t))});
 $('#idc',d).onclick=()=>d.close();$('#ide',d).onclick=()=>openIncomeForm(i);
 if($('#idr',d))$('#idr',d).onclick=async()=>{await dbPut('incomes',{...i,received:true,receivedDate:today()});await refresh();toast('انسجّل إنو المبلغ انستلم');render();openIncomeDetail(id)};
 $('#idd',d).onclick=async()=>{if(!confirm('حذف هالإيراد؟ (بتقدر تتراجع بزر التراجع)'))return;await dbDel('incomes',id);await refresh();d.close();toast('انحذف الإيراد');render()}}
/* ===== النموذج ===== */
export function openIncomeForm(inc){
 const edit=!!inc,att=edit?(inc.att||[]).map(x=>({...x})):[];let rateDirty=edit&&num(inc.rate)>0;
 const buyers=[...new Set((D.incomes||[]).map(x=>(x.buyer||'').trim()).filter(Boolean))];
 const tp=edit?inc.type:'روث',un=edit?inc.unit:UNITS[tp][0];
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('dollar',22)} ${edit?'تعديل إيراد':'إيراد جديد'}</h3>
 <label class="f"><span>نوع الإيراد</span><select name="type">${INCOME_TYPES.map(t=>`<option ${t===tp?'selected':''}>${t}</option>`).join('')}</select></label>
 ${fieldHTML({k:'date',l:'التاريخ',t:'date',req:1},edit?inc.date:today(),'incomes')}
 <label class="f"><span>وحدة الكمية</span><select name="unit"></select></label>
 <label class="f"><span>الكمية</span><input name="qty" type="number" inputmode="decimal" step="any" min="0" value="${edit?num(inc.qty)||'':''}"></label>
 <label class="f"><span>سعر الوحدة (ل.س)</span><input name="price" type="number" inputmode="decimal" step="any" min="0" value="${edit&&num(inc.price)?num(inc.price):''}"></label>
 <label class="f"><span>سعر الصرف (ل.س للدولار)</span><input name="rate" type="number" inputmode="decimal" step="any" min="0" value="${edit&&num(inc.rate)?num(inc.rate):''}"><small id="irh"></small></label>
 <div class="note" id="isum"></div>
 <label class="f"><span>اسم المشتري</span><input name="buyer" list="ibl" value="${esc(edit?inc.buyer||'':'')}" autocomplete="off"><datalist id="ibl">${buyers.map(b=>`<option value="${esc(b)}">`).join('')}</datalist></label>
 <label class="f"><span>نوع البيع</span><select name="pay"><option value="cash" ${!edit||inc.payType!=='credit'?'selected':''}>نقدي</option><option value="credit" ${edit&&inc.payType==='credit'?'selected':''}>مؤجل</option></select></label>
 <div id="idue" ${edit&&inc.payType==='credit'?'':'hidden'}>${fieldHTML({k:'dueDate',l:'تاريخ استلام المبلغ المتفق عليه',t:'date'},edit?inc.dueDate||'':'','incomes')}</div>
 ${fieldHTML({k:'secs',l:'الإيراد لأي قسم؟ (اختر قسم أو أكتر، وفاضي = كل المزرعة)',t:'multi',o:SECOPTS},edit?inc.secs||[]:[],'incomes')}
 ${attachHTML('صور (إن وجدت)')}
 <label class="f"><span>ملاحظات</span><textarea name="note" rows="2">${esc(edit?inc.note||'':'')}</textarea></label>
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} ${edit?'حفظ التعديل':'حفظ'}</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button></div></form>`;
 const form=$('form',dlg());wireDt(form);wireAttach(form,att,'صورة الإيراد');
 const units=()=>{form.unit.innerHTML=UNITS[form.type.value].map(u=>`<option ${u===(form.type.value===tp?un:'')?'selected':''}>${u}</option>`).join('')};units();
 const sum=()=>{const q=num(form.qty.value),p=num(form.price.value),r=num(form.rate.value),t=q*p;$('#isum').innerHTML=t>0?`الإجمالي: <b>${n0(t)} ل.س</b>${r>0?' ≈ <b>'+usd(t/r)+'</b>':''}`:'اكتب الكمية وسعر الوحدة'};
 const rateHint=()=>{const dt=form.date.value;if(!dt)return;const ri=rateInfo(dt),h=$('#irh');
  if(ri&&ri.gap<=7){if(!rateDirty)form.rate.value=ri.rate;h.textContent='سعر الصرف المسجّل بتاريخ '+fmtD(ri.date)+(ri.gap?' (قبل '+ri.gap+' يوم)':'')}
  else{if(!rateDirty)form.rate.value='';h.textContent='ما في سعر صرف مسجّل قريب من هالتاريخ — اكتبو يدوي'}sum()};
 form.type.onchange=units;form.pay.onchange=()=>{$('#idue').hidden=form.pay.value!=='credit'};
 form.qty.oninput=form.price.oninput=sum;form.rate.oninput=()=>{rateDirty=true;sum()};
 const dh=e=>{if(e.target.closest&&e.target.closest('[data-k=date]'))rateHint()};form.addEventListener('input',dh);form.addEventListener('change',dh);
 rateHint();sum();
 form.onsubmit=async e=>{e.preventDefault();const sb=e.submitter;if(sb&&sb.value==='cancel'){dlg().close();return}
  const date=form.date.value,q=num(form.qty.value),p=num(form.price.value),r=num(form.rate.value),credit=form.pay.value==='credit',due=credit?($('[name=dueDate]',form)||{}).value:'';
  if(!date)return toast('اكتب التاريخ');if(date>today()&&!confirm('التاريخ بالمستقبل. متأكد؟'))return;
  if(!(q>0))return toast('اكتب الكمية');if(!(p>0))return toast('اكتب سعر الوحدة بالليرة');if(!(r>0))return toast('اكتب سعر الصرف (ما في سعر مسجّل قريب)');
  if(credit){if(!due)return toast('اكتب تاريخ استلام المبلغ المتفق عليه');if(due<date)return toast('تاريخ الاستلام أقدم من تاريخ الإيراد')}
  const rec={...(edit?inc:{}),type:form.type.value,date,unit:form.unit.value,qty:q,price:p,rate:r,buyer:form.buyer.value.trim(),payType:credit?'credit':'cash',dueDate:credit?due:'',received:credit&&edit?!!inc.received:false,secs:form.secs.value?form.secs.value.split('|'):[],note:form.note.value.trim(),att:att.map(x=>({...x}))};
  if(!credit)delete rec.receivedDate;
  const id=await dbPut('incomes',rec),iid=edit?inc.id:id;await refresh();toast('انحفظ الإيراد');render();openIncomeDetail(iid)};
 showDlg()}
