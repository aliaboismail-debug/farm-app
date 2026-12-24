/* التسمين: صفحتين منفصلتين: عجول التسمين وبكيرات التسمين (كل واحدة بأرقامها). حسب «الغرض» اللي اختاره المربي. التكلفة المنقولة = سعر الشراء + علاجات الرأس */
import {fatRows} from '../domain/fatten.js';
import {fatKind} from '../domain/gain.js';
import {sectionNet} from '../domain/profit.js';
import {openProfit} from './profit.js';
import {bindKpis,curKpis} from './market.js';
import {esc,fmtD,usd} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const f=(v,d=2)=>v==null?'—':(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
let TAB='calf';
const TT={calf:['عجول التسمين','عجل تسمين'],heifer:['بكيرات التسمين','بكيرة تسمين']};
export function fatView(){
 const A=fatRows(),R=A.filter(r=>fatKind(r.a)===TAB),other=A.filter(r=>!fatKind(r.a)).length,
  cnt=k=>A.filter(r=>fatKind(r.a)===k&&!r.sold).length,
  on=R.filter(r=>!r.sold),av=on.filter(r=>r.adg!=null),pr=R.filter(r=>r.sold&&r.profitBF!=null),nm=TT[TAB][0],SN=sectionNet(TT[TAB][1]);
 $('#view').innerHTML=`<h2 class="ph">${ic('cow',26)}التسمين</h2>
 <div class="seg">${Object.keys(TT).map(k=>`<button type="button" data-ft="${k}" class="${TAB===k?'on':''}">${TT[k][0]} (${cnt(k)})</button>`).join('')}</div>
 <div class="note">الحيوان بيظهر هون حسب «الغرض» (${TT[TAB][1]}) وإلو «تاريخ بدء التسمين» (بينكتب لحالو لما تختار غرض تسمين). التكلفة المنقولة = سعر الشراء + علاجات الرأس. العلف الموزّع من «توزيع العلف».${other?`<br>${other} حيوان إلو تاريخ تسمين بس غرضو الحالي مو تسمين، ما بيظهر هون ولا بيدخل بالزيادة.`:''}</div>
 <div class="kpis"><div class="kpi"><small>قيد التسمين</small><b>${on.length}</b></div><div class="kpi"><small>متوسط زيادة ${nm} كغ/يوم</small><b>${av.length?f(av.reduce((s,r)=>s+r.adg,0)/av.length):'—'}</b></div><button type="button" class="kpi ${SN.net<0?'bad':''}" id="pfk"><small>صافي ربح ${nm} (بعد العلف والعلاج)</small><b>${(SN.net<0?'−':'')+usd(Math.abs(SN.net))}</b></button></div>
 ${curKpis([TT[TAB][1]])}
 ${R.length?`<div class="list">${R.map(r=>`<div class="card" style="margin:8px 0;padding:10px"><b><span class="tg">${esc(r.tag)}</span></b> <small>${esc(r.breed)}</small> <span class="pill ${r.sold?'soon':'cash'}">${r.sold?'مباعة':'قيد التسمين'}</span>
 <div class="meta">بدء: ${fmtD(r.start)} · أيام التسمين: <b>${r.days}</b></div>
 <div class="meta">وزن البدء: <b>${f(r.w0,1)}</b> كغ · ${r.sold?'وزن البيع':'آخر وزن'}: <b>${f(r.w1,1)}</b> كغ${r.lastDate&&!r.sold?' ('+fmtD(r.lastDate)+')':''} · الزيادة: <b>${f(r.adg)}</b> كغ/يوم</div>
 <div class="meta">شراء: ${usd(r.buy)} + علاجات: ${usd(r.tr)} = التكلفة المنقولة <b>${usd(r.carried)}</b>${r.feed!=null?' · علف موزّع: <b>'+usd(r.feed)+'</b>':''}</div>
 ${r.sold?`<div class="meta">بيع: <b>${usd(r.sale)}</b> · الربح قبل العلف: <b>${r.profitBF==null?'—':usd(r.profitBF)}</b>${r.profit!=null?' · بعد العلف: <b>'+usd(r.profit)+'</b>':''}</div>`:''}</div>`).join('')}</div>`:`<p class="empty">ما في ${nm} بعد.</p>`}`;
 {const p=document.getElementById('pfk');if(p)p.onclick=openProfit;bindKpis($('#view'))}
 document.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>{TAB=b.dataset.ft;fatView()})}
