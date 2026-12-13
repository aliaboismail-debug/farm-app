/* مزامنة خطة التغذية مع «توزيع العلف»: بتكتب سجلات توزيع (auto) عند كل زيادة (14 يوم) أو تغيير وزن/إعدادات */
import {D} from '../state.js';
import {dbPut,dbAll,setSet} from '../data/db.js';
import {today,num} from '../domain/format.js';
import {activeCalf,calc,calcParams,plans,plantKind,plantMixStart,rationRec,stepDates,weightAt} from '../domain/rplan.js';
import {lastW} from '../domain/animals.js';
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>x.mix===b[i].mix&&Math.abs(num(x.kg)-num(b[i].kg))<0.005);
export const paramsOf=p=>({system:p.system,over:p.over,regime:p.regime==='int'?'int':'norm'});
/* عجل واحد: بيرجّع السجلات الجديدة */
export async function syncPlan(tag){
 const plan=plans()[tag],a=activeCalf(tag);if(!plan||!plan.active||!a||!lastW(a))return[];
 const t=today(),out=[];let ex=D.rations.filter(r=>r.tag===tag&&r.auto).sort((x,y)=>(x.date||'').localeCompare(y.date||'')||num(x.id)-num(y.id));
 const put=async rec=>{rec.id=await dbPut('rations',rec);ex.push(rec);out.push(rec)};
 const fixed=plan.over&&plan.over.kg&&Object.values(plan.over.kg).some(v=>num(v)>0);
 for(const s of stepDates(a,plan,t)){const last=ex[ex.length-1];if(ex.some(r=>r.date===s.date)||(last&&s.date<last.date))continue;
  const c=calc(s.w,calcParams(plan,a,s.date));if(!c.ok)continue;const rec=rationRec(a,plan,c,s.date);if(last&&same(last.parts,rec.parts))continue;await put(rec)}
 const cur=calc(weightAt(a,t,plan.growth).w,calcParams(plan,a,t));
 if(cur.ok){const rec=rationRec(a,plan,cur,t),last=ex[ex.length-1];if(!last||(!same(last.parts,rec.parts)&&!(fixed&&false))){if(last&&last.date===t){rec.id=last.id;await dbPut('rations',rec);ex[ex.length-1]=rec;out.push(rec)}else await put(rec)}}
 if(plantKind(plan.conc)&&!plan.mixStart){const ms=plantMixStart(a,plan,t);if(ms&&ms<=t){const P={...plans()};if(P[tag]){P[tag]={...P[tag],mixStart:ms};await setSet('rplan',P)}}}
 if(out.length)D.rations=await dbAll('rations');return out}
export async function syncAll(){const all=[];for(const tag of Object.keys(plans())){try{all.push(...await syncPlan(tag))}catch{/* تجاهل */}}return all}
/* إيقاف الخطة: سجل بكمية 0 بتاريخ اليوم */
export async function stopPlan(tag){const P={...plans()};if(!P[tag])return;P[tag]={...P[tag],active:false};await setSet('rplan',P);
 const ex=D.rations.filter(r=>r.tag===tag&&r.auto).sort((x,y)=>(x.date||'').localeCompare(y.date||'')||num(x.id)-num(y.id)),last=ex[ex.length-1];
 if(last&&num(last.kgPerDay)>0){const rec={date:today(),tag,mix:last.mix,kgPerDay:0,auto:1};if(last.date===today())rec.id=last.id;await dbPut('rations',rec);D.rations=await dbAll('rations')}}
