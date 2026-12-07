/* التلقيح والولادة: موعد الولادة المتوقع والتنبيهات (بدون واجهة) */
import {D} from '../state.js';
import {isSold} from './animals.js';
import {addDays,dayDiff,num,today} from './format.js';
export const DRY_DAYS=223;
export const RESULTS=['بانتظار الفحص','حامل','فاضية'];
/* موعد الولادة = تاريخ التلقيح + 9 أشهر (نفس قاعدة الشيت) */
export function calvingDue(date){if(!date)return '';const t=new Date(date+'T00:00:00'),d=t.getDate();t.setMonth(t.getMonth()+9);if(t.getDate()!==d)t.setDate(0);
 return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
/* هل ولدت البقرة بعد هالتلقيح؟ */
export const calvedAfter=i=>D.calvings.some(c=>c.tag===i.tag&&c.date>=i.date);
/* التلقيحات الفعّالة (حامل أو بانتظار الفحص، وما ولدت بعدها) */
export const activeIns=()=>D.inseminations.filter(i=>i.date&&i.result!=='فاضية'&&!calvedAfter(i)&&!D.animals.some(a=>a.tag===i.tag&&isSold(a)));
/* تنبيهات: فحص الحمل + الولادة. late>0 = متأخر، ≤0 = قادم */
export function breedAll(){const t=today(),out=[];
 activeIns().forEach(i=>{
  if((i.result||'بانتظار الفحص')==='بانتظار الفحص'&&num(i.checkDays)>0){const due=addDays(i.date,Math.round(num(i.checkDays)));out.push({id:i.id,tag:i.tag,kind:'check',label:'فحص حمل',due,late:dayDiff(due,t)})}
  const cd=calvingDue(i.date);out.push({id:i.id,tag:i.tag,kind:'calving',label:'ولادة متوقعة',due:cd,late:dayDiff(cd,t)});
  /* موعد التجفيف = التلقيح الناجح + 223 يوم (نفس الشيت) للأبقار اللي عندها سجل حليب، ويختفي إذا وقف الحلب فعلياً */
  if(i.result==='حامل'){const ml=D.milk.filter(o=>o.tag===i.tag&&o.date).map(o=>o.date).sort();
   if(ml.length){const dd=addDays(i.date,DRY_DAYS),stopped=dayDiff(ml[ml.length-1],t)>7&&t>dd;if(!stopped)out.push({id:i.id,tag:i.tag,kind:'dry',label:'موعد التجفيف (وقف الحلب)',due:dd,late:dayDiff(dd,t)})}}});
 return out.sort((a,b)=>b.late-a.late)}
/* تلقيح/ولادة بنافذة التنبيه: متأخر أو خلال days يوم */
export const breedAlerts=(days=30)=>breedAll().filter(x=>x.late>=-days);
export const breedUSD=tag=>D.inseminations.filter(i=>i.tag===tag).reduce((s,i)=>s+num(i.costUSD),0);
