/* كشف رواتب شهري لكل العمال مع تنقل بين الأشهر */
import {laborMonthUSD,workerMonth,workerBalance} from '../domain/workers.js';
import {D} from '../state.js';
import {esc,MONTHS,syp,today,usd} from '../domain/format.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {openWorkerReport} from './wreport.js';
export function openPayroll(ym=today().slice(0,7)){
 const [y,m]=ym.split('-').map(Number),mv=n=>{const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
 const rows=D.workers.filter(w=>w.startDate&&w.startDate.slice(0,7)<=ym).map(w=>({w,m:workerMonth(w,ym),b:workerBalance(w)}));
 const T=rows.reduce((s,r)=>({a:s.a+r.m.accrual,d:s.d+r.m.ded,p:s.p+r.m.pay,n:s.n+r.m.net}),{a:0,d:0,p:0,n:0});
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>كشف الرواتب</h3>
 <div class="seg"><button type="button" id="pn">${ic('chevron',16)}</button><button type="button" class="on" style="flex:3">${MONTHS[m-1]} ${y}</button><button type="button" id="pp">${ic('chevron',16)}</button></div>
 ${rows.length?rows.map(({w,m:r,b})=>`<div class="card" style="margin:8px 0;padding:10px"><b>${esc(w.name)}</b> <small>(${Math.round(r.days*100)/100} يوم مدفوع)</small> <button type="button" class="btn gold sm wrp" data-n="${esc(w.name)}" style="padding:4px 16px;float:left;font-weight:800">>تقرير</button>
 <div class="meta">أجر الأيام: <b>${syp(r.accrual)}</b>${r.bonus?' · مكافآت: '+syp(r.bonus):''}${r.ded?' · خصومات: '+syp(r.ded):''}${r.advBack?' · خصم سلفة: '+syp(r.advBack):''}${r.pay?' · مدفوع: '+syp(r.pay):''}</div>
 <div class="meta">متبقي لهالشهر: <b>${syp(r.net)}</b> · الصافي المستحق الآن: <b>${syp(b.due)}</b>${b.advBal?' <small>(سلفة '+syp(b.advBal)+')</small>':''}</div></div>`).join(''):'<p class="mempty">ما في عمال لهالشهر.</p>'}
 <div class="note">المجموع: مستحق <b>${syp(T.a)}</b> · خصومات ${syp(T.d)} · مدفوع ${syp(T.p)} · تكلفة الشهر <b>${usd(laborMonthUSD(ym))}</b></div>
 <div class="acts"><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 dlg().querySelectorAll('.wrp').forEach(b=>{b.onclick=()=>openWorkerReport(b.dataset.n,ym)});
 $('#pn',dlg()).onclick=()=>openPayroll(mv(-1));$('#pp',dlg()).onclick=()=>openPayroll(mv(1));
 showDlg()}
