/* نظام تغذية العجول حسب الوزن (للعجول فقط): مادة جافة % من الوزن → مركّز/مالئ → كغ طازج → وجبات + تنبؤ كل 14 يوم (بدون DOM) */
import {D,S} from '../state.js';
import {num,addDays,dayDiff,today} from './format.js';
import {feedItems,itemPrice} from './mixes.js';
import {isSold,lastW} from './animals.js';
export const STEP_DAYS=14,MIN_W=60,SILAGE_FROM=150;
/* جدول المراحل الافتراضي (قابل للتعديل): من وزن، % مادة جافة من الوزن، حصة المركّز % (نظام التبن) */
export const STAGES=[{from:60,dm:3.0,conc:75},{from:100,dm:2.8,conc:75},{from:200,dm:2.7,conc:80},{from:300,dm:2.5,conc:85},{from:400,dm:2.4,conc:88}];
/* نظام السيلاج والدريس: مركّز 45 + سيلاج 45 + تبن 5 + دريس 5 (من مادة جافة) */
export const SILAGE_SHARES={conc:45,silage:45,straw:5,hay:5};
export const DM_DEFAULT={conc:89,straw:90,silage:33,hay:89};
export const ROLE_NAMES={conc:'المركّز',conc2:'علف نبات 15–16%',straw:'تبن القمح',silage:'السيلاج',hay:'الدريس'};
export const lbl=x=>x.label||ROLE_NAMES[x.role]||x.role;
export const stages=()=>Array.isArray(S.rstages)&&S.rstages.length?S.rstages.map(x=>({from:num(x.from),dm:num(x.dm),conc:num(x.conc)})).sort((a,b)=>a.from-b.from):STAGES;
export const dmPct=()=>({...DM_DEFAULT,...(S.rdm||{})});
export function stageOf(w){const t=stages();if(!(w>=t[0].from))return null;let r=t[0];for(const s of t)if(w>=s.from)r=s;return r}
/* وجبات: 4 = 30 + الباقي بالتساوي، 5 = 25 + الباقي بالتساوي */
export const mealSplit=n=>({1:[100],2:[50,50],3:[40,30,30],4:[30,70/3,70/3,70/3],5:[25,18.75,18.75,18.75,18.75]}[n]||[100]);
export const MEAL_TIMES={1:['07:00'],2:['07:00','17:00'],3:['06:00','13:00','19:00'],4:['06:00','11:00','16:00','20:00'],5:['06:00','10:00','14:00','18:00','21:00']};
/* خطة التعليف بالأوزان بتنطبق على كل أنواع الحيوانات (عجل، بكيرة، بقرة، ثور). الاسم isCalf قديم وبقي حتى ما ننكسر */
export const isCalf=a=>!!a;
/* التسمين المكثف: جدول مرجعي (الحد الأعلى لكل مرحلة)، كغ/رأس/يوم مادة جافة، مركّز + تبن قمح فقط. بين وزنين متجاورين بنحسب خطياً */
export const INT_ROWS=[{w:100,c:2.9,s:0.4},{w:150,c:3.6,s:0.5},{w:200,c:4.7,s:0.6},{w:250,c:5.6,s:0.7},{w:300,c:6.4,s:0.8},{w:350,c:7.1,s:0.9},{w:400,c:8.1,s:1.1},{w:450,c:9.1,s:1.2},{w:500,c:10.1,s:1.3},{w:550,c:11.1,s:1.5},{w:600,c:12.1,s:1.6}];
export const intRows=()=>Array.isArray(S.rint)&&S.rint.length?S.rint.map(x=>({w:num(x.w),c:num(x.c),s:num(x.s)})).sort((a,b)=>a.w-b.w):INT_ROWS;
export const intBasis=()=>S.rintBasis==='fed'?'fed':'dm';
export const regimeDefault=()=>S.rregime==='int'?'int':'norm';
/* إرشادات المكثف حسب الوزن (من الدليل): بروتين العليقة الكلية، الطاقة، الألياف */
export const intGuide=w=>({cp:w<200?'16–18%':w<400?'13–15%':w<=550?'13–14%':'11–12% (إنهاء)',me:'12 ميغاجول/كغ مادة جافة أو أكتر (أكتر من 12 بالإنهاء)',fibre:'تبن قمح طويل 10–12% من المادة الجافة'});
export function calcInt(w,p){
 const rows=intRows();if(!(w>0))return{ok:false,reason:'ما في وزن مسجّل للعجل.'};
 if(w<rows[0].w)return{ok:false,reason:'جدول التسمين المكثف يبدأ من '+rows[0].w+' كغ. للأوزان الأقل استعمل النظام العادي.'};
 let lo=rows[0],hi=rows[0];for(let i=0;i<rows.length;i++)if(w>=rows[i].w){lo=rows[i];hi=rows[i+1]||rows[i]}
 const t=hi.w>lo.w?Math.min(1,(w-lo.w)/(hi.w-lo.w)):0,cK=lo.c+(hi.c-lo.c)*t,sK=lo.s+(hi.s-lo.s)*t,dm=dmPct(),o=p.over||{},fed=intBasis()==='fed';
 const per=(role,k)=>{const fo=o.kg&&num(o.kg[role])>0?num(o.kg[role]):null,fresh=fed?k:k/(dm[role]/100);return{role,share:0,dmKg:fed?k*dm[role]/100:k,kg:fo!==null?fo:fresh,auto:fresh,manual:fo!==null}};
 const parts=[per('conc',cK),per('straw',sK)],dmTot=parts.reduce((s,x)=>s+x.dmKg,0);parts.forEach(x=>{x.share=dmTot?x.dmKg/dmTot*100:0});
 return{ok:true,regime:'int',stage:{from:lo.w,dm:dmTot/w*100,conc:parts[0].share},intake:dmTot/w*100,dmTot,system:'straw',note:'',parts,kg:parts.reduce((s,x)=>s+x.kg,0)}}

