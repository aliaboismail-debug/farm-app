/* صفحة الملخصات والرسوم: دخل ومصاريف وصافي لكل شهر، ومقارنة آخر 6 أشهر */
import {lastMonths,monthReport,curYM} from '../domain/reports.js';
import {esc,MONTHS,usd} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {barChart,monLbl} from '../ui/charts.js';
import {ic} from '../ui/icons.js';
import {D,S} from '../state.js';
import {dashData,overdue} from '../domain/dashboard.js';
import {profitReport} from '../domain/profit.js';
import {fmtD,today} from '../domain/format.js';
import {isSold} from '../domain/animals.js';
import {purposeOf} from '../domain/gain.js';
import {printDlg} from '../services/share.js';
import {showDlg} from '../ui/dialog.js';
import {dlg,toast} from '../ui/dom.js';
const sg=v=>(v<0?'−':'')+usd(Math.abs(v));
/* ملخص المزرعة: نفس الأرقام للشاشة والطباعة والمشاركة */
function farmSummary(){
 const R=profitReport(),X=dashData(),M=monthReport(curYM()),live=D.animals.filter(a=>!isSold(a)&&!a.arch),by={};
 live.forEach(a=>{const k=purposeOf(a);by[k]=(by[k]||0)+1});
 const secs=[...R.sections,...(R.hasOther?[R.other]:[])].filter(s=>s.liveN+s.soldN+s.deadN>0);
 const sec=(t,rows)=>({t,rows});
 return[
  sec('الحيوانات',[['الموجود بالمزرعة',live.length+' رأس'],...secs.map(s=>['• '+s.label,s.liveN+' موجود · '+s.soldN+' مباع'+(s.deadN?' · '+s.deadN+' نافق':'')])]),
  sec('الشهر الحالي',[['الدخل',usd(M.income)],['المصاريف',usd(M.cost)],['الصافي',sg(M.net)]]),
  sec('الحسابات',[['إجمالي التكاليف المسجّلة',usd(X.total)],['الديون المستحقة (علف وصيدليات)',usd(X.debts||0)]]),
  sec('صافي الربح (المحقق من المبيعات)',[...secs.map(s=>['• '+s.label,sg(s.net)]),['صافي المزرعة',sg(R.net)]]),
  sec('تنبيهات',[['جرعات متأخرة',overdue().length+'']])]}
function summaryText(){const fn=S.farmName||'المزرعة';return ['*ملخص '+(/^مزرعة/.test(fn)?fn:'مزرعة '+fn)+' — '+fmtD(today())+'*',...farmSummary().flatMap(s=>['','▪ '+s.t,...s.rows.map(r=>r[0]+': '+r[1])])].join('\n')}
export function openFarmSummary(){
 const fn=S.farmName||'المزرعة';
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>${ic('chart',22)} ملخص المزرعة</h3><div id="fsum"><div class="note"><b>${esc(/^مزرعة/.test(fn)?fn:'مزرعة '+fn)}</b> · ${fmtD(today())}</div>${farmSummary().map(s=>`<div class="card" style="margin:8px 0;padding:10px"><b>${s.t}</b>${s.rows.map(r=>`<div class="meta">${esc(r[0])}: <b>${esc(r[1])}</b></div>`).join('')}</div>`).join('')}</div>
 <div class="acts"><button type="button" class="btn" id="fss">${ic('share',18)} إرسال</button><button type="button" class="btn ghost" id="fsp">${ic('print',18)} طباعة / PDF</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 $('#fsp',dlg()).onclick=printDlg;
 $('#fss',dlg()).onclick=async()=>{const x=summaryText();try{if(navigator.share){await navigator.share({title:'ملخص المزرعة',text:x});return}}catch(e){if(e&&e.name==='AbortError')return}
  const w=window.open('https://wa.me/?text='+encodeURIComponent(x),'_blank');if(!w){try{await navigator.clipboard.writeText(x);toast('اننسخ الملخص، الصقو بأي تطبيق')}catch(e){toast('ما قدرت أشارك')}}};
 showDlg()}
