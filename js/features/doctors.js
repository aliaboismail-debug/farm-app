/* صفحة الأطباء: بطاقة كل طبيب، زيارة / فحص، دفعة، وخانات الأجرة المشتركة مع نموذج العلاج */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {DR_SECS,EXAMS,docAccount,docByName,docEvents,doctorsOwedSYP,rateAt,splitFee,sypOf,usdAt} from '../domain/doctors.js';
import {byNo,isArch} from '../domain/animals.js';
import {purposeOf} from '../domain/gain.js';
import {esc,fmtD,num,syp,today,usd} from '../domain/format.js';
import {D,S,V} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {dateBad,fieldHTML,wireDt} from '../ui/fields.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';

const refresh=async()=>{for(const s of ['doctors','treatments','workers','wlog','inseminations'])D[s]=await dbAll(s)};
const money=v=>syp(Math.round(v));
const sel=(name,opts,v)=>`<select name="${name}">${opts.map(([x,l])=>`<option value="${x}" ${x===v?'selected':''}>${l}</option>`).join('')}</select>`;
const fld=(l,inp,full)=>`<div class="f${full?' full':''}"><label>${l}</label>${inp}</div>`;
const newVid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* خانات الأجرة: المبلغ، العملة (ليرة افتراضياً)، على الزيارة/الراس، فورية/على الحساب */
export function feeHTML(label){return fld(label||'أجرة الدكتور (اختياري)','<input name="drFee" type="number" min="0" step="any" inputmode="decimal" autocomplete="off">')
 +fld('عملة الأجرة',sel('drCur',[['SYP','ل.س'],['USD','$']],'SYP'))
 +fld('الأجرة محسوبة',sel('drBasis',[['visit','على الزيارة كلها (بتتقسم على الروس)'],['head','على الراس الواحد (بتنضرب بعددهم)']],'visit'))
 +fld('دفع الأجرة',sel('drPay',[['debt','على الحساب'],['cash','دفعتها فوراً']],'debt'))}
/* المبلغ المدخل → ليرة */
export const toSYP=(v,cur,date)=>cur==='USD'?num(v)*rateAt(date):num(v);
export function feeNote(form,n){const v=num(form.drFee.value);if(!(v>0))return '';if(!n)return 'اختر الحيوانات لتشوف حصة كل راس';
 const s=toSYP(v,form.drCur.value,form.date.value||today()),per=splitFee(s,form.drBasis.value,n),tot=form.drBasis.value==='head'?s*n:s;
 return `${n} رأس · حصة الراس <b>${money(per)}</b> · مجموع الأجرة <b>${money(tot)}</b>`}
/* يكتب سجلات الأجرة / الزيارة على كل حيوان. amountSYP=0 لزيارة بلا أجرة */
export async function saveFeeRows({doctor,date,tags,amountSYP,basis,pay,name,notes,visit}){
 const per=splitFee(amountSYP,basis,tags.length),vid=newVid();
 for(const tag of tags)await dbPut('treatments',{date,kind:pay==='debt'&&per>0?'شراء دين':'شراء نقدي',tag,name,doctor,drAcc:doctor,pharmacy:'',costUSD:usdAt(per,date),syp:per,vid,fee:1,...(visit?{visit:1}:{}),notes:notes||''})}

