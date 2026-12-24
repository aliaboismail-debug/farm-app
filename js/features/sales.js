/* صفحة البيع: بيع حيوان أو أكتر (دفعة وحدة) بسعر الكيلو، نقدي أو مؤجل، مع صور وفاتورة. كل شي مربوط بحقول البيع على الحيوان (saleId) */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {byNo,isScrap,isSold,lastW,withdrawInfo} from '../domain/animals.js';
import {rateInfo} from '../domain/rates.js';
import {SALE_TYPES,buyers,distribute,itemsOf,receivables,saleNo,saleTotals,sellable,typeOf} from '../domain/sales.js';
import {dayDiff,esc,fmtD,num,syp,today,usd} from '../domain/format.js';
import {D} from '../state.js';
import {attachHTML,fmtStamp,wireAttach} from '../ui/attach.js';
import {showDlg,openImage} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {fieldHTML,wireDt} from '../ui/fields.js';
import {ic} from '../ui/icons.js';
import {nav,render} from '../ui/shell.js';
import {openSaleSheet,payText} from './saleinv.js';
import {openSaleInvoice} from './invoice.js';
const f1=v=>(Math.round(v*10)/10).toLocaleString('en-US');
const refresh=async()=>{D.animals=await dbAll('animals');D.sales=await dbAll('sales')};
const badge=s=>{if(s.payType!=='credit')return'<span class="pill pay">نقدي</span>';if(s.received)return'<span class="pill pay">مؤجل — مستلم</span>';const l=dayDiff(s.dueDate,today());return l>0?`<span class="pill late">مؤجل — متأخر ${l} يوم</span>`:l===0?'<span class="pill late">مؤجل — يستحق اليوم</span>':`<span class="pill">مؤجل — بعد ${-l} يوم</span>`};
/* ===== صفحة قائمة المبيعات ===== */
/* ===== تحديد جماعي للمبيعات: ضغطة طويلة أو زر «تحديد»، تحديد الكل، تعديل، حذف ===== */
const SM={on:false,sel:new Set()};
const unsell=async a=>{const n={...a};['saleDate','saleWeight','buyer','salePriceSYP','saleRate','saleId','saleCond'].forEach(k=>delete n[k]);await dbPut('animals',n)};
async function bulkDelete(ids){const L=ids.map(i=>(D.sales||[]).find(x=>x.id===i)).filter(Boolean),heads=L.reduce((m,s)=>m+itemsOf(s).length,0);
 if(!L.length||!confirm('حذف '+L.length+' بيع؟ الحيوانات ('+heads+') بترجع للمزرعة وبينمسح سعر البيع منها. (بتقدر تتراجع بزر تراجع)'))return;
 for(const s of L){for(const a of itemsOf(s))await unsell(a);await dbDel('sales',s.id)}
 SM.on=false;SM.sel.clear();await refresh();toast('انحذف '+L.length+' بيع ورجعوا '+heads+' حيوان للمزرعة');render()}
