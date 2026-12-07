/* البريمكس: (1) اقتراح من الشيت (2) فحص بريمكسك مقابل الاحتياج (3) مكتبة المكونات */
import {NUTR,PXLIB,LEVELS,TARGET,MAXTOL} from './premixlib.js';
import {libItem} from './mixcalc.js';
import {num} from './format.js';
import {S} from '../state.js';
export {NUTR,LEVELS,TARGET};
export const customPx=()=>Array.isArray(S.premixCustom)?S.premixCustom:[];
export const pxLib=()=>PXLIB.concat(customPx());
export const isCustomPx=n=>customPx().some(x=>x[0]===n);
export const pxItem=n=>pxLib().find(x=>x[0]===n);
/* (1) اقتراح الشيت: N احتياج، A تحليل الخلطة، rough اسم الخشن، concKg مركز كغ/يوم، level 1..3، pct نسبة البريمكس %، hot جو حار */
export function suggest(N,A,rough,concKg,level,pct,hot){if(!N||!A||!A.rows.length)return null;
 const f=libItem(rough)||[],ca=f[8]||0,ph=f[9]||0,avg=(N.concRange[0]+N.concRange[1])/2,mixDM=A.dmPct/100;
 const req=(stage,roughC)=>Math.max(0,(stage/100*N.dmi*1000-N.dmi*(1-avg)*roughC*10)/((N.dmi*avg*1000))*100);
 const reqCa=req(N.ca,ca),reqP=req(N.ph,ph),curCa=A.caPct,curP=A.pPct,lv=level;
 const q=(g,h)=>concKg>0?(N.gain>=1.2?g:h)/concKg:0;
 const L=[['حجر كلسي (كالسيوم)',Math.min(30,Math.max(0,(reqCa-curCa)/100*1000*mixDM/0.38,(1.8*curP-curCa)/100*1000*mixDM/0.38)),Math.max(0,reqCa-curCa)>0?'لرفع الكالسيوم نحو '+reqCa.toFixed(2)+'% وتحسين نسبة Ca:P إلى 1.8 تقريباً (الحبوب فقيرة بالكالسيوم)':'الكالسيوم كافي'],
 ['ثنائي فوسفات الكالسيوم (فوسفور)',Math.min(20,Math.max(0,(reqP-curP)/100*1000*mixDM/0.18)),'الفوسفور أقل من الحاجة'],
 ['ملح طعام',5,'حاجة الصوديوم والكلور (حوالي 0.25 إلى 0.5% من الوجبة)'],
 ['بيكربونات الصوديوم',N.weight>=250?10:5,'تخفيف حموضة الكرش مع الحبوب العالية (0.5 إلى 1% من المركز)'],
 ['أكسيد المغنيسيوم',3.5,'مغنيسيوم حوالي 0.2% من المادة الجافة: بيمنع نقصه مع الحبوب ويحسّن الهضم'],
 ['خميرة حية فورية',lv>=2?(concKg>0?3/concKg:0.4):0,lv>=2?'حوالي 3 غرام للرأس باليوم لتثبيت الكرش (لا تُسخّن ولا تُخلط مع مضاد الفطور)':'غير مضمّنة بنوعية وسط'],
 ['ماص سموم فطرية',lv===3?1.5:lv===2?1:0,lv>=2?'وقاية من السموم الفطرية بالحبوب والبقوليات (لا يعالج علف عفن شديد)':'غير مضمّن بنوعية وسط'],
 ['مضاد فطور',lv===3?(hot?2:1):0,lv===3?'حفظ الخلطة بالحر والرطوبة (يقتل الخميرة: اخلطه بعيداً عنها)':'اختياري: ضيفه إذا الخلطة بتنخزن بحر أو رطوبة'],
 ['لايسين محمي',lv===3?q(15,8):0,lv===3?'حمض أميني محدِّد للنمو السريع: '+(N.gain>=1.2?15:8)+' غرام للرأس باليوم':'غير مضمّن (نوعية ممتازة فقط)'],
 ['ميثيونين محمي',lv===3?q(6,3):0,lv===3?'حمض أميني محدِّد للنمو: '+(N.gain>=1.2?6:3)+' غرام للرأس باليوم':'غير مضمّن (نوعية ممتازة فقط)'],
 ['مكمل معادن نادرة وفيتامينات',[5,7.5,10][lv-1],'يغطي لكل كغ مادة جافة: '+['نحاس 10، زنك 30، منغنيز 20، كوبالت 0.1، يود 0.5، سيلينيوم 0.1 ملغ، فيتامين A 2200 و D 275 و E 15 وحدة','نحاس 10، زنك 40، منغنيز 30، كوبالت 0.1، يود 0.5، سيلينيوم 0.15 ملغ، فيتامين A 3000 و D 400 و E 30 وحدة','نحاس 12، زنك 50، منغنيز 40، كوبالت 0.15، يود 0.6، سيلينيوم 0.2 ملغ (يفضل عضوي)، فيتامين A 4000 و D 500 و E 50 وحدة'][lv-1]]];
 const rows=L.map(([name,t,why])=>({name,perTon:t,gHead:t*concKg,why})),sum=rows.reduce((s,r)=>s+r.perTon,0),p=num(pct);
 const comp=rows.map(r=>({name:r.name,per100:p?r.perTon/(p*10)*100:0}));
 return{rows,sum,sumPct:sum/10,reqCa,reqP,curCa,curP,comp,carrier:100-comp.reduce((s,c)=>s+c.per100,0)}}