let YM=null;
export function reportsView(){
 const ym=YM||curYM(),[y,m]=ym.split('-').map(Number),mv=n=>{const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
 const R=monthReport(ym),ms=lastMonths(ym,6),S=ms.map(monthReport),cl=v=>Math.max(0,v);
 const costs=[['شراء حيوانات',R.buy,'#8e6b3e'],['علف',R.feed,'#c9a227'],['علاج وتطعيم',R.treat,'#2c7a8c'],['تلقيح',R.ins,'#a05195'],['عمال',R.labor,'#6b7a8f'],['مصاريف عامة',R.exp,'#b5651d']],ctot=costs.reduce((s,c)=>s+c[1],0)||1;
 $('#view').innerHTML=`<h2 class="ph">${ic('chart',26)}الملخصات والرسوم</h2>
 <div class="acts" style="margin:6px 0"><button type="button" class="btn gold" id="rsum">${ic('print',18)} طباعة / إرسال ملخص المزرعة</button></div>
 <div class="seg"><button type="button" id="rn">${ic('chevron',16)}</button><button type="button" class="on" style="flex:3">${MONTHS[m-1]} ${y}</button><button type="button" id="rp">${ic('chevron',16)}</button></div>
 <div class="kpis"><div class="kpi"><small>الدخل</small><b>${usd(R.income)}</b></div><div class="kpi"><small>المصاريف</small><b>${usd(R.cost)}</b></div><div class="kpi ${R.net<0?'bad':''}"><small>الصافي</small><b>${usd(R.net)}</b></div></div>
 <div class="card" style="margin:10px 0;padding:12px"><b>الدخل</b>
  <div class="meta">حليب: <b>${usd(R.milk)}</b> (${Math.round(R.milkKg*10)/10} كغ)</div>
  <div class="meta">بيع حيوانات: <b>${usd(R.sales)}</b> (${R.soldCount} حيوان)</div>${R.other>0?`<div class="meta">إيرادات أخرى (روث…): <b>${usd(R.other)}</b></div>`:''}</div>
 <div class="card" style="margin:10px 0;padding:12px"><b>المصاريف</b>${costs.map(([n,v,c])=>`<div class="meta"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c}"></i> ${n}: <b>${usd(v)}</b> <small>(${Math.round(v/ctot*100)}%)</small></div>`).join('')}</div>
 <div class="card" style="margin:10px 0;padding:12px"><b>الدخل مقابل المصاريف — آخر 6 أشهر</b>${barChart({labels:ms.map(monLbl),series:[{n:'الدخل',c:'#1f5d3a',v:S.map(x=>cl(x.income))},{n:'المصاريف',c:'#c9a227',v:S.map(x=>cl(x.cost))}],fmt:usd,title:'الدخل مقابل المصاريف'})}
  <div class="legend"><span><i style="background:#1f5d3a"></i>الدخل</span><span><i style="background:#c9a227"></i>المصاريف</span></div></div>
 <div class="card" style="margin:10px 0;padding:12px"><b>تفصيل المصاريف — آخر 6 أشهر</b>${barChart({labels:ms.map(monLbl),stack:1,series:[0,1,2,3,4,5].map(i=>({n:costs[i][0],c:costs[i][2],v:S.map(x=>cl([x.buy,x.feed,x.treat,x.ins,x.labor,x.exp][i]))})),fmt:usd,title:'تفصيل المصاريف'})}
  <div class="legend">${costs.map(c=>`<span><i style="background:${c[2]}"></i>${c[0]}</span>`).join('')}</div></div>
 ${R.sold.length?`<div class="card" style="margin:10px 0;padding:12px"><b>الحيوانات المباعة بهالشهر</b>${R.sold.map(x=>`<div class="meta"><span class="tg">${esc(x.tag)}</span> بيع ${usd(x.sale)} · ربح قبل العلف ${x.profit===null?'—':usd(x.profit)}</div>`).join('')}</div>`:''}
 <div class="note">الصافي = الدخل − المصاريف المدفوعة أو المسجلة بالشهر. شراء الحيوانات ومصاريف العلف داخلة بالمصاريف يوم تسجيلها، فشهر الشراء الكبير بيطلع سالب. للربح الحقيقي لكل حيوان شوف «ربح المباع» بالرئيسية، ولكل بقرة «ربحية الأبقار» بصفحة الحليب.</div>`;
 $('#rsum').onclick=openFarmSummary;$('#rn').onclick=()=>{YM=mv(-1);reportsView()};$('#rp').onclick=()=>{YM=mv(1);reportsView()}}