function openBulkSales(ids){
 const L=ids.map(i=>(D.sales||[]).find(x=>x.id===i)).filter(Boolean);if(!L.length)return;
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('edit',22)} تعديل جماعي (${L.length} بيع)</h3><div class="note">عبّي بس الخانات اللي بدك تغيّرها، الفاضي بيضل مثل ما هو. التغيير بينطبق على كل الحيوانات بهالبيوع.</div>
 ${fieldHTML({k:'date',l:'تاريخ البيع',t:'date'},'','sales')}
 <label class="f"><span>اسم المشتري</span><input name="buyer" list="sbl2" autocomplete="off"><datalist id="sbl2">${buyers().map(b=>`<option value="${esc(b)}">`).join('')}</datalist></label>
 <label class="f"><span>نوع البيع</span><select name="pay"><option value="">بدون تغيير</option><option value="cash">نقدي</option><option value="credit">مؤجل</option></select></label>
 <div id="bdue" hidden>${fieldHTML({k:'dueDate',l:'تاريخ استلام المبلغ المتفق عليه',t:'date'},'','sales')}</div>
 <label class="f"><span>حالة الاستلام (للمؤجل)</span><select name="rcv"><option value="">بدون تغيير</option><option value="1">تم الاستلام</option><option value="0">لسا ما انستلم</option></select></label>
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} تطبيق على ${L.length}</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button></div></form>`;
 const form=$('form',dlg());wireDt(form);form.pay.onchange=()=>{$('#bdue').hidden=form.pay.value!=='credit'};
 form.onsubmit=async e=>{e.preventDefault();const sb=e.submitter;if(sb&&sb.value==='cancel'){dlg().close();return}
  const date=form.date.value,buyer=form.buyer.value.trim(),pay=form.pay.value,due=($('[name=dueDate]',form)||{}).value||'',rcv=form.rcv.value;
  if(!date&&!buyer&&!pay&&!rcv)return toast('ما غيّرت شي');
  if(date&&date>today()&&!confirm('تاريخ البيع بالمستقبل. متأكد؟'))return;
  if(pay==='credit'&&!due&&L.some(s=>s.payType!=='credit'||!s.dueDate))return toast('اكتب تاريخ استلام المبلغ للبيوع المؤجلة');
  for(const s of L){const nd=date||s.date;for(const a of itemsOf(s))if(a.buyDate&&nd<a.buyDate)return toast('تاريخ البيع أقدم من تاريخ شراء '+a.tag+' ('+fmtD(a.buyDate)+')');
   if(pay==='credit'&&due&&due<nd)return toast('تاريخ الاستلام أقدم من تاريخ البيع')}
  for(const s of L){const rec={...s};if(date)rec.date=date;if(buyer)rec.buyer=buyer;
   if(pay==='cash'){rec.payType='cash';rec.dueDate='';rec.received=false;delete rec.receivedDate}
   if(pay==='credit'){rec.payType='credit';if(due)rec.dueDate=due;if(s.payType!=='credit')rec.received=false}
   if(rcv&&rec.payType==='credit'){rec.received=rcv==='1';if(rec.received)rec.receivedDate=today();else delete rec.receivedDate}
   await dbPut('sales',rec);
   if(date||buyer)for(const a of itemsOf(s))await dbPut('animals',{...a,...(date?{saleDate:date}:{}),...(buyer?{buyer}:{})})}
  SM.on=false;SM.sel.clear();await refresh();dlg().close();toast('تم تعديل '+L.length+' بيع');render()};
 showDlg()}
export function salesView(){
 const S=[...(D.sales||[])].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id-a.id),RC=receivables();
 const legacy=(()=>{const m={};D.animals.filter(a=>isSold(a)&&!a.dead&&!(a.saleId&&(D.sales||[]).some(s=>s.id===a.saleId))).forEach(a=>{const k=a.saleDate+'|'+(a.buyer||'').trim();(m[k]=m[k]||{date:a.saleDate,buyer:(a.buyer||'').trim(),L:[]}).L.push(a)});return Object.values(m).sort((a,b)=>b.date.localeCompare(a.date))})();
 const ym=today().slice(0,7),mo=S.filter(s=>(s.date||'').startsWith(ym)).reduce((m,s)=>{const t=saleTotals(s);return{n:m.n+t.n,usd:m.usd+t.usd}},{n:0,usd:0});
 const out=RC.reduce((m,r)=>m+r.usd,0),late=RC.filter(r=>r.late>0).length;
 [...SM.sel].forEach(i=>{if(!S.some(x=>x.id===i))SM.sel.delete(i)});
 const n=SM.sel.size,selBar=SM.on?`<div class="selbar"><b>محدد: ${n} من ${S.length}</b><button class="btn sm" id="ssa">${ic('select',16)}تحديد الكل</button><button class="btn ghost sm" id="ssn">إلغاء التحديد</button><button class="btn gold sm" id="ssb" ${n?'':'disabled'}>${ic('edit',16)}تعديل (${n})</button><button class="btn red sm" id="ssd" ${n?'':'disabled'}>${ic('trash',16)}حذف</button><button class="btn ghost sm" id="ssx">${ic('x',16)}خروج</button></div>`:'';

 $('#view').innerHTML=`<h2>البيع</h2><div class="acts"><button class="btn gold" type="button" id="snew">${ic('plus',18)} بيع جديد</button>${S.length&&!SM.on?`<button class="btn ghost" type="button" id="sst">${ic('select',18)} تحديد</button>`:''}</div>${selBar}
 <div class="kpis"><div class="kpi"><small>مبيعات هالشهر</small><b>${mo.n} رأس · ${usd(mo.usd)}</b></div><div class="kpi"><small>مبالغ مؤجلة غير مستلمة</small><b>${RC.length?usd(out):'—'}${late?' · '+late+' متأخر':''}</b></div></div>
 <div class="list">${S.length?S.map(s=>{const t=saleTotals(s);const on=SM.sel.has(s.id);return`<div class="row ${on?'sel':''}" data-sid="${s.id}">${SM.on?`<input type="checkbox" class="ck" ${on?'checked':''}>`:''}<div class="ico">${ic('dollar',20)}</div><div class="main"><b>${esc((s.buyer||'بدون اسم مشتري'))}</b>${itemsOf(s).some(isScrap)?' <span class="pill stk">ستك '+itemsOf(s).filter(isScrap).length+'</span>':''}<div class="meta"><span>${fmtD(s.date)}</span><span>${t.n} ${esc(s.type||'حيوان')}</span><span>${f1(t.kg)} كغ</span>${badge(s)}</div></div><div class="amt"><b>${usd(t.usd)}</b><small>${syp(t.syp)}</small></div></div>`}).join(''):'<p class="empty">ما في مبيعات مسجّلة بالصفحة الجديدة. اضغط «بيع جديد».</p>'}</div>
 ${legacy.length?`<details class="card"><summary><b>مبيعات قديمة (سُجّلت من تعديل الحيوان) — ${legacy.reduce((n,g)=>n+g.L.length,0)} رأس</b></summary><div class="list">${legacy.map(g=>`<div class="row" data-lg="${esc(g.L[0].tag)}"><div class="ico">${ic('dollar',20)}</div><div class="main"><b>${esc(g.buyer||'بدون اسم مشتري')}</b><div class="meta"><span>${fmtD(g.date)}</span><span>${g.L.length} حيوان: ${esc(g.L.slice(0,4).map(a=>a.tag).join('، '))}${g.L.length>4?'…':''}</span></div></div><div class="amt"><small>فاتورة</small></div></div>`).join('')}</div></details>`:''}`;
 $('#snew').onclick=()=>openSaleForm();
 if($('#sst'))$('#sst').onclick=()=>{SM.on=true;SM.sel.clear();salesView()};
 if(SM.on){$('#ssa').onclick=()=>{S.forEach(x=>SM.sel.add(x.id));salesView()};$('#ssn').onclick=()=>{SM.sel.clear();salesView()};$('#ssx').onclick=()=>{SM.on=false;SM.sel.clear();salesView()};
  $('#ssd').onclick=()=>bulkDelete([...SM.sel]);$('#ssb').onclick=()=>{const ids=[...SM.sel];if(ids.length===1){const s=(D.sales||[]).find(x=>x.id===ids[0]);if(s)return openSaleForm(s)}openBulkSales(ids)}}
 let lp=null;const lpx=()=>{if(lp){clearTimeout(lp.t);lp=null}};
 $('#view').onpointerdown=e=>{const r=e.target.closest('[data-sid]');if(!r||SM.on)return;lpx();const id=+r.dataset.sid;lp={x:e.clientX,y:e.clientY,t:setTimeout(()=>{lp=null;SM.long=1;SM.on=true;SM.sel.clear();SM.sel.add(id);if(navigator.vibrate)navigator.vibrate(25);salesView()},450)}};
 $('#view').onpointermove=e=>{if(lp&&(Math.abs(e.clientX-lp.x)>10||Math.abs(e.clientY-lp.y)>10))lpx()};$('#view').onpointerup=lpx;$('#view').onpointercancel=lpx;
 $('#view').onclick=e=>{if(SM.long){SM.long=0;return}const r=e.target.closest('[data-sid]');if(r&&SM.on){const id=+r.dataset.sid;SM.sel.has(id)?SM.sel.delete(id):SM.sel.add(id);return salesView()}if(r)return openSaleDetail(+r.dataset.sid);const g=e.target.closest('[data-lg]');if(g)openSaleInvoice(g.dataset.lg)}}
/* ===== تفاصيل بيع ===== */
export function openSaleDetail(id){
 const s=(D.sales||[]).find(x=>x.id===id);if(!s)return;const L=itemsOf(s).sort(byNo),T=saleTotals(s);
 dlg().innerHTML=`<div class="dl"><h3>${ic('dollar',22)} بيع ${esc(saleNo(s))}</h3>
 <div class="note"><b>${esc(s.buyer||'بدون اسم مشتري')}</b> · ${fmtD(s.date)}<br>${esc(payText(s))}</div>
 <div class="kpis k2"><div class="kpi"><small>عدد الحيوانات</small><b>${T.n}</b></div><div class="kpi"><small>الوزن الإجمالي (حي)</small><b>${f1(T.kg)}<span class="u"> كغ</span></b></div></div>
 <div class="kpis k2"><div class="kpi"><small>الإجمالي</small><b>${usd(T.usd)}</b></div><div class="kpi"><small>بالليرة الجديدة</small><b>${Math.round(T.syp).toLocaleString('en-US')}<span class="u"> ل.س</span></b></div></div>
 ${num(s.perKg)?`<div class="meta">سعر الكيلو: <b>${syp(s.perKg)}</b>${num(s.rate)?' ≈ <b>'+usd(num(s.perKg)/num(s.rate))+'</b> (سعر الصرف '+num(s.rate)+')':''}</div>`:''}
 <div class="tbw"><table class="tb"><tr><th>الحيوان</th><th>الوزن كغ</th><th>السعر ل.س</th><th>$</th></tr>${L.map(a=>`<tr><td>${esc(a.tag)}${a.saleCond==='ستك'?' <span class="pill stk">ستك</span>':''}</td><td>${f1(num(a.saleWeight))}</td><td>${num(a.salePriceSYP).toLocaleString('en-US')}</td><td>${usd(num(a.salePriceSYP)/(num(a.saleRate)||1))}</td></tr>`).join('')}</table></div>
 ${s.note?`<p>${esc(s.note)}</p>`:''}
 ${(s.att||[]).length?`<div class="attl">${s.att.map((x,i)=>`<figure class="atf"><img src="${x.d}" data-i="${i}" alt=""><figcaption>${fmtStamp(x.t)}</figcaption></figure>`).join('')}</div>`:''}
 <div class="acts"><button class="btn" id="sdi">${ic('print',18)} فاتورة (طباعة / مشاركة)</button>${s.payType==='credit'&&!s.received?`<button class="btn gold" id="sdr">${ic('check',18)} تم الاستلام</button>`:''}<button class="btn ghost" id="sde">${ic('edit',18)} تعديل</button><button class="btn red" id="sdd">${ic('trash',18)} حذف البيع</button><button class="btn ghost" id="sdc">إغلاق</button></div></div>`;
 showDlg();const d=dlg();
 d.querySelectorAll('.atf img').forEach(im=>im.onclick=()=>{const x=s.att[+im.dataset.i];openImage(x.d,'صورة البيع',fmtStamp(x.t))});
 $('#sdc',d).onclick=()=>d.close();
 $('#sdi',d).onclick=()=>openSaleSheet(s,()=>openSaleDetail(id));
 $('#sde',d).onclick=()=>openSaleForm(s);
 if($('#sdr',d))$('#sdr',d).onclick=async()=>{await dbPut('sales',{...s,received:true,receivedDate:today()});await refresh();toast('انسجّل إنو المبلغ انستلم');render();openSaleDetail(id)};
 $('#sdd',d).onclick=async()=>{if(!confirm('حذف هالبيع؟ الحيوانات ('+L.length+') بترجع للمزرعة وبينمسح سعر البيع منها. (بتقدر تتراجع بزر تراجع)'))return;
  for(const a of L){const n={...a};['saleDate','saleWeight','buyer','salePriceSYP','saleRate','saleId','saleCond'].forEach(k=>delete n[k]);await dbPut('animals',n)}
  await dbDel('sales',id);await refresh();d.close();toast('انحذف البيع ورجعوا الحيوانات للمزرعة');render()}}
/* ===== نموذج بيع جديد / تعديل ===== */
export function openSaleForm(sale){
 const edit=!!sale,own=edit?itemsOf(sale):[];
 let type=edit&&own.length?typeOf(own[0]):'عجل';const SEL=new Set(own.map(a=>a.tag)),W={};own.forEach(a=>{W[a.tag]=num(a.saleWeight)});
 const C={};own.forEach(a=>{C[a.tag]=a.saleCond||'سليم'});const allScrap=edit&&own.length>0&&own.every(a=>a.saleCond==='ستك');
 const att=edit?(sale.att||[]).map(x=>({...x})):[];let rateDirty=edit&&num(sale.rate)>0;
 const pool=()=>[...sellable(type),...own.filter(a=>typeOf(a)===type)].filter((a,i,A)=>A.findIndex(x=>x.tag===a.tag)===i).sort(byNo);
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('dollar',22)} ${edit?'تعديل بيع':'بيع جديد'}</h3>
 <label class="f"><span>نوع الحيوان</span><select name="type">${SALE_TYPES.map(t=>`<option ${t===type?'selected':''}>${t}</option>`).join('')}</select></label>
 <div class="f"><label>الحيوانات المباعة <small id="sdn"></small></label><details class="ddm" id="sdd"><summary id="sds">اختر الحيوانات</summary><div class="ddl"><input type="search" id="sdq" placeholder="ابحث برقم الحيوان..." autocomplete="off"><div class="acts"><button type="button" class="btn ghost sm" id="sda">تحديد الكل</button><button type="button" class="btn ghost sm" id="sdx">مسح</button></div><div id="sdl"></div></div></details></div>
 ${fieldHTML({k:'date',l:'تاريخ البيع',t:'date',req:1},edit?sale.date:today(),'sales')}
 <label class="f"><span>اسم المشتري</span><input name="buyer" list="sbl" value="${esc(edit?sale.buyer||'':'')}" autocomplete="off"><datalist id="sbl">${buyers().map(b=>`<option value="${esc(b)}">`).join('')}</datalist></label>
 <label class="f"><span>حالة الحيوانات المباعة</span><select name="cond"><option value="سليم">سليم</option><option value="ستك" ${allScrap?'selected':''}>ستك (مريض / ضعيف بسعر زهيد)</option></select></label>
 <label class="f"><span>نوع البيع</span><select name="pay"><option value="cash" ${!edit||sale.payType!=='credit'?'selected':''}>نقدي</option><option value="credit" ${edit&&sale.payType==='credit'?'selected':''}>مؤجل</option></select></label>
 <div id="sdue" ${edit&&sale.payType==='credit'?'':'hidden'}>${fieldHTML({k:'dueDate',l:'تاريخ استلام المبلغ المتفق عليه',t:'date'},edit?sale.dueDate||'':'','sales')}</div>
 <label class="f"><span>سعر كيلو الوزن الحي (ل.س)</span><input name="perKg" type="number" inputmode="decimal" step="any" min="0" value="${edit&&num(sale.perKg)?num(sale.perKg):''}"></label>
 <label class="f"><span>سعر الصرف (ل.س للدولار)</span><input name="rate" type="number" inputmode="decimal" step="any" min="0" value="${edit&&num(sale.rate)?num(sale.rate):''}"><small id="srh"></small></label>
 <div class="note" id="sdk"></div>
 <label class="f"><span>طريقة الوزن</span><select name="mode"><option value="each">وزن كل حيوان لحالو (من الميزان)</option><option value="total">وزن إجمالي فقط (بينقسم حسب آخر وزنة لكل حيوان)</option></select></label>
 <label class="f" id="stw" hidden><span>الوزن الإجمالي (كغ)</span><input name="totalKg" type="number" inputmode="decimal" step="any" min="0"></label>
 <div class="tbw"><table class="tb" id="stb"></table></div>
 <div class="note" id="ssum"></div>
 ${attachHTML('صور الميزان والحيوانات المباعة')}
 <label class="f"><span>ملاحظات</span><textarea name="note" rows="2">${esc(edit?sale.note||'':'')}</textarea></label>
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} ${edit?'حفظ التعديل':'حفظ البيع'}</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button></div></form>`;
 const form=$('form',dlg());wireDt(form);wireAttach(form,att,'صورة البيع');
 const lst=()=>[...SEL].map(t=>D.animals.find(a=>a.tag===t)).filter(Boolean).sort(byNo);
 const calcRows=()=>{const L=lst(),pk=num(form.perKg.value);let w={};
  if(form.mode.value==='total'){const dsr=distribute(num(form.totalKg.value),L);w=dsr||{}}else L.forEach(a=>{w[a.tag]=num(W[a.tag])});
  return L.map(a=>{const kg=num(w[a.tag]);return{a,kg,syp:kg*pk}})};
 const money=()=>{const rt=num(form.rate.value),pk=num(form.perKg.value);$('#sdk').innerHTML=pk>0&&rt>0?`سعر الكيلو بالدولار: <b>${usd(pk/rt)}</b> (${Math.round(pk).toLocaleString('en-US')} ÷ ${rt})`:'اكتب سعر الكيلو وسعر الصرف لتشوف سعر الكيلو بالدولار'};
 const sum=()=>{const R=calcRows(),rt=num(form.rate.value),kg=R.reduce((m,r)=>m+r.kg,0),sy=R.reduce((m,r)=>m+r.syp,0);
  R.forEach(r=>{const c=$('[data-p="'+CSS.escape(r.a.tag)+'"]',form);if(c)c.textContent=r.syp?Math.round(r.syp).toLocaleString('en-US'):'—';const w=$('[data-w="'+CSS.escape(r.a.tag)+'"]',form);if(w)w.textContent=f1(r.kg)});
  $('#ssum').innerHTML=`عدد الحيوانات المباعة: <b>${R.length}</b> · الوزن الإجمالي: <b>${f1(kg)} كغ</b><br>الإجمالي: <b>${Math.round(sy).toLocaleString('en-US')} ل.س</b>${rt>0?' ≈ <b>'+usd(sy/rt)+'</b>':''}`;
  $('#sdn').textContent=SEL.size?'(المحدد: '+SEL.size+')':'';$('#sds').textContent=SEL.size?SEL.size+' محدد: '+[...SEL].slice(0,6).join('، ')+(SEL.size>6?'…':''):'اختر الحيوانات'};
 const table=()=>{const L=lst(),each=form.mode.value==='each';$('#stw').hidden=each;
  $('#stb').innerHTML=L.length?`<tr><th>الحيوان</th><th>الحالة</th><th>آخر وزن</th><th>وزن البيع (كغ)</th><th>السعر ل.س</th></tr>`+L.map(a=>{const l=lastW(a);if(!C[a.tag])C[a.tag]=form.cond.value;return`<tr><td>${esc(a.tag)}</td><td><select class="scd" data-t="${esc(a.tag)}"><option ${C[a.tag]==='سليم'?'selected':''}>سليم</option><option ${C[a.tag]==='ستك'?'selected':''}>ستك</option></select></td><td>${l?f1(l.w):'—'}</td><td>${each?`<input class="swk" data-t="${esc(a.tag)}" type="number" inputmode="decimal" step="any" min="0" value="${W[a.tag]||''}" style="width:90px">`:`<span data-w="${esc(a.tag)}">—</span>`}</td><td data-p="${esc(a.tag)}">—</td></tr>`}).join(''):'<tr><td>اختر حيوان أو أكتر</td></tr>';
  $('#stb').querySelectorAll('.swk').forEach(i=>i.oninput=()=>{W[i.dataset.t]=i.value;sum()});$('#stb').querySelectorAll('.scd').forEach(i=>i.onchange=()=>{C[i.dataset.t]=i.value});sum()};
 const list=()=>{const q=($('#sdq').value||'').trim().toLowerCase();$('#sdl').innerHTML=pool().filter(a=>!q||String(a.tag).toLowerCase().includes(q)).map(a=>{const l=lastW(a);return`<label class="chk" style="display:flex;gap:8px;padding:5px 0"><input type="checkbox" class="sdc" value="${esc(a.tag)}" ${SEL.has(a.tag)?'checked':''}> <b>${esc(a.tag)}</b> <small>${l?f1(l.w)+' كغ':'بدون وزن'}${a.breed?' · '+esc(a.breed):''}</small></label>`}).join('')||'<small>ما في حيوانات متاحة للبيع من هالنوع.</small>';
  $('#sdl').querySelectorAll('.sdc').forEach(c=>c.onchange=()=>{if(c.checked){SEL.add(c.value);if(!W[c.value]){const a=D.animals.find(x=>x.tag===c.value),l=a&&lastW(a);if(l)W[c.value]=l.w}}else SEL.delete(c.value);table()})};
 const rateHint=()=>{const dt=form.date.value;if(!dt)return;const ri=rateInfo(dt),h=$('#srh');
  if(ri&&ri.gap<=7){if(!rateDirty)form.rate.value=ri.rate;h.textContent='سعر الصرف المسجّل بتاريخ '+fmtD(ri.date)+(ri.gap?' (قبل '+ri.gap+' يوم)':'');}
  else{if(!rateDirty)form.rate.value='';h.textContent='ما في سعر صرف مسجّل قريب من هالتاريخ — اكتبو يدوي'}money()};
 form.type.onchange=()=>{type=form.type.value;[...SEL].forEach(t=>{const a=D.animals.find(x=>x.tag===t);if(!a||typeOf(a)!==type)SEL.delete(t)});list();table()};
 form.pay.onchange=()=>{$('#sdue').hidden=form.pay.value!=='credit'};form.cond.onchange=()=>{lst().forEach(a=>{C[a.tag]=form.cond.value});table()};
 form.mode.onchange=table;form.totalKg.oninput=sum;form.perKg.oninput=()=>{money();sum()};form.rate.oninput=()=>{rateDirty=true;money();sum()};
 const dh=e=>{if(e.target.closest&&e.target.closest('[data-k=date]'))rateHint()};form.addEventListener('input',dh);form.addEventListener('change',dh);
 $('#sdq').oninput=list;$('#sda').onclick=()=>{pool().forEach(a=>{SEL.add(a.tag);if(!W[a.tag]){const l=lastW(a);if(l)W[a.tag]=l.w}});list();table()};$('#sdx').onclick=()=>{SEL.clear();list();table()};
 list();table();rateHint();money();
 form.onsubmit=async e=>{e.preventDefault();const sb=e.submitter;if(sb&&sb.value==='cancel'){dlg().close();return}
  const L=lst(),date=form.date.value,pk=num(form.perKg.value),rt=num(form.rate.value),credit=form.pay.value==='credit',due=credit?($('[name=dueDate]',form)||{}).value:'';
  if(!L.length)return toast('اختر حيوان واحد على الأقل');
  if(!date)return toast('اكتب تاريخ البيع');if(date>today()&&!confirm('تاريخ البيع بالمستقبل. متأكد؟'))return;
  for(const a of L)if(a.buyDate&&date<a.buyDate)return toast('تاريخ البيع أقدم من تاريخ شراء '+a.tag+' ('+fmtD(a.buyDate)+')');
  if(!(pk>0))return toast('اكتب سعر الكيلو بالليرة');if(!(rt>0))return toast('اكتب سعر الصرف (ما في سعر مسجّل قريب)');
  if(pk/rt>25&&!confirm('سعر الكيلو '+usd(pk/rt)+' بالدولار يبدو كبير جداً. تأكد إنو المبلغ بالليرة الجديدة وسعر الصرف صح. أكمل؟'))return;
  if(credit){if(!due)return toast('اكتب تاريخ استلام المبلغ المتفق عليه');if(due<date)return toast('تاريخ الاستلام أقدم من تاريخ البيع')}
  const R=calcRows();if(form.mode.value==='total'&&!num(form.totalKg.value))return toast('اكتب الوزن الإجمالي');
  const bad=R.find(r=>!(r.kg>0));if(bad)return toast('اكتب وزن البيع لـ '+bad.a.tag);
  for(const a of L){const wi=withdrawInfo(a);if(wi&&wi.until>date&&!confirm('فترة سحب «'+wi.name+'» لـ '+a.tag+' بتنتهي '+fmtD(wi.until)+'، وتاريخ البيع قبلها. أكمل؟'))return}
  const removed=own.filter(a=>!SEL.has(a.tag));if(removed.length&&!confirm(removed.length+' حيوان انشال من البيع ('+removed.map(a=>a.tag).join('، ')+') وبيرجعوا للمزرعة. أكمل؟'))return;
  const buyer=form.buyer.value.trim(),rec={...(edit?sale:{}),date,buyer,payType:credit?'credit':'cash',dueDate:credit?due:'',received:credit&&edit?!!sale.received:false,perKg:pk,rate:rt,mode:form.mode.value,type,note:form.note.value.trim(),att:att.map(x=>({...x}))};
  if(!credit){delete rec.receivedDate}
  const id=await dbPut('sales',rec),sid=edit?sale.id:id;
  for(const a of removed){const n={...a};['saleDate','saleWeight','buyer','salePriceSYP','saleRate','saleId','saleCond'].forEach(k=>delete n[k]);await dbPut('animals',n)}
  for(const r of R){await dbPut('animals',{...r.a,saleDate:date,saleWeight:Math.round(r.kg*10)/10,buyer,salePriceSYP:Math.round(r.syp*100)/100,saleRate:rt,saleId:sid,saleCond:C[r.a.tag]||form.cond.value})}
  await refresh();toast('انحفظ البيع: '+R.length+' حيوان');render();openSaleDetail(sid)}
 showDlg()}
export const goSales=()=>nav('sales');