/* (2) فحص بريمكسك: rows [{name,kg}] (مكونات بريمكس) و dose غرام/رأس/يوم مقابل احتياج الوجبة (مادة جافة dmi كغ/يوم، level 1..3) */
export function checkPremix(rows,dose,dmi,level){const R=rows.filter(r=>pxItem(r.name)&&num(r.kg)>0),tot=R.reduce((s,r)=>s+num(r.kg),0),d=num(dose);if(!R.length||!(d>0)||!(dmi>0))return null;
 const t=TARGET[level-1],out=[];
 NUTR.forEach(([k,l,u])=>{let perKg=0;R.forEach(r=>{perKg+=num(r.kg)/tot*(pxItem(r.name)[2][k]||0)});
  if(!perKg)return;
  const g=d/1000; /* كغ بريمكس/رأس/يوم */
  const isVit=['vA','vD','vE'].includes(k),isMacro=['ca','p','mg','na','cl','s','k','lys','met'].includes(k);
  const perHead=isMacro?perKg/100*g*1000:isVit?perKg/1000*d:perKg*g;/* غ (macro) | و.د (vit) | ملغ */
  const perDM=isMacro?perHead/(dmi*1000)*100:perHead/dmi;/* % من المادة الجافة | وحدة/كغ مادة جافة */
  const tg=t[k],mx=MAXTOL[k];let st='info',msg='';
  if(tg){st=perDM<tg*0.9?'warn':perDM>tg*1.5?'warn':'ok';msg=perDM<tg*0.9?'أقل من الهدف '+tg:perDM>tg*1.5?'أعلى من الهدف '+tg:'قريب من الهدف '+tg}
  if(mx&&perDM>mx){st='bad';msg='فوق الحد الأقصى المحتمل ('+mx+') خطر تسمم'}
  else if(k==='se'&&perDM>0.3){st='bad';msg='فوق الحد التشريعي المعتاد (0.3 ملغ/كغ مادة جافة)'}
  out.push({k,l,u,perKg,perHead,perDM,target:tg||null,st,msg,macro:isMacro,vit:isVit})});
 const missing=Object.keys(t).filter(k=>!out.some(o=>o.k===k)).map(k=>NUTR.find(n=>n[0]===k)[1]);
 return{tot,out,missing}}
