/* المعدات والآليات وسجل الصيانة والأعطال: ملخص وتنبيهات (بدون واجهة) */
import {D} from '../state.js';
import {dayDiff,today} from './format.js';
const nm=s=>String(s||'').trim();
export const SOON_DAYS=7;
/* عطل مفتوح = سجل «عطل» حالتو مو «تم الإصلاح» */
export const openFaults=()=>D.eqlog.filter(r=>r.kind==='عطل'&&r.status!=='تم الإصلاح');
export function equipSummary(){const t=today(),ord=(a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id;
 return D.equip.map(e=>{const logs=D.eqlog.filter(r=>nm(r.equip)===nm(e.name)).sort(ord),faults=logs.filter(r=>r.kind==='عطل'&&r.status!=='تم الإصلاح'),
  maint=logs.filter(r=>r.kind==='صيانة دورية'||r.kind==='إصلاح'||r.kind==='قطع غيار'),last=maint.length?maint[maint.length-1].date:'',
  due=logs.filter(r=>r.nextDue).map(r=>r.nextDue).sort().pop()||'',dueLate=due&&due<t,dueSoon=due&&due>=t&&dayDiff(t,due)<=SOON_DAYS;
  return{e,faults:faults.length,last,due,dueLate:!!dueLate,dueSoon:!!dueSoon,logs:logs.length}})}
export const equipAlerts=()=>equipSummary().filter(s=>s.faults>0||s.dueLate||s.dueSoon);