export function doctorsView(){
 const L=(D.doctors||[]).slice().sort((a,b)=>a.name.localeCompare(b.name)),owed=doctorsOwedSYP();
 $('#view').innerHTML=`<h2 class="ph">${ic('user',26)}الأطباء</h2>
 <div class="kpis"><div class="kpi"><small>عدد الأطباء</small><b>${L.length}</b></div><div class="kpi ${owed>0.5?'bad':''}"><small>عليّ للأطباء</small><b>${money(owed)}</b></div><div class="kpi"><small>زيارات هالشهر</small><b>${new Set(D.treatments.filter(t=>t.visit&&(t.date||'').startsWith(today().slice(0,7))).map(t=>t.vid)).size}</b></div></div>
 <div class="bar"><button class="btn gold" id="dradd">${ic('plus',18)}إضافة طبيب</button><button class="btn ghost" id="drvis">${ic('syringe',18)}تسجيل زيارة / فحص</button></div>
 <div class="list">${L.map(d=>{const a=docAccount(d.name);return `<div class="row" data-id="${d.id}"><div class="ico">${ic('user',20)}</div><div class="main"><b>${esc(d.name)} <span class="tg">${esc(d.dtype)}</span></b><div class="meta">${d.phone?'<span class="mi">'+ic('phone',14)+esc(d.phone)+'</span>':''}${d.dtype==='خارجي'&&num(d.fee)>0?'<span class="mi">أجرة الزيارة '+money(num(d.fee))+'</span>':''}</div></div><div class="amt"><b>${a.owed>0.5?money(a.owed):a.owed<-0.5?money(-a.owed):'مسدد'}</b><span class="pill ${a.owed>0.5?'debt':'pay'}">${a.owed>0.5?'إلو':a.owed<-0.5?'إلك عندو':'✔'}</span></div></div>`}).join('')||'<p class="empty">ما في أطباء بعد. اضغط «إضافة طبيب».</p>'}</div>`;
 $('#dradd').onclick=()=>openDoctorForm();
 $('#drvis').onclick=()=>openVisit();
 $('#view').onclick=e=>{const r=e.target.closest('.row');if(r&&r.dataset.id)openDoctor(+r.dataset.id)}}

export function openDoctor(id){
 const d=D.doctors.find(x=>x.id===id);if(!d)return;const a=docEvents(d.name),w=D.workers.find(x=>x.name===d.name);
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>${ic('user',22)} ${esc(d.name)} <span class="tg">${esc(d.dtype)}</span></h3>
 <div class="kpis"><div class="kpi ${a.owed>0.5?'bad':''}"><small>${a.owed<-0.5?'إلك عندو':'الباقي إلو'}</small><b>${money(Math.abs(a.owed))}</b></div><div class="kpi"><small>على الحساب</small><b>${money(a.debt)}</b></div><div class="kpi"><small>المدفوع (دفعات + فوري)</small><b>${money(a.paid+a.cash)}</b></div></div>
 <div class="note">${a.owed>0.5?'≈ '+usd(a.owed/rateAt(today()))+' بسعر اليوم. ':''}${d.phone?'هاتف: '+esc(d.phone)+'. ':''}${d.dtype==='موظف'?(w?'راتبو وحضورو وسلفو بصفحة «العمال» باسم «'+esc(w.name)+'».':'ما إلو سجل بالعمال: عدّل الطبيب لإضافة راتبو.'):(num(d.fee)>0?'أجرة الزيارة المعتادة: '+money(num(d.fee)):'')}</div>
 <div class="acts"><button type="button" class="btn" id="dv">${ic('syringe',18)} زيارة / فحص</button><button type="button" class="btn gold" id="dp">${ic('wallet',18)} دفعة للطبيب</button><button type="button" class="btn ghost" id="de">${ic('edit',18)} تعديل</button></div>
 <div class="list">${a.events.map(e=>`<div class="row" data-k="${e.key}"><div class="ico ${e.pay?'pay':e.kind==='شراء دين'?'debt':'cash'}">${ic(e.pay?'wallet':'syringe',20)}</div><div class="main"><b>${e.pay?'دفعة':esc(e.name)}</b><div class="meta"><span class="mi">${fmtD(e.date)}</span>${e.tags.length?'<span class="mi">'+(e.tags.length>4?e.tags.length+' رأس':esc(e.tags.join('، ')))+'</span>':''}${!e.pay&&e.kind==='شراء دين'?'<span class="mi">'+(e.left>0.5?'باقي '+money(e.left):'مسدد ✔')+'</span>':''}${!e.pay&&e.kind!=='شراء دين'&&e.syp>0?'<span class="mi">دفع فوري</span>':''}${e.notes?'<span class="mi">'+esc(e.notes)+'</span>':''}</div></div><div class="amt"><b>${money(e.syp)}</b></div><button type="button" class="btn ghost sm ebtn" data-k="${e.key}" aria-label="تعديل">${ic('edit',16)}</button></div>`).join('')||'<p class="mempty">ما في زيارات ولا دفعات بعد.</p>'}</div>
 <div class="acts"><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 showDlg();
 $('#dv',dlg()).onclick=()=>openVisit(d.name);$('#dp',dlg()).onclick=()=>openDocPay(d.name);$('#de',dlg()).onclick=()=>openDoctorForm(d);
 dlg().querySelectorAll('.ebtn').forEach(b=>b.onclick=()=>{const e=a.events.find(x=>x.key===b.dataset.k);openDocRow(e.rows[0])})}
