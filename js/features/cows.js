/* ربحية كل بقرة: دخل حليبها مقابل علفها الموزّع */
import {cowMilk} from '../domain/milk.js';
import {D} from '../state.js';
import {esc,fmtD,usd} from '../domain/format.js';
import {showDlg} from '../ui/dialog.js';
import {dlg} from '../ui/dom.js';
export function openCows(){
 const rows=D.animals.map(a=>({a,c:cowMilk(a)})).filter(x=>x.c).sort((x,y)=>y.c.net-x.c.net);
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>ربحية الأبقار</h3><small>دخل الحليب مقابل العلف الموزّع (من «توزيع العلف») بنفس فترة تسجيل الحليب لكل بقرة. تسجيلات الحليب بخانة «الكل» ما بتنحسب لبقرة معيّنة.</small>
 ${rows.length?rows.map(({a,c})=>`<div class="card" style="margin:8px 0;padding:10px"><b><span class="tg">${esc(a.tag)}</span></b> <small>${fmtD(c.from)} → ${fmtD(c.to)}</small>
 <div class="meta">حليب: <b>${Math.round(c.kg)} كغ</b> = <b>${usd(c.inc)}</b></div>
 <div class="meta">${c.hasFeed?`علف: <b>${usd(c.feed)}</b> (${Math.round(c.feedKg)} كغ) · الصافي: <b>${usd(c.net)}</b> · تكلفة علف الكغ: ${usd(c.perKg)}`:'لا يوجد توزيع علف لهالفترة'}</div></div>`).join(''):'<p class="mempty">سجّل حليب باسم بقرة لتظهر هون.</p>'}
 <div class="acts"><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 showDlg()}
