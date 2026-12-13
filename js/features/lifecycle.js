/* الحيوانات النافقة + الستكات (مباعة وهي مريضة بسعر زهيد). النافق بيتسجّل كبيع بسعر 0 مع علامة dead، فكل الحسابات (التكلفة والخسارة) بتشتغل لحالها */
import {dbAll,dbPut} from '../data/db.js';
import {buyUSD,byNo,isDead,isScrap,isSold,lastW,saleUSD,treatUSDa} from '../domain/animals.js';
import {feedOf} from '../domain/mixes.js';
import {esc,fmtD,num,today,usd} from '../domain/format.js';
import {D} from '../state.js';
import {attachHTML,fmtStamp,wireAttach} from '../ui/attach.js';
import {openImage,showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {fieldHTML,wireDt} from '../ui/fields.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';
import {openAnimal} from './animal.js';
const CAUSES=['مرض','حادث / إصابة','مشاكل ولادة','حرارة / برد','سبب مجهول','أخرى'];
const refresh=async()=>{D.animals=await dbAll('animals')};
export const costOf=a=>buyUSD(a)+treatUSDa(a)+feedOf(a).usd;
const f1=v=>(Math.round(num(v)*10)/10).toLocaleString('en-US');
const sg=v=>(v>0?'+':'')+usd(v);
/* ===== النافقة ===== */
export function deadView(){
 const L=D.animals.filter(isDead).sort((a,b)=>(b.saleDate||'').localeCompare(a.saleDate||'')||byNo(a,b)),ym=today().slice(0,7);
 const loss=L.reduce((s,a)=>s+costOf(a),0),mo=L.filter(a=>(a.saleDate||'').startsWith(ym)).length;
 $('#view').innerHTML=`<h2>الحيوانات النافقة</h2><button class="btn gold" type="button" id="dnew">${ic('plus',18)} تسجيل نفوق</button>
 <div class="kpis"><div class="kpi"><small>عدد النافقة</small><b>${L.length}</b></div><div class="kpi"><small>نافق هالشهر</small><b>${mo}</b></div><div class="kpi ${loss>0?'bad':''}"><small>إجمالي الخسارة</small><b>${usd(loss)}</b></div></div>
 <div class="list">${L.length?L.map(a=>`<div class="row" data-dt="${esc(a.tag)}"><div class="ico">${ic('alert',20)}</div><div class="main"><b>${esc(a.tag)}${a.breed?' · '+esc(a.breed):''}</b><div class="meta">${fmtD(a.saleDate)}${a.deadCause?' · '+esc(a.deadCause):''}</div></div><div class="side"><b>${usd(costOf(a))}</b><small>خسارة</small></div></div>`).join(''):'<div class="note">ما في حيوانات نافقة مسجّلة.</div>'}</div>
 <div class="note">الخسارة = سعر الشراء + العلاجات + العلف الموزّع لحد يوم النفوق. بياناتهم كلها بتضل محفوظة، وبتقدر تلغي النفوق إذا كان غلط.</div>`;
 $('#dnew').onclick=()=>openDeadForm();
 $('#view').onclick=e=>{const r=e.target.closest('[data-dt]');if(r)openDeadDetail(r.dataset.dt)}}
export function openDeadDetail(tag){
 const a=D.animals.find(x=>x.tag===tag);if(!a)return;
 dlg().innerHTML=`<div class="dl"><h3>${ic('alert',22)} نفوق ${esc(a.tag)}</h3>
 <div class="note"><b>${fmtD(a.saleDate)}</b>${a.deadCause?' · '+esc(a.deadCause):''}${a.deadNote?'<br>'+esc(a.deadNote):''}</div>
 <div class="kpis k2"><div class="kpi"><small>سعر الشراء</small><b>${usd(buyUSD(a))}</b></div><div class="kpi"><small>علاجات</small><b>${usd(treatUSDa(a))}</b></div></div>
 <div class="kpis k2"><div class="kpi"><small>علف موزّع</small><b>${usd(feedOf(a).usd)}</b></div><div class="kpi bad"><small>إجمالي الخسارة</small><b>${usd(costOf(a))}</b></div></div>
 ${(a.deadAtt||[]).length?`<div class="attl">${a.deadAtt.map((x,i)=>`<figure class="atf"><img src="${x.d}" data-i="${i}" alt=""><figcaption>${fmtStamp(x.t)}</figcaption></figure>`).join('')}</div>`:''}
 <div class="acts"><button class="btn" id="dca">${ic('cow',18)} بطاقة الحيوان</button><button class="btn ghost" id="dcu">${ic('undo',18)} إلغاء النفوق</button><button class="btn ghost" id="dcc">إغلاق</button></div></div>`;
 showDlg();const d=dlg();
 d.querySelectorAll('.atf img').forEach(im=>im.onclick=()=>{const x=a.deadAtt[+im.dataset.i];openImage(x.d,'صورة النفوق',fmtStamp(x.t))});
 $('#dcc',d).onclick=()=>d.close();$('#dca',d).onclick=()=>openAnimal(a);
 $('#dcu',d).onclick=async()=>{if(!confirm('إلغاء نفوق '+a.tag+'؟ بيرجع للمزرعة كحيوان حالي.'))return;const n={...a};['saleDate','saleWeight','salePriceSYP','saleRate','buyer','saleId','saleCond','dead','deadCause','deadNote','deadAtt'].forEach(k=>delete n[k]);await dbPut('animals',n);await refresh();d.close();toast('رجع الحيوان للمزرعة');render()}}
export function openDeadForm(tag){
 const pool=D.animals.filter(a=>!isSold(a)&&!a.arch).sort(byNo),att=[];
 if(!pool.length)return toast('ما في حيوانات حالية لتسجّل نفوقها');
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('alert',22)} تسجيل نفوق</h3>
 <label class="f"><span>الحيوان</span><select name="tag">${pool.map(a=>`<option value="${esc(a.tag)}" ${a.tag===tag?'selected':''}>${esc(a.tag)}${a.breed?' · '+esc(a.breed):''}${lastW(a)?' · '+f1(lastW(a).w)+' كغ':''}</option>`).join('')}</select></label>
 ${fieldHTML({k:'date',l:'تاريخ النفوق',t:'date',req:1},today(),'dead')}
 <label class="f"><span>السبب</span><select name="cause">${CAUSES.map(c=>`<option>${c}</option>`).join('')}</select></label>
 <label class="f"><span>آخر وزن قبل النفوق (كغ) — اختياري</span><input name="wt" type="number" inputmode="decimal" step="any" min="0"></label>
 <label class="f"><span>ملاحظات</span><textarea name="note" rows="2"></textarea></label>
 ${attachHTML('صور (إن وجدت)')}
 <div class="note red">بتسجيل النفوق بيطلع الحيوان من القائمة الحالية وبتنحسب خسارتو. بتقدر تلغيه من صفحة النافقة.</div>
 <div class="acts"><button class="btn red" value="ok">${ic('save',18)} تسجيل النفوق</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button></div></form>`;
 const form=$('form',dlg());wireDt(form);wireAttach(form,att,'صورة النفوق');
 form.onsubmit=async e=>{e.preventDefault();const sb=e.submitter;if(sb&&sb.value==='cancel'){dlg().close();return}
  const a=D.animals.find(x=>x.tag===form.tag.value),date=form.date.value;if(!a)return toast('اختر الحيوان');if(!date)return toast('اكتب تاريخ النفوق');
  if(date>today()&&!confirm('تاريخ النفوق بالمستقبل. متأكد؟'))return;
  if(a.buyDate&&date<a.buyDate)return toast('تاريخ النفوق أقدم من تاريخ الشراء ('+fmtD(a.buyDate)+')');
  const n={...a,saleDate:date,salePriceSYP:0,dead:true,deadCause:form.cause.value,deadNote:form.note.value.trim(),deadAtt:att.map(x=>({...x}))};
  if(num(form.wt.value)>0)n.saleWeight=num(form.wt.value);
  await dbPut('animals',n);await refresh();dlg().close();toast('انسجّل نفوق '+a.tag);render()};
 showDlg()}
/* ===== الستكات ===== */
export function scrapView(){
 const L=D.animals.filter(a=>isSold(a)&&isScrap(a)).sort((a,b)=>(b.saleDate||'').localeCompare(a.saleDate||'')||byNo(a,b));
 const tot=L.reduce((s,a)=>s+saleUSD(a),0),res=L.reduce((s,a)=>s+saleUSD(a)-costOf(a),0);
 $('#view').innerHTML=`<h2>الستكات</h2>
 <div class="kpis"><div class="kpi"><small>عدد الستكات المباعة</small><b>${L.length}</b></div><div class="kpi"><small>مجموع البيع</small><b>${usd(tot)}</b></div><div class="kpi ${res<0?'bad':''}"><small>الفرق عن التكلفة</small><b>${sg(res)}</b></div></div>
 <div class="list">${L.length?L.map(a=>{const r=saleUSD(a)-costOf(a);return`<div class="row" data-st="${esc(a.tag)}"><div class="ico">${ic('tag',20)}</div><div class="main"><b>${esc(a.tag)}${a.breed?' · '+esc(a.breed):''}</b><div class="meta">${fmtD(a.saleDate)}${a.buyer?' · '+esc(a.buyer):''}${num(a.saleWeight)?' · '+f1(a.saleWeight)+' كغ':''}</div></div><div class="side"><b>${usd(saleUSD(a))}</b><small style="color:${r<0?'var(--red)':'var(--gd)'}">${sg(r)}</small></div></div>`}).join(''):'<div class="note">ما في ستكات. لما تبيع حيوان مريض بسعر زهيد، اختار حالتو «ستك» بنموذج البيع وبيطلع هون.</div>'}</div>
 <div class="note">«ستك» = حيوان انباع وهو مريض أو ضعيف بسعر زهيد. الفرق عن التكلفة = سعر البيع − (شراء + علاجات + علف). الستكات كمان ظاهرة بصفحة البيع.</div>`;
 $('#view').onclick=e=>{const r=e.target.closest('[data-st]');if(r){const a=D.animals.find(x=>x.tag===r.dataset.st);if(a)openAnimal(a)}}}
