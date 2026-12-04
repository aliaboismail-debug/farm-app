/* أسعار الصرف: السعر يوم معيّن وكشف الأخطاء (بدون واجهة) */
import {D,S} from '../state.js';
import {dayDiff,num,today} from './format.js';
export function rateOn(date){const r=D.rates.filter(x=>x.date<=date).sort((a,b)=>b.date.localeCompare(a.date))[0];return r?num(r.rate):num(S.rate)}
export const curRate=()=>rateOn(today());
export function badBuyRates(){const o=[];D.animals.forEach(a=>{if(!a.buyDate||num(a.buyRate)!==num(S.rate))return;const ri=rateInfo(a.buyDate);if(ri&&ri.gap<=7&&ri.rate!==num(a.buyRate))o.push({a,ri})});return o}
export function rateInfo(date){const r=D.rates.filter(x=>x.date<=date).sort((a,b)=>b.date.localeCompare(a.date))[0];return r?{rate:num(r.rate),date:r.date,gap:dayDiff(r.date,date)}:null}
