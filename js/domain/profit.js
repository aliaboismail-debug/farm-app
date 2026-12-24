/* الربح الصافي لكل قسم (عجول تسمين / بكيرات تسمين / بكيرات تخشين وتلقيح / أبقار حليب) ولكل المزرعة (بدون واجهة، كل المبالغ بالدولار).
   صافي القسم = إيراد (بيع الحيوانات + حليب الأبقار) − تكلفة: للمباع والنافق التكلفة الكاملة (شراء + علاجات وأجرة دكتور وتلقيح + علف موزّع)،
   وللموجود حالياً التكلفة التشغيلية فقط (علاجات + علف) لأنو سعر شراؤه ما اتحقق بعد.
   + حصة القسم من رواتب العمال (حسب اختصاصهم) والمصاريف العامة، + حصتو من الإيرادات الأخرى (روث…) المختارة لو (توزيع في alloc.js).
   صافي المزرعة = مجموع الأقسام + (الإيرادات الأخرى − الرواتب − المصاريف) اللي ما انوزّعت على حيوانات (ما كان في رؤوس بالفترة). */
import {D} from '../state.js';
import {buyUSD,isSold,saleUSD,treatUSDa} from './animals.js';
import {purposeOf} from './gain.js';
import {milkUSD} from './milk.js';
import {feedOf} from './mixes.js';
import {laborUSD} from './workers.js';
import {allocAll} from './alloc.js';
import {num} from './format.js';
export const SECTIONS=[['عجل تسمين','عجول التسمين'],['بكيرة تسمين','بكيرات التسمين'],['بكيرة تخشين','بكيرات التخشين والتلقيح'],['بقرة حليب','أبقار الحليب']];
const blank=(key,label)=>({key,label,soldN:0,deadN:0,liveN:0,rev:0,milk:0,costSold:0,liveBuy:0,liveOp:0,feed:0,treat:0,buy:0,labor:0,exp:0,inc:0});
export function profitReport(){
 const A=allocAll();
 const S=SECTIONS.map(([k,l])=>blank(k,l)),O=blank('أخرى','الثيران وحيوانات بدون قسم');
 D.animals.forEach(a=>{const s=S.find(x=>x.key===purposeOf(a))||O,b=buyUSD(a),t=treatUSDa(a),f=feedOf(a).usd;
  if(isSold(a)){if(a.dead)s.deadN++;else s.soldN++;s.rev+=saleUSD(a);s.costSold+=b+t+f;s.buy+=b}
  else{s.liveN++;s.liveBuy+=b;s.liveOp+=t+f}
  const al=A.by[a.tag];if(al){s.labor+=al.labor;s.exp+=al.exp;s.inc+=al.inc}
  s.feed+=f;s.treat+=t});
 S[3].milk=D.milk.reduce((m,o)=>m+milkUSD(o),0);
 [...S,O].forEach(s=>{s.income=s.rev+s.milk+s.inc;s.cost=s.costSold+s.liveOp+s.labor+s.exp;s.net=s.income-s.cost});
 const other=A.tot.inc,labor=laborUSD(),expT=A.tot.exp,secNet=[...S,O].reduce((m,s)=>m+s.net,0),poolNet=A.pool.inc-A.pool.labor-A.pool.exp;
 const fedT=D.feed.filter(f=>f.kind==='شراء نقدي'||f.kind==='شراء دين').reduce((m,f)=>m+num(f.totalUSD),0),fedD=[...S,O].reduce((m,s)=>m+s.feed,0);
 return{sections:S,other:O,hasOther:O.soldN+O.deadN+O.liveN>0,otherInc:other,labor,exp:expT,pool:A.pool,poolNet,secNet,net:secNet+poolNet,
  stockBuy:[...S,O].reduce((m,s)=>m+s.liveBuy,0),feedStock:Math.max(0,fedT-fedD)}}
export const sectionNet=key=>{const r=profitReport();return r.sections.find(s=>s.key===key)||r.other};
