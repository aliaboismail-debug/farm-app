/* الربح الحالي (لو انباع الحيوان اليوم) = القيمة الحالية − كل التكاليف + الإيرادات الموزّعة (بدون واجهة، بالدولار).
   القيمة: عجول وبكيرات التسمين = آخر وزن × سعر كيلو الحي. بكيرات التخشين والأبقار = سعر الحيوان كامل (مو بالكيلو).
   السعر بيدخلو المربي مرة وحدة وبيضل محفوظ لحد ما يغيّرو: لكل قسم (S.mkt) أو لحيوان معيّن (a.mkt)، بالليرة أو بالدولار (التحويل بسعر الصرف الحالي). */
import {D,S} from '../state.js';
import {allocAll} from './alloc.js';
import {buyUSD,isSold,lastW,treatUSDa} from './animals.js';
import {num,today} from './format.js';
import {purposeOf} from './gain.js';
import {cowMilk} from './milk.js';
import {feedOf} from './mixes.js';
import {rateInfo} from './rates.js';
export const MKT=[['عجل تسمين','عجول التسمين',1],['بكيرة تسمين','بكيرات التسمين',1],['بكيرة تخشين','بكيرات التخشين والتلقيح',0],['بقرة حليب','أبقار الحليب',0]];
export const isPerKg=p=>p==='عجل تسمين'||p==='بكيرة تسمين';
export const curRate=()=>{const r=rateInfo(today());return r&&r.rate>0?r.rate:num(S.rate)};
export const hasP=p=>!!p&&num(p.v)>0;
export const toUSD=(p,r=curRate())=>!hasP(p)?0:p.cur==='USD'?num(p.v):(r>0?num(p.v)/r:0);
export const toSYP=(p,r=curRate())=>!hasP(p)?0:p.cur==='USD'?num(p.v)*r:num(p.v);
export function priceOf(a){const k=purposeOf(a),own=hasP(a.mkt)?a.mkt:null,sec=hasP((S.mkt||{})[k])?S.mkt[k]:null,p=own||sec;return p?{p,own:!!own,perKg:isPerKg(k)}:null}
export function currentValue(a){const pr=priceOf(a);if(!pr)return null;const u=toUSD(pr.p);
 if(pr.perKg){const w=lastW(a);return w?{usd:w.w*u,w:w.w,wdate:w.date,unit:u,perKg:true,own:pr.own}:null}
 return{usd:u,perKg:false,own:pr.own}}
export function animalProfit(a,A=allocAll()){
 const b=buyUSD(a),t=treatUSDa(a),f=feedOf(a).usd,al=A.by[a.tag]||{labor:0,exp:0,inc:0},mc=cowMilk(a),mk=mc?mc.inc:0,cv=currentValue(a);
 const cost=b+t+f+al.labor+al.exp,income=al.inc+mk;
 return{buy:b,treat:t,feed:f,labor:al.labor,exp:al.exp,inc:al.inc,milk:mk,cost,income,value:cv,profit:cv?cv.usd+income-cost:null,noFeed:f<=0}}
/* ملخص قسم: الحيوانات الموجودة حالياً فقط. الحيوان بدون سعر سوق (أو بدون وزن) ما بيدخل بالربح وبينعدّ بـ missing */
export function sectionCurrent(key,A=allocAll()){
 const r={key,n:0,priced:0,missing:0,noFeed:0,value:0,cost:0,income:0,profit:0};
 D.animals.filter(a=>!isSold(a)&&purposeOf(a)===key).forEach(a=>{r.n++;const x=animalProfit(a,A);if(x.noFeed)r.noFeed++;
  if(x.profit==null){r.missing++;return}r.priced++;r.value+=x.value.usd;r.cost+=x.cost;r.income+=x.income;r.profit+=x.profit});
 return r}
