/* تقرير شهري مفصل لعامل: الحضور والغياب والتأخير والمكافآت والخصومات والسلف والدفعات والصافي */
import {workerReport,workerBalance} from '../domain/workers.js';
import {D} from '../state.js';
import {esc,fmtD,MONTHS,syp,today} from '../domain/format.js';
import {printDlg} from '../services/share.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const lines=(t,L,sign)=>L.length?`<div class="meta"><b>${t}</b></div>`+L.map(r=>`<div class="meta">${fmtD(r.d)} · ${sign}${syp(r.amount)}${r.notes?' · '+esc(r.notes):''}</div>`).join(''):'';
export function openWorkerReport(name,ym=today().slice(0,7)){
 const w=D.workers.find(x=>x.name===name);if(!w)return;
 const [y,m]=ym.split('-').map(Number),mv=n=>{const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
 const R=workerReport(w,ym),c=R.counts,b=workerBalance(w),M=R.money,tot=L=>L.reduce((s,r)=>s+r.amount,0);
 const cnt=[['دوام كامل',c['دوام']],['دوام جزئي',c['دوام جزئي']],['غياب',c['غياب']],['إجازة',c['إجازة']],['مرضي',c['مرضي']],['جمع',c['جمعة']],['عطل رسمية',c['عطلة رسمية']],['بعد انتهاء الخدمة',c['انتهت الخدمة']]].filter(x=>x[1]);
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>${ic('user',22)} تقرير ${esc(w.name)}</h3>
 <div class="seg"><button type="button" id="rn">${ic('chevron',16)}</button><button type="button" class="on" style="flex:3">${MONTHS[m-1]} ${y}</button><button type="button" id="rp">${ic('chevron',16)}</button></div>
 <div class="note">${esc(R.mode==='مياومة'?'مع عطلة':R.mode)} · راتب <b>${esc(R.period)}</b>: ${syp(R.salary)}${R.period==='شهري'?' / شهر':R.period==='أسبوعي'?' / أسبوع':' / يوم'}${R.rate?' · أجر اليوم المحسوب '+syp(R.rate):''}</div>
 <div class="card" style="margin:8px 0;padding:10px"><b>الأيام</b><div class="meta">${cnt.length?cnt.map(([t,n])=>t+': <b>'+n+'</b>').join(' · '):'ما في أيام بهالشهر'}</div><div class="meta">أيام مدفوعة: <b>${Math.round(R.days*100)/100}</b>${R.lateHours?' · ساعات التأخير: <b>'+R.lateHours+'</b>':''}</div></div>
 ${R.odd.length?`<div class="card" style="margin:8px 0;padding:10px"><b>أيام فيها شي</b>${R.odd.map(o=>`<div class="meta">${fmtD(o.d)} · ${o.k}${o.k==='دوام جزئي'||o.k==='مرضي'?' ('+Math.round(o.f*100)+'%)':''}${o.late?' · تأخير '+o.late+' ساعة':''} · ${syp(o.pay)}</div>`).join('')}</div>`:''}
 <div class="card" style="margin:8px 0;padding:10px"><b>الحساب</b>
 <div class="meta">أجر الأيام: <b>${syp(R.accrual)}</b></div>${lines('مكافآت',M.bonus,'+')}${lines('خصومات',M.ded,'−')}${lines('سلف',M.adv,'')}${lines('خصم سلفة من الراتب',M.advBack,'−')}${lines('دفعات',M.pay,'−')}
 <div class="meta">صافي الشهر (قبل الدفعات): <b>${syp(R.accrual+tot(M.bonus)-tot(M.ded)-tot(M.advBack))}</b> · متبقي بعد الدفعات: <b>${syp(R.month.net)}</b></div>
 <div class="meta">الرصيد الكلي المستحق: <b>${syp(b.due)}</b>${b.advBal?' (سلفة غير مسددة '+syp(b.advBal)+')':''}</div></div>
 <div class="acts"><button type="button" class="btn ghost" id="rpr">${ic('print',18)} طباعة / PDF</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 $('#rn',dlg()).onclick=()=>openWorkerReport(name,mv(-1));$('#rp',dlg()).onclick=()=>openWorkerReport(name,mv(1));$('#rpr',dlg()).onclick=printDlg;
 showDlg()}
