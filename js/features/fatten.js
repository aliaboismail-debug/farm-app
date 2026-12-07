/* بكاكير التسمين: ملخص لكل حيوان بدأ تسمينو */
import {fatRows} from '../domain/fatten.js';
import {esc,fmtD,usd} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const f=(v,d=2)=>v==null?'—':(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
export function fatView(){
 const R=fatRows(),on=R.filter(r=>!r.sold),sd=R.filter(r=>r.sold),av=on.filter(r=>r.adg!=null),pr=sd.filter(r=>r.profitBF!=null);
 $('#view').innerHTML=`<h2 class="ph">${ic('cow',26)}بكاكير التسمين</h2>
 <div class="note">لإضافة حيوان لهالصفحة: افتح بطاقتو ← تعديل ← اكتب «تاريخ بدء التسمين» (ووزن البدء إذا غير وزن الشراء). التكلفة المنقولة = سعر الشراء + علاجات الرأس. العلف الموزّع من «توزيع العلف».</div>
 <div class="kpis"><div class="kpi"><small>قيد التسمين</small><b>${on.length}</b></div><div class="kpi"><small>متوسط الزيادة كغ/يوم</small><b>${av.length?f(av.reduce((s,r)=>s+r.adg,0)/av.length):'—'}</b></div><div class="kpi"><small>ربح المباعة قبل العلف</small><b>${pr.length?usd(pr.reduce((s,r)=>s+r.profitBF,0)):'—'}</b></div></div>
 ${R.length?`<div class="list">${R.map(r=>`<div class="card" style="margin:8px 0;padding:10px"><b><span class="tg">${esc(r.tag)}</span></b> <small>${esc(r.breed)}</small> <span class="pill ${r.sold?'soon':'cash'}">${r.sold?'مباعة':'قيد التسمين'}</span>
 <div class="meta">بدء: ${fmtD(r.start)} · أيام التسمين: <b>${r.days}</b></div>
 <div class="meta">وزن البدء: <b>${f(r.w0,1)}</b> كغ · ${r.sold?'وزن البيع':'آخر وزن'}: <b>${f(r.w1,1)}</b> كغ${r.lastDate&&!r.sold?' ('+fmtD(r.lastDate)+')':''} · الزيادة: <b>${f(r.adg)}</b> كغ/يوم</div>
 <div class="meta">شراء: ${usd(r.buy)} + علاجات: ${usd(r.tr)} = التكلفة المنقولة <b>${usd(r.carried)}</b>${r.feed!=null?' · علف موزّع: <b>'+usd(r.feed)+'</b>':''}</div>
 ${r.sold?`<div class="meta">بيع: <b>${usd(r.sale)}</b> · الربح قبل العلف: <b>${r.profitBF==null?'—':usd(r.profitBF)}</b>${r.profit!=null?' · بعد العلف: <b>'+usd(r.profit)+'</b>':''}</div>`:''}</div>`).join('')}</div>`:'<p class="empty">ما في حيوان بدأ تسمينو بعد.</p>'}`}
