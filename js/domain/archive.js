/* الأرشيف: الشي المخلّص بيختفي من القوائم بس (ما بينحذف ولا بينشال من الحسابات). بدون واجهة */
import {D} from '../state.js';
import {supplierBalances,tKind,unpaidDebts} from './accounts.js';
import {isArch} from './animals.js';
import {dueAll} from './dashboard.js';
import {addDays,fmtD,num,today} from './format.js';
import {insOf} from './pedigree.js';
import {stockSummary} from './stock.js';
export const KEEP_DAYS=30,CALF_MONTHS=6;
const sixAgo=t=>{const d=new Date(t+'T00:00:00'),day=d.getDate();d.setMonth(d.getMonth()-CALF_MONTHS);if(d.getDate()!==day)d.setDate(0);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
/* المدة بين تاريخين: «9 شهر و 4 يوم» */
export function span(a,b){const x=new Date(a+'T00:00:00'),y=new Date(b+'T00:00:00');let m=(y.getFullYear()-x.getFullYear())*12+y.getMonth()-x.getMonth(),d=y.getDate()-x.getDate();
 if(d<0){m--;d=Math.max(0,d+new Date(y.getFullYear(),y.getMonth(),0).getDate())}return (m?m+' شهر و ':'')+d+' يوم'}
/* Map(رقم السجل ← سبب الأرشفة) */
export function archMap(k){const m=new Map(),t=today(),old=addDays(t,-KEEP_DAYS),gone=new Set(D.animals.filter(isArch).map(a=>a.tag));
 if(k==='inseminations')for(const i of D.inseminations){
  const c=D.calvings.filter(x=>x.tag===i.tag&&x.date&&i.date&&x.date>=i.date).sort((a,b)=>a.date.localeCompare(b.date))[0];
  if(c){const p=insOf(i.tag,c.date);m.set(i.id,p&&p.id===i.id?'ولدت بعد '+span(i.date,c.date)+' من التلقيح ('+fmtD(c.date)+')':'انتهى: صارت ولادة بعدو ('+fmtD(c.date)+')')}
  else if(gone.has(i.tag))m.set(i.id,'الحيوان بالأرشيف')}
 if(k==='calvings'){const six=sixAgo(t);for(const c of D.calvings){if(c.status==='نافق')m.set(c.id,'مولود نافق');else if(c.date&&c.date<=six)m.set(c.id,'مضى على الولادة '+CALF_MONTHS+' شهور أو أكتر')}}
 if(k==='treatments'){const un=unpaidDebts(),due=new Set(dueAll().map(x=>x.id));
  for(const r of D.treatments){if(un.has(r.id))continue;
   if(gone.has(r.tag))m.set(r.id,'الحيوان بالأرشيف');
   else if(r.date&&r.date<=old&&!due.has(r.id)&&!(num(r.withdrawDays)>0&&addDays(r.date,num(r.withdrawDays))>=t))m.set(r.id,tKind(r)==='دفعة على الحساب'?'دفعة قديمة':'خلص ومدفوع')}}
 if(k==='stock'){const done=finishedItems();for(const r of D.stock)if(done.has(String(r.item||'').trim()))m.set(r.id,'خلص من المخزون')}
 if(k==='feed'){const b=supplierBalances();for(const f of D.feed)if(f.date&&f.date<=old&&Math.abs(b[f.supplier||'—']||0)<0.005)m.set(f.id,'حساب المورد مسكّر')}
 return m}
/* صنف رصيدو صفر وما إلو حد أدنى (اللي إلو حد أدنى بيضل ضاهر كتنبيه) */
export const finishedItems=()=>new Set(stockSummary().filter(s=>s.qty<=1e-9&&!s.neg&&!(s.min>0)).map(s=>s.item));
