/* نظام تغذية العجول حسب الوزن (للعجول فقط): مادة جافة % من الوزن → مركّز/مالئ → كغ طازج → وجبات + تنبؤ كل 14 يوم (بدون DOM) */
import {D,S} from '../state.js';
import {num,addDays,dayDiff,today} from './format.js';
import {feedPrice} from './mixes.js';
import {isSold,lastW} from './animals.js';
export const STEP_DAYS=14,MIN_W=60,SILAGE_FROM=150;
/* جدول المراحل الافتراضي (قابل للتعديل): من وزن، % مادة جافة من الوزن، حصة المركّز % (نظام التبن) */
export const STAGES=[{from:60,dm:3.0,conc:75},{from:100,dm:2.8,conc:75},{from:200,dm:2.7,conc:80},{from:300,dm:2.5,conc:85},{from:400,dm:2.4,conc:88}];
/* نظام السيلاج والدريس: مركّز 45 + سيلاج 45 + تبن 5 + دريس 5 (من مادة جافة) */
export const SILAGE_SHARES={conc:45,silage:45,straw:5,hay:5};
export const DM_DEFAULT={conc:89,straw:90,silage:33,hay:89};
export const ROLE_NAMES={conc:'المركّز',straw:'تبن القمح',silage:'السيلاج',hay:'الدريس'};
export const stages=()=>Array.isArray(S.rstages)&&S.rstages.length?S.rstages.map(x=>({from:num(x.from),dm:num(x.dm),conc:num(x.conc)})).sort((a,b)=>a.from-b.from):STAGES;
export const dmPct=()=>({...DM_DEFAULT,...(S.rdm||{})});
export function stageOf(w){const t=stages();if(!(w>=t[0].from))return null;let r=t[0];for(const s of t)if(w>=s.from)r=s;return r}
/* وجبات: 4 = 30 + الباقي بالتساوي، 5 = 25 + الباقي بالتساوي */
export const mealSplit=n=>({1:[100],2:[50,50],3:[40,30,30],4:[30,70/3,70/3,70/3],5:[25,18.75,18.75,18.75,18.75]}[n]||[100]);
export const MEAL_TIMES={1:['07:00'],2:['07:00','17:00'],3:['06:00','13:00','19:00'],4:['06:00','11:00','16:00','20:00'],5:['06:00','10:00','14:00','18:00','21:00']};
/* ندعم العجل فقط (النوع «عجل» أو فاضي)، مو بكيرة/بقرة/ثور */
export const isCalf=a=>!!a&&(!a.type||a.type==='عجل');
/* الحساب لوزن معيّن. p: {system:'straw'|'silage', over:{intake,conc,kg:{role:kg}}} */
export function calc(w,p){
 const st=stageOf(w);if(!st)return{ok:false,reason:w>0?'الوزن أقل من '+MIN_W+' كغ: العجل غالباً على الحليب والبادئ، النظام ما بينطبق.':'ما في وزن مسجّل للعجل.'};
 const dm=dmPct(),o=p.over||{},intake=num(o.intake)>0?num(o.intake):st.dm;
 let system=p.system==='silage'?'silage':'straw',note='';
 if(system==='silage'&&w<SILAGE_FROM){system='straw';note='السيلاج مو مناسب تحت '+SILAGE_FROM+' كغ: انحسب بنظام التبن.'}
 const dmTot=w*intake/100;
 let sh=system==='silage'?{...SILAGE_SHARES}:{conc:num(o.conc)>0?num(o.conc):st.conc};
 if(system==='straw')sh.straw=100-sh.conc;
 const parts=Object.keys(sh).map(role=>{const dmKg=dmTot*sh[role]/100,fresh=dmKg/(dm[role]/100),fo=o.kg&&num(o.kg[role])>0?num(o.kg[role]):null;return{role,share:sh[role],dmKg,kg:fo!==null?fo:fresh,auto:fresh,manual:fo!==null}});
 return{ok:true,stage:st,intake,dmTot,system,note,parts,kg:parts.reduce((s,x)=>s+x.kg,0)}}
/* وزن العجل بتاريخ d: آخر وزن فعلي + نمو متوقع بخطوات كل 14 يوم */
export function weightAt(a,d,growth){const l=lastW(a);if(!l)return{w:0,base:null,step:0};const days=Math.max(0,dayDiff(l.date,d)),k=Math.floor(days/STEP_DAYS);return{w:l.w+num(growth)*STEP_DAYS*k,base:l.date,step:k,stepDate:addDays(l.date,k*STEP_DAYS)}}
/* توزيع الوجبات: لكل وجبة وقتها وكميات المواد */
export function meals(c,n){const sp=mealSplit(n),tm=MEAL_TIMES[n]||MEAL_TIMES[1];return sp.map((pc,i)=>({i,time:tm[i],pct:pc,parts:c.parts.map(x=>({role:x.role,kg:x.kg*pc/100}))}))}
/* سعر كغ مادة: اسمها من إعدادات الخطة */
export const partName=(plan,role)=>role==='conc'?plan.conc:plan.items&&plan.items[role];
export function partPrice(plan,role,day){const nm=partName(plan,role);const p=nm?feedPrice(nm,day||today()):null;return p?p.perKg:0}
export const costOf=(plan,parts,day)=>parts.reduce((s,x)=>s+x.kg*partPrice(plan,x.role,day),0);
export const plans=()=>(S.rplan&&typeof S.rplan==='object')?S.rplan:{};
/* سجل التوزيع المقابل للخطة */
export function rationRec(a,plan,c,date){const parts=c.parts.map(x=>({mix:partName(plan,x.role)||ROLE_NAMES[x.role],kg:Math.round(x.kg*100)/100,role:x.role}));return{date,tag:a.tag,mix:parts[0].mix,kgPerDay:Math.round(c.kg*100)/100,parts,auto:1}}
/* تواريخ الخطوات من أول يوم بالخطة لحد اليوم */
export function stepDates(a,plan,upTo){const l=lastW(a);if(!l)return[];const from=plan.start>l.date?plan.start:l.date;const out=[];for(let k=0;;k++){const d=addDays(l.date,k*STEP_DAYS);if(d>upTo)break;if(d>=from)out.push({date:d,w:weightAt(a,d,plan.growth).w})}return out}
export const activeCalf=tag=>D.animals.find(a=>a.tag===tag&&!isSold(a)&&!a.arch&&isCalf(a));