/* بعد الحفظ: رجوع لبطاقة الطبيب (إذا كنا بصفحة الأطباء) وإلا إغلاق */
function back(name){const d=docByName(name);render();if(V.tab==='doctors'&&d)openDoctor(d.id);else if(dlg().open)dlg().close()}

export function openDoctorForm(item){
 const o=item||{dtype:'خارجي'},w=item?D.workers.find(x=>x.name===item.name):null;
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${item?'تعديل طبيب':'إضافة طبيب'}</h3><div class="f2">
 ${fld('اسم الطبيب *',`<input name="dname" value="${esc(o.name||'')}" autocomplete="off">`)}${fld('رقم الهاتف',`<input name="phone" type="tel" value="${esc(o.phone||'')}">`)}
 ${fld('النوع',sel('dtype',[['خارجي','خارجي (أجرة زيارة)'],['موظف','موظف عندي (راتب)']],o.dtype))}
 <div class="f" id="fx">${'<label>أجرة الزيارة المعتادة (ل.س)</label>'}<input name="fee" type="number" min="0" step="any" inputmode="decimal" value="${esc(o.fee??'')}"></div></div>
 <div id="emp">${w?`<div class="note">راتبو مسجّل بصفحة «العمال» (${money(num(w.salary))}). تعديل الراتب والسلف والعطل من هنيك.</div>`:`<div class="f2">${fieldHTML({k:'salary',l:'الراتب (ل.س) *',t:'number'},'','workers')}${fld('نوع الراتب',sel('payPeriod',[['شهري','شهري'],['أسبوعي','أسبوعي'],['يومي','يومي']],'شهري'))}${fld('نوع الدوام',sel('offMode',[['مع عطلة','مع عطلة'],['بدون عطلة','بدون عطلة']],'مع عطلة'))}${fieldHTML({k:'startDate',l:'تاريخ البدء',t:'date'},today(),'workers')}</div><div class="note">بينضاف لحالو على صفحة «العمال»، وراتبو بينحسب من هنيك.</div>`}</div>
 ${fld('ملاحظات',`<textarea name="notes" rows="2">${esc(o.notes||'')}</textarea>`,true)}
 <div class="acts"><button class="btn" type="submit">${ic('save',18)} حفظ</button><button class="btn ghost" type="button" id="bc">إلغاء</button>${item?'<button class="btn red" type="button" id="del" style="margin-inline-start:auto">'+ic('trash',18)+' حذف</button>':''}</div></form>`;
 showDlg();const f=$('form',dlg());wireDt(f);
 const vis=()=>{const emp=f.dtype.value==='موظف';$('#emp',f).hidden=!emp;$('#fx',f).hidden=emp};f.dtype.onchange=vis;vis();
 $('#bc',f).onclick=()=>item?openDoctor(item.id):dlg().close();
 f.onsubmit=async e=>{e.preventDefault();
  const name=f.dname.value.trim(),type=f.dtype.value;if(!name)return toast('اكتب اسم الطبيب',f.dname);
  if(D.doctors.some(x=>x.name===name&&x.id!==o.id))return toast('في طبيب بنفس الاسم',f.dname);
  if(item&&item.name!==name&&D.workers.some(x=>x.name===name))return toast('في عامل بنفس الاسم',f.dname);
  const needW=type==='موظف'&&!w&&!D.workers.some(x=>x.name===name);
  if(needW){if(!(num(f.salary.value)>0))return toast('اكتب الراتب',f.salary);if(!f.startDate.value)return toast('اكتب تاريخ البدء',f.querySelector('.dt[data-k="startDate"]'))}
  const rec={...(item||{}),name,phone:f.phone.value.trim(),dtype:type,fee:type==='خارجي'&&f.fee.value!==''?num(f.fee.value):'',notes:f.notes.value.trim()};
  const id=await dbPut('doctors',rec);
  if(item&&item.name!==name){for(const t of D.treatments.filter(t=>t.drAcc===item.name||t.doctor===item.name)){if(t.drAcc===item.name)t.drAcc=name;if(t.doctor===item.name)t.doctor=name;await dbPut('treatments',t)}
   if(w){w.name=name;await dbPut('workers',w);for(const r of D.wlog.filter(x=>x.worker===item.name)){r.worker=name;await dbPut('wlog',r)}}}
  if(needW)await dbPut('workers',{name,age:'',offMode:f.offMode.value,payPeriod:f.payPeriod.value,salary:num(f.salary.value),startDate:f.startDate.value,spec:[],notes:'طبيب'});
  await refresh();toast('تم الحفظ');render();openDoctor(item?item.id:id)};
 if(item)$('#del',f).onclick=async()=>{const rows=docAccount(item.name).rows;
  if(rows.some(t=>sypOf(t)>0||num(t.costUSD)>0))return alert('ما بينحذف «'+item.name+'»: إلو أجور أو دفعات مسجّلة بمصاري، وحذفو بيضيّع حسابو.\nإذا كانت تجريبية احذفها من بطاقتو (زر القلم) وبعدين احذفو.');
  const nv=new Set(rows.map(t=>t.vid||t.id)).size;
  if(!confirm('حذف الطبيب «'+item.name+'»؟'+(nv?'\nوبينحذف معو '+nv+' زيارة بدون مصاري (نتيجة فحص الحمل بتضل على التلقيح).':'')))return;
  for(const t of rows)await dbDel('treatments',t.id);
  await dbDel('doctors',item.id);
  if(w){if(D.wlog.some(x=>x.worker===w.name))alert('«'+w.name+'» بيضل بصفحة العمال لأنو إلو سجل دوام أو دفعات. إذا ترك الشغل سجّل «انتهت الخدمة».');
   else if(confirm('تحذف «'+w.name+'» من العمال كمان؟\nبينشال راتبو من حسابات المزرعة. وافق بس إذا كان تجريبي أو مسجّل بالغلط.'))await dbDel('workers',w.id)}
  await refresh();dlg().close();toast('تم الحذف');render()}}

export function openVisit(docName){
 if(!D.doctors.length){toast('سجّل طبيب أول');return openDoctorForm()}
 const cur=D.animals.filter(a=>!isArch(a)).sort(byNo),first=docName||D.doctors[0].name;
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${ic('syringe',22)} زيارة / فحص طبيب</h3><div class="f2">
 ${fieldHTML({k:'date',l:'تاريخ الزيارة',t:'date',req:1},today(),'treatments')}
 ${fld('الطبيب',sel('doctor',D.doctors.map(d=>[esc(d.name),esc(d.name)]),esc(first)))}
 ${fld('نوع الزيارة',sel('exam',[...EXAMS.map(x=>[x,x]),['__o','غير ذلك…']],EXAMS[0]))}
 <div class="f" id="oth" hidden><label>اكتب نوع الزيارة</label><input name="other"></div></div>
 <div class="f full"><label>الحيوانات: علّم قسم أو أكتر، أو اختر رؤوس بعينها</label><div class="mtg2">${DR_SECS.map(([k,l])=>`<div class="mgr"><div class="mgh"><label class="chk"><input type="checkbox" data-g="${k}"> <b>${l}</b> (${cur.filter(a=>k==='all'||purposeOf(a)===k).length})</label></div></div>`).join('')}</div>
 <button type="button" class="btn ghost sm" id="shw">اختيار حيوانات بعينها ▾</button><div class="mtl" id="heads" hidden>${cur.map(a=>`<label class="chk"><input type="checkbox" class="mi" value="${esc(a.tag)}"> ${esc(a.tag)}</label>`).join('')}</div></div>
 <div id="preg"></div><div class="f2" id="feebox">${feeHTML('أجرة الزيارة')}</div><div class="note" id="vn"></div>
 ${fld('ملاحظات / نتيجة الفحص','<textarea name="notes" rows="2"></textarea>',true)}
 <div class="acts"><button class="btn" type="submit">${ic('save',18)} حفظ</button><button class="btn ghost" type="button" id="bc">إلغاء</button></div></form>`;
 showDlg();const f=$('form',dlg());wireDt(f);
 const mi=()=>[...f.querySelectorAll('.mi')],tags=()=>mi().filter(i=>i.checked).map(i=>i.value);
 const inGroup=k=>cur.filter(a=>k==='all'||purposeOf(a)===k).map(a=>a.tag);
 const syncG=()=>f.querySelectorAll('[data-g]').forEach(c=>{const g=inGroup(c.dataset.g),t=tags();c.checked=g.length>0&&g.every(x=>t.includes(x))});
 const doc=()=>docByName(f.doctor.value);
 const lastIns=tag=>D.inseminations.filter(i=>i.tag===tag&&i.date&&i.date<=(f.date.value||today())).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id).pop();
 const picks={};
 const preg=()=>{const box=$('#preg',f);if(f.exam.value!=='فحص حمل'){box.innerHTML='';return}
  const fem=tags().filter(t=>{const a=cur.find(x=>x.tag===t);return a&&(a.type==='بقرة'||a.type==='بكيرة'||!a.type)});
  box.innerHTML=fem.length?'<div class="note"><b>نتيجة فحص الحمل</b> (بتتسجّل على آخر تلقيح)</div><div class="f2">'+fem.map(t=>{const i=lastIns(t);return fld(esc(t),i?sel('pr_'+esc(t),[['','— بدون نتيجة —'],['حامل','حامل'],['فاضية','فاضية']],picks[t]||'')+'<small class="lh">تلقيح '+fmtD(i.date)+'</small>':'<small class="lh">ما إلها تلقيح مسجّل: اكتب النتيجة بالملاحظات</small>')}).join('')+'</div>':'';
  box.querySelectorAll('select').forEach(s=>s.onchange=()=>{picks[s.name.slice(3)]=s.value})};
 const up=()=>{const emp=doc()&&doc().dtype==='موظف';$('#feebox',f).hidden=emp;const n=tags().length;
  $('#vn',f).innerHTML=emp?'طبيب موظف: الزيارة بتنسجّل بدون أجرة (راتبو بالعمال). '+n+' رأس':feeNote(f,n)||(n?n+' رأس مختارة':'ما اخترت أي حيوان بعد')};
 const fill=()=>{const d=doc();f.drFee.value=d&&d.dtype==='خارجي'&&num(d.fee)>0?d.fee:'';f.drCur.value='SYP';up()};
 f.querySelectorAll('[data-g]').forEach(c=>c.onchange=()=>{const g=inGroup(c.dataset.g);mi().forEach(i=>{if(g.includes(i.value))i.checked=c.checked});syncG();up();preg()});
 $('#heads',f).onchange=()=>{syncG();up();preg()};
 $('#shw',f).onclick=()=>{const l=$('#heads',f);l.hidden=!l.hidden;$('#shw',f).textContent=l.hidden?'اختيار حيوانات بعينها ▾':'إخفاء الرؤوس ▴'};
 f.exam.onchange=()=>{$('#oth',f).hidden=f.exam.value!=='__o';preg()};f.doctor.onchange=fill;f.date.addEventListener('change',()=>{up();preg()});
 ['drFee','drCur','drBasis'].forEach(n=>{f[n].addEventListener('input',up);f[n].addEventListener('change',up)});
 $('#bc',f).onclick=()=>{const d=docByName(docName);if(d)openDoctor(d.id);else dlg().close()};fill();
 let busy=false;
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;
  if(dateBad(f,[{k:'date',l:'التاريخ',t:'date',req:1}]))return toast('تاريخ غير صالح',f.querySelector('.dt[data-k="date"]'));
  const t=tags(),d=doc(),name=f.exam.value==='__o'?f.other.value.trim():f.exam.value;
  if(!name)return toast('اكتب نوع الزيارة',f.other);
  if(!t.length)return toast('اختر حيوان واحد على الأقل (أو قسم)',f.querySelector('.mtg2'));
  const amt=d.dtype==='موظف'?0:toSYP(f.drFee.value,f.drCur.value,f.date.value);busy=true;
  await saveFeeRows({doctor:d.name,date:f.date.value,tags:t,amountSYP:amt,basis:f.drBasis.value,pay:f.drPay.value,name,notes:f.notes.value.trim(),visit:true});
  let np=0;if(name==='فحص حمل')for(const s of f.querySelectorAll('#preg select'))if(s.value){const tag=s.name.slice(3);if(!t.includes(tag))continue;const i=lastIns(tag);if(!i)continue;
   await dbPut('inseminations',{...i,result:s.value,notes:[i.notes,'فحص '+d.name+' '+fmtD(f.date.value)+': '+s.value].filter(Boolean).join(' · ')});np++}
  await refresh();toast('تم تسجيل الزيارة لـ '+t.length+' رأس'+(np?' وتحدّثت نتيجة '+np+' تلقيح':''));back(d.name)}}

