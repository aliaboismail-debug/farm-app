/* حاسبة الخلطات: تحليل غذائي لخلطة مركزة (نفس معادلات الشيت v30). كل النسب % من المادة الجافة ما عدا ما ذكر. */
import {FEEDLIB} from './feedlib.js';
import {num} from './format.js';
import {S} from '../state.js';
/* المكتبة = مواد الشيت + «موادي» (S.feedCustom محفوظة بجدول الإعدادات، بدون تغيير قاعدة البيانات). الصف: [اسم، مجموعة، مادة جافة، بروتين، RDP، TDN، NDF، ADF، Ca، P، حد آمن، ملاحظة] */
export const customItems=()=>Array.isArray(S.feedCustom)?S.feedCustom:[];
export const lib=()=>FEEDLIB.concat(customItems());
export const isCustom=n=>customItems().some(x=>x[0]===n);
const F=n=>lib().find(x=>x[0]===n);
export const libNames=()=>lib().map(x=>x[0]);
export const libGroups=()=>[...new Set(lib().map(x=>x[1]))];
export const libItem=F;
/* rows: [{name, kg, price? ($/كغ)}] */
export function analyze(rows){
 const R=rows.filter(r=>F(r.name)&&num(r.kg)>0).map(r=>{const f=F(r.name),kg=num(r.kg),dm=kg*f[2]/100,cp=dm*f[3]/100,rdp=cp*f[4]/100,tdn=dm*f[5]/100;
  return{name:r.name,group:f[1],kg,dm,cp,rdp,rup:cp-rdp,tdn,ndf:dm*f[6]/100,ca:dm*f[8]*10,p:dm*f[9]*10,me:tdn*4.409*0.82,usd:kg*num(r.price),max:f[10],note:f[11]}});
 const T=k=>R.reduce((s,r)=>s+r[k],0),kg=T('kg'),dm=T('dm'),cp=T('cp'),rdp=T('rdp'),rup=T('rup'),tdn=T('tdn'),ndf=T('ndf'),ca=T('ca'),p=T('p'),me=T('me'),usd=T('usd');
 const pc=(a,b)=>b?a/b*100:0,meDM=dm?me/dm:0;
 R.forEach(r=>{r.pct=pc(r.kg,kg);r.pctDM=pc(r.dm,dm);r.over=r.max!=null&&r.pctDM>r.max});
 const of=n=>pc(R.filter(r=>r.name===n).reduce((s,r)=>s+r.dm,0),dm);
 const o={rows:R,kg,dm,dmPct:kg?dm/kg*100:0,cpPct:pc(cp,dm),rdpOfCp:cp?rdp/cp:0,rdpPct:pc(rdp,dm),rupPct:pc(rup,dm),tdnPct:pc(tdn,dm),me:meDM,
  nem:meDM?1.37*meDM-0.138*meDM**2+0.0105*meDM**3-1.12:0,neg:meDM?Math.max(0,1.42*meDM-0.174*meDM**2+0.0122*meDM**3-1.65):0,
  ndfPct:pc(ndf,dm),caPct:dm?ca/1000/dm*100:0,pPct:dm?p/1000/dm*100:0,caP:p?ca/p:0,urea:of('يوريا'),molasses:of('مولاس (قصب)'),over:R.filter(r=>r.over).length,usd,perKg:kg?usd/kg:0};
 const w=[];
 if(o.rows.length){
  w.push(o.rdpOfCp<0.5?['warn','RDP قليل: زيد مصدر مهضوم (كسبة، نخالة)']:o.rdpOfCp>0.8?['warn','RDP عالي: زيد مصدر عابر (صويا)']:['ok','نسبة البروتين المهضوم تمام']);
  w.push(o.caP<1.2?['bad','Ca:P أقل من 1.2: خطر حصى بالمجاري البولية، أضف حجر كلسي']:o.caP>3?['warn','Ca:P أعلى من 3: يعيق امتصاص الفوسفور']:['ok','Ca:P تمام (الأحسن 1.5 إلى 2.5)']);
  if(o.urea>1)w.push(['bad','يوريا أكتر من 1%: تسمم محتمل! خفّض أو احذف']);
  if(o.molasses>10)w.push(['warn','مولاس أكتر من 10%: بيزيد الإسهال وصعوبة الخلط']);
  o.rows.filter(r=>r.over).forEach(r=>w.push(['bad',r.name+': '+r.pctDM.toFixed(1)+'% من المادة الجافة (الحد الآمن '+r.max+'%). '+r.note]));
  if(!o.over)w.push(['ok','كل المواد ضمن الحدود الآمنة'])}
 o.warn=w;return o}