/* ===== نظام علف النبات (من دليل التغذية بالصور): يشتغل تلقائياً لما يكون المركّز المختار «علف نبات 19%» أو «علف نبات 15–16%».
   كميات كما تُقدَّم (طازج) للرأس باليوم، الحد الأعلى لكل مرحلة. 19% لحد وزن الانتقال، بعدها خلط لمدة محددة، بعدها 15–16% ===== */
export const PLANT_ROWS=[{w:100,c:2.5,s:0.6},{w:150,c:3.7,s:0.8},{w:200,c:4.8,s:1.1},{w:250,c:5.7,s:1.3},{w:300,c:6.6,s:1.5},{w:350,c:7.4,s:1.8},{w:400,c:8.2,s:2.0},{w:450,c:8.8,s:2.2},{w:500,c:9.4,s:2.5},{w:600,c:10.2,s:2.8},{w:700,c:10.8,s:3.0},{w:800,c:11.5,s:3.3},{w:900,c:12.0,s:3.5},{w:1000,c:12.5,s:3.8}];
export const plantRows=()=>Array.isArray(S.rplant)&&S.rplant.length?S.rplant.map(x=>({w:num(x.w),c:num(x.c),s:num(x.s)})).sort((a,b)=>a.w-b.w):PLANT_ROWS;
export const plantCfg=()=>({switchW:300,mixDays:14,mixPct:50,...(S.rplantCfg||{})});
const normN=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
/* نوع علف النبات من اسمو: 'a' = 19% (طاقة 2850)، 'b' = 15–16% (طاقة 3000)، غير هيك null */
/* نظام علف النبات (19% ثم 15–16% تلقائياً) معطّل افتراضياً: المربي بيوزّع الخلطة اللي بيختارها متل ما هي. بيرجع يشتغل بس إذا انضبط S.plantSys=true */
export function plantKind(name){if(!S.plantSys)return null;const n=normN(name);if(!/نبات/.test(n))return null;if(/(^|\D)19(\D|$)|2850/.test(n))return'a';if(/(^|\D)1[56](\D|$)|3000/.test(n))return'b';return null}
export function plantNames(conc){const all=[...new Set([...feedItems(),...D.mixes.map(m=>m.name)])],o={a:'',b:''};for(const n of all){const k=plantKind(n);if(k&&!o[k])o[k]=n}const ck=plantKind(conc);if(ck)o[ck]=String(conc).trim();return o}
/* تاريخ بدء الخلط: المخزّن بالخطة، أو أول خطوة (كل 14 يوم) بيوصل فيها الوزن المتوقع لوزن الانتقال (ما قبل تاريخ بدء الخطة) */
export function plantMixStart(a,plan,d){if(plan.mixStart)return plan.mixStart;const l=lastW(a);if(!l)return null;const sw=plantCfg().switchW,g=num(plan.growth),n=Math.max(0,Math.floor(dayDiff(l.date,d)/STEP_DAYS));
 for(let k=0;k<=n;k++){if(l.w+g*STEP_DAYS*k>=sw){const x=addDays(l.date,k*STEP_DAYS);return plan.start&&plan.start>x?plan.start:x}}return null}
