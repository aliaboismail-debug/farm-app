/* الحليب: القيمة بالدولار حسب سعر صرف يوم التسجيل (بدون واجهة) */
import {D} from '../state.js';
import {num,today} from './format.js';
import {rateOn} from './rates.js';
export const milkSYP=o=>num(o.kg)*num(o.priceSYP);
export const milkUSD=o=>{const r=rateOn(o.date||today());return r>0?milkSYP(o)/r:0};
export function milkStats(){const mo=today().slice(0,7),m=D.milk.filter(o=>(o.date||'').startsWith(mo)),kg=m.reduce((s,o)=>s+num(o.kg),0),usd=m.reduce((s,o)=>s+milkUSD(o),0),syp=m.reduce((s,o)=>s+milkSYP(o),0);
 const allKg=D.milk.reduce((s,o)=>s+num(o.kg),0),allUSD=D.milk.reduce((s,o)=>s+milkUSD(o),0);
 return{kg,usd,syp,avgSYP:kg?syp/kg:0,allKg,allUSD}}
