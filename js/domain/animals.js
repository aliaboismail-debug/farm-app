/* حسابات الحيوان: الأوزان، الزيادة اليومية، التكلفة، الربح، فترة السحب (بدون واجهة) */
import {D} from '../state.js';
import {tKind} from './accounts.js';
import {addDays,dayDiff,num} from './format.js';
export const buyUSD=a=>a.buyPriceSYP&&num(a.buyRate)?num(a.buyPriceSYP)/num(a.buyRate):0;
export const saleUSD=a=>a.salePriceSYP&&num(a.saleRate)?num(a.salePriceSYP)/num(a.saleRate):0;
const treatUSD=tag=>D.treatments.filter(t=>t.tag===tag&&tKind(t)!=='دفعة على الحساب').reduce((s,t)=>s+num(t.costUSD),0);
export const isSold=a=>!!a.saleDate;
export const isDead=a=>!!a.dead;
export const isScrap=a=>a.saleCond==='ستك'&&!a.dead;
export const parseNo=tag=>{const m=String(tag||'').trim().match(/^[A-Za-z](\d)(\d+)$/);return m?+m[2]:null};
export const noOf=a=>(a.no!==undefined&&a.no!==''&&a.no!==null)?+a.no:parseNo(a.tag);
export const byNo=(a,b)=>{const x=noOf(a),y=noOf(b);return (x===null)-(y===null)||(x-y)||String(a.tag).localeCompare(String(b.tag))};
export const nextNo=()=>Math.max(0,...D.animals.map(a=>noOf(a)||0))+1;
export function weightsOf(a){const l=D.weights.filter(w=>w.tag===a.tag).map(w=>({date:w.date,w:num(w.weight)}));
 if(a.buyWeight&&a.buyDate)l.push({date:a.buyDate,w:num(a.buyWeight)});
 if(a.saleWeight&&a.saleDate)l.push({date:a.saleDate,w:num(a.saleWeight)});
 return l.sort((x,y)=>x.date.localeCompare(y.date))}
export function adg(a){const l=weightsOf(a);if(l.length<2)return null;const d=dayDiff(l[0].date,l[l.length-1].date);return d>0?(l[l.length-1].w-l[0].w)/d:null}
export const lastW=a=>{const l=weightsOf(a);return l.length?l[l.length-1]:null};
export const present=(a,d)=>(!a.buyDate||a.buyDate<=d)&&(!a.saleDate||a.saleDate>=d);
export const treatUSDa=a=>treatUSD(a.tag)+D.inseminations.filter(i=>i.tag===a.tag).reduce((s,i)=>s+num(i.costUSD),0)+D.treatments.filter(t=>t.tag==='الكل'&&tKind(t)!=='دفعة على الحساب'&&present(a,t.date)).reduce((s,t)=>s+num(t.costUSD)/Math.max(1,D.animals.filter(x=>present(x,t.date)).length),0);
export const profitBeforeFeed=a=>isSold(a)?saleUSD(a)-buyUSD(a)-treatUSDa(a):null;
export function withdrawInfo(a){let best=null,nm='';D.treatments.forEach(t=>{const w=num(t.withdrawDays);if(!(w>0)||tKind(t)==='دفعة على الحساب')return;
 if(!(t.tag===a.tag||(t.tag==='الكل'&&present(a,t.date))))return;const u=addDays(t.date,w);if(!best||u>best){best=u;nm=t.name}});return best?{until:best,name:nm}:null}

/* أرشيف: كل حيوان مباع أو نافق (له تاريخ بيع) أو مؤرشف قديماً. بيطلع من «الحالية» ويفضل سجلو وتكاليفو بالحسابات */
export const isArch=a=>isSold(a)||!!a.arch;
export const archKind=a=>a.dead?'نافق':isSold(a)?'مباع':'مؤرشف';
/* سجل الحيوان: إذا إلو علاجات/علف/تلقيح/ولادات/حليب/بيع ما بينحذف (بينأرشف). الأوزان لحالها ما بتمنع */
export function animalHistory(a){const t=a.tag,c=(k,f)=>(D[k]||[]).filter(f||(x=>x.tag===t)).length,P=[];
 const tr=c('treatments',x=>x.tag===t&&tKind(x)!=='دفعة على الحساب'),rt=c('rations'),ins=c('inseminations'),cv=c('calvings'),ml=c('milk');
 if(tr)P.push(tr+' علاج');if(rt)P.push(rt+' سجل علف');if(ins)P.push(ins+' تلقيح');if(cv)P.push(cv+' ولادة');if(ml)P.push(ml+' سجل حليب');if(isSold(a))P.push(a.dead?'تسجيل نفوق':'بيع');
 return{total:P.length,parts:P}}
