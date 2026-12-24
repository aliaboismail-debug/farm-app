/* ربحية كل بقرة: دخل حليبها مقابل علفها الموزّع */
import {cowMilk} from '../domain/milk.js';
import {sectionNet} from '../domain/profit.js';
import {D} from '../state.js';
import {breedAll} from '../domain/breeding.js';
import {esc,fmtD,usd} from '../domain/format.js';
import {showDlg} from '../ui/dialog.js';
import {bindKpis,curKpis} from './market.js';
import {dlg} from '../ui/dom.js';
const dryOf=a=>{const d=breedAll().find(x=>x.tag===a.tag&&x.kind==='dry');return d?`<div class="meta">موعد التجفيف: <b>${fmtD(d.due)}</b> ${d.late>0?'(فات بـ '+d.late+' يوم)':'(بعد '+(-d.late)+' يوم)'}</div>`:''};
export function openCows(){
 const rows=D.animals.map(a=>({a,c:cowMilk(a)})).filter(x=>x.c).sort((x,y)=>y.c.net-x.c.net);
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>ربحية الأبقار</h3><small>دخل الحليب مقابل العلف الموزّع (من «توزيع العلف») بنفس فترة تسجيل الحليب لكل بقرة. تسجيلات الحليب بخانة «الكل» ما بتنحسب لبقرة معيّنة.</small>
 <div class="note">صافي ربح أبقار الحليب (حليب − علف وعلاج وتلقيح): <b>${(()=>{const n=sectionNet('بقرة حليب').net;return (n<0?'−':'')+usd(Math.abs(n))})()}</b></div>
 ${curKpis(['بقرة حليب'])}
 ${rows.length?rows.map(({a,c})=>`<div class="card" style="margin:8px 0;padding:10px"><b><span class="tg">${esc(a.tag)}</span></b> <small>${fmtD(c.from)} → ${fmtD(c.to)}</small>
 <div class="meta">حليب: <b>${Math.round(c.kg)} كغ</b> = <b>${usd(c.inc)}</b> · أيام الحلب: <b>${c.days}</b> · المتوسط: <b>${Math.round(c.avg*10)/10} كغ/يوم</b></div>${dryOf(a)}
 <div class="meta">${c.hasFeed?`علف: <b>${usd(c.feed)}</b> (${Math.round(c.feedKg)} كغ) · الصافي: <b>${usd(c.net)}</b> · تكلفة علف الكغ: ${usd(c.perKg)}`:'لا يوجد توزيع علف لهالفترة'}</div></div>`).join(''):'<p class="mempty">سجّل حليب باسم بقرة لتظهر هون.</p>'}
 <div class="acts"><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 bindKpis(dlg());
 showDlg()}