export function calcPlant(w,p){
 const rows=plantRows(),cfg=plantCfg(),o=p.over||{};if(!(w>0))return{ok:false,reason:'ما في وزن مسجّل للعجل.'};
 if(w<rows[0].w)return{ok:false,reason:'نظام علف النبات يبدأ من '+rows[0].w+' كغ. للأوزان الأقل غيّر العلف المركّز أو استعمل النظام العادي.'};
 let lo=rows[0],hi=rows[0];for(let i=0;i<rows.length;i++)if(w>=rows[i].w){lo=rows[i];hi=rows[i+1]||rows[i]}
 const t=hi.w>lo.w?Math.min(1,(w-lo.w)/(hi.w-lo.w)):0,cK=lo.c+(hi.c-lo.c)*t,sK=lo.s+(hi.s-lo.s)*t,dm=dmPct();
 let stage='a';if(w>=cfg.switchW){if(!p.date)stage='b';else{const ms=p.mixStart||p.date;stage=dayDiff(ms,p.date)>=cfg.mixDays?'b':'mix'}}
 const per=(role,k,label,dmr)=>{const fo=o.kg&&num(o.kg[role])>0?num(o.kg[role]):null;return{role,label,share:0,dmKg:k*dm[dmr]/100,kg:fo!==null?fo:k,auto:k,manual:fo!==null}};
 const A='علف نبات 19%',B='علف نبات 15–16%',mp=Math.min(100,Math.max(0,num(cfg.mixPct)));
 const parts=stage==='a'?[per('conc',cK,A,'conc')]:stage==='b'?[per('conc2',cK,B,'conc')]:[per('conc',cK*mp/100,A,'conc'),per('conc2',cK*(100-mp)/100,B,'conc')];
 parts.push(per('straw',sK,undefined,'straw'));
 const kg=parts.reduce((s,x)=>s+x.kg,0),dmTot=parts.reduce((s,x)=>s+x.dmKg,0);
 const note=stage==='a'?'علف نبات 19% (تحت '+cfg.switchW+' كغ). الكميات كما تُقدَّم (طازج) من دليل علف النبات.':stage==='mix'?'مرحلة انتقال: خلط '+mp+'% علف 19 + '+(100-mp)+'% علف 15–16 لمدة '+cfg.mixDays+' يوم، بعدها علف 15–16 فقط.':'علف نبات 15–16% (بعد انتهاء الخلط). الكميات كما تُقدَّم (طازج).';
 return{ok:true,regime:'plant',plantStage:stage,stage:{from:lo.w,dm:dmTot/w*100,conc:0},intake:kg/w*100,dmTot,system:'straw',note,parts,kg}}
export function calcParams(plan,a,d){return{system:plan.system,over:plan.over,regime:plan.regime,conc:plan.conc,date:d,mixStart:a&&plantKind(plan.conc)?plantMixStart(a,plan,d):null}}
/* الحساب لوزن معيّن. p: {regime:'norm'|'int', system:'straw'|'silage', over:{intake,conc,kg:{role:kg}}} */
export function calc(w,p){
 if(plantKind(p.conc))return calcPlant(w,p);
 if(p.regime==='int')return calcInt(w,p);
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
export function meals(c,n){const sp=mealSplit(n),tm=MEAL_TIMES[n]||MEAL_TIMES[1];return sp.map((pc,i)=>({i,time:tm[i],pct:pc,parts:c.parts.map(x=>({role:x.role,label:x.label,kg:x.kg*pc/100}))}))}
/* سعر كغ مادة: اسمها من إعدادات الخطة */
export function partName(plan,role){if(plantKind(plan.conc)){const n=plantNames(plan.conc);if(role==='conc')return n.a;if(role==='conc2')return n.b}return role==='conc'?plan.conc:plan.items&&plan.items[role]}
export function partPrice(plan,role,day){const nm=partName(plan,role);return nm?itemPrice(nm,day||today()):0}
export const costOf=(plan,parts,day)=>parts.reduce((s,x)=>s+x.kg*partPrice(plan,x.role,day),0);
export const plans=()=>(S.rplan&&typeof S.rplan==='object')?S.rplan:{};
/* سجل التوزيع المقابل للخطة */
export function rationRec(a,plan,c,date){const parts=c.parts.map(x=>({mix:partName(plan,x.role)||lbl(x),kg:Math.round(x.kg*100)/100,role:x.role}));return{date,tag:a.tag,mix:parts[0].mix,kgPerDay:Math.round(c.kg*100)/100,parts,auto:1}}
/* تواريخ الخطوات من أول يوم بالخطة لحد اليوم */
export function stepDates(a,plan,upTo){const l=lastW(a);if(!l)return[];const from=plan.start>l.date?plan.start:l.date;const out=[];for(let k=0;;k++){const d=addDays(l.date,k*STEP_DAYS);if(d>upTo)break;if(d>=from)out.push({date:d,w:weightAt(a,d,plan.growth).w})}return out}
export const activeCalf=tag=>D.animals.find(a=>a.tag===tag&&!isSold(a)&&!a.arch&&isCalf(a));