export function openDocPay(name,item){
 const a=docAccount(name),o=item||{date:today()};
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${ic('wallet',22)} ${item?'تعديل دفعة':'دفعة'} للطبيب ${esc(name)}</h3>
 <div class="note">${a.owed>0.5?'الباقي إلو: <b>'+money(a.owed)+'</b>':a.owed<-0.5?'إلك عندو: <b>'+money(-a.owed)+'</b>':'حسابو مسدد'}</div><div class="f2">
 ${fieldHTML({k:'date',l:'تاريخ الدفعة',t:'date',req:1},o.date,'treatments')}
 ${fld('المبلغ *',`<input name="amt" type="number" min="0" step="any" inputmode="decimal" value="${item?esc(sypOf(item)):''}">`)}
 ${fld('العملة',sel('cur',[['SYP','ل.س'],['USD','$']],'SYP'))}${fld('ملاحظات',`<input name="notes" value="${esc(o.notes||'')}">`)}</div>
 <div class="acts"><button class="btn" type="submit">${ic('save',18)} حفظ</button><button class="btn ghost" type="button" id="bc">إلغاء</button>${item?'<button class="btn red" type="button" id="del" style="margin-inline-start:auto">'+ic('trash',18)+' حذف</button>':''}</div></form>`;
 showDlg();const f=$('form',dlg());wireDt(f);$('#bc',f).onclick=()=>back(name);
 let busy=false;
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;
  if(!f.date.value)return toast('اكتب التاريخ',f.querySelector('.dt[data-k="date"]'));
  const s=toSYP(f.amt.value,f.cur.value,f.date.value);if(!(s>0))return toast('اكتب المبلغ',f.amt);busy=true;
  await dbPut('treatments',{...(item||{}),date:f.date.value,kind:'دفعة على الحساب',tag:'',name:'',pharmacy:'',drAcc:name,costUSD:usdAt(s,f.date.value),syp:Math.round(s*100)/100,notes:f.notes.value.trim()});
  await refresh();toast('انسجلت الدفعة');back(name)};
 if(item)$('#del',f).onclick=async()=>{if(!confirm('حذف هالدفعة؟'))return;await dbDel('treatments',item.id);await refresh();toast('تم الحذف');back(name)}}

/* تعديل سطر من حساب الطبيب: دفعة، أو زيارة/أجرة (كل رؤوسها مع بعض)، أو دوا دفعو من جيبو (نموذج العلاج العادي) */
let openTreatment=()=>{};
export const setTreatmentForm=fn=>{openTreatment=fn};
export function openDocRow(t){
 if(t.kind==='دفعة على الحساب')return openDocPay(t.drAcc,t);
 if(!t.fee)return openTreatment(t);
 const rows=D.treatments.filter(x=>x.drAcc===t.drAcc&&x.vid===t.vid),total=rows.reduce((s,x)=>s+sypOf(x),0),name=t.drAcc;
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${t.visit?'تعديل زيارة':'تعديل أجرة'} — ${esc(name)}</h3><div class="note">${rows.length} رأس: ${esc(rows.map(x=>x.tag).join('، '))}</div><div class="f2">
 ${fieldHTML({k:'date',l:'التاريخ',t:'date',req:1},t.date,'treatments')}${fld('النوع',`<input name="vname" value="${esc(t.name)}">`)}
 ${fld('مجموع الأجرة (ل.س)',`<input name="amt" type="number" min="0" step="any" inputmode="decimal" value="${Math.round(total)}">`)}
 ${fld('دفع الأجرة',sel('drPay',[['debt','على الحساب'],['cash','دفعتها فوراً']],t.kind==='شراء دين'?'debt':'cash'))}
 ${fld('ملاحظات',`<textarea name="notes" rows="2">${esc(t.notes||'')}</textarea>`,true)}</div>
 <div class="acts"><button class="btn" type="submit">${ic('save',18)} حفظ</button><button class="btn ghost" type="button" id="bc">إلغاء</button><button class="btn red" type="button" id="del" style="margin-inline-start:auto">${ic('trash',18)} حذف</button></div></form>`;
 showDlg();const f=$('form',dlg());wireDt(f);$('#bc',f).onclick=()=>back(name);
 f.onsubmit=async e=>{e.preventDefault();if(!f.date.value)return toast('اكتب التاريخ',f.querySelector('.dt[data-k="date"]'));if(!f.vname.value.trim())return toast('اكتب النوع',f.vname);
  const entered=num(f.amt.value),same=Math.round(entered)===Math.round(total);
  for(const r of rows){const per=same?sypOf(r):Math.round(entered/rows.length*100)/100;
   await dbPut('treatments',{...r,date:f.date.value,name:f.vname.value.trim(),syp:per,costUSD:usdAt(per,f.date.value),kind:f.drPay.value==='debt'&&per>0?'شراء دين':'شراء نقدي',notes:f.notes.value.trim()})}
  await refresh();toast('تم الحفظ');back(name)};
 $('#del',f).onclick=async()=>{if(!confirm('حذف '+(t.visit?'الزيارة':'الأجرة')+' عن '+rows.length+' رأس؟'+(t.visit&&t.name==='فحص حمل'?'\n(نتيجة التلقيح بتضل، بتعدّلها من صفحة التلقيح)':'')))return;
  for(const r of rows)await dbDel('treatments',r.id);await refresh();toast('تم الحذف');back(name)}}
