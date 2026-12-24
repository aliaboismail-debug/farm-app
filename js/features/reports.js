/* صفحة الملخصات والرسوم: دخل ومصاريف وصافي لكل شهر، ومقارنة آخر 6 أشهر */
import {lastMonths,monthReport,curYM} from '../domain/reports.js';
import {esc,MONTHS,usd} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {barChart,monLbl} from '../ui/charts.js';
import {ic} from '../ui/icons.js';
let YM=null;
export function reportsView(){
 const ym=YM||curYM(),[y,m]=ym.split('-').map(Number),mv=n=>{const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
 const R=monthReport(ym),ms=lastMonths(ym,6),S=ms.map(monthReport),cl=v=>Math.max(0,v);
 const costs=[['شراء حيوانات',R.buy,'#8e6b3e'],['علف',R.feed,'#c9a227'],['علاج وتطعيم',R.treat,'#2c7a8c'],['تلقيح',R.ins,'#a05195'],['عمال',R.labor,'#6b7a8f'],['مصاريف عامة',R.exp,'#b5651d']],ctot=costs.reduce((s,c)=>s+c[1],0)||1;
 $('#view').innerHTML=`<h2 class="ph">${ic('chart',26)}الملخصات والرسوم</h2>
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
 $('#rn').onclick=()=>{YM=mv(-1);reportsView()};$('#rp').onclick=()=>{YM=mv(1);reportsView()}}
