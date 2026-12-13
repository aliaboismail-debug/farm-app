/* الحليب: القيمة بالدولار حسب سعر صرف يوم التسجيل (بدون واجهة) */
import {D} from '../state.js';
import {dayDiff,num,today} from './format.js';
import {rateOn} from './rates.js';
export const milkSYP=o=>num(o.kg)*num(o.priceSYP);
export const milkUSD=o=>{const r=rateOn(o.date||today());return r>0?milkSYP(o)/r:0};
export function milkStats(){const mo=today().slice(0,7),m=D.milk.filter(o=>(o.date||'').startsWith(mo)),kg=m.reduce((s,o)=>s+num(o.kg),0),usd=m.reduce((s,o)=>s+milkUSD(o),0),syp=m.reduce((s,o)=>s+milkSYP(o),0);
 const allKg=D.milk.reduce((s,o)=>s+num(o.kg),0),allUSD=D.milk.reduce((s,o)=>s+milkUSD(o),0);
 return{kg,usd,syp,avgSYP:kg?syp/kg:0,allKg,allUSD}}
/* ربحية بقرة: دخل حليبها مقابل علفها الموزّع بنفس الفترة (من أول إلى آخر تسجيل حليب لها) */
import {feedBetween} from './mixes.js';
export function cowMilk(a){const L=D.milk.filter(o=>o.tag===a.tag&&o.date);if(!L.length)return null;
 const ds=L.map(o=>o.date).sort(),from=ds[0],to=ds[ds.length-1],kg=L.reduce((s,o)=>s+num(o.kg),0),inc=L.reduce((s,o)=>s+milkUSD(o),0),f=feedBetween(a,from,to);
 const sold=a.saleDate&&a.saleDate<today()?a.saleDate:today(),days=Math.max(1,dayDiff(from,sold)+1);
 return{from,to,days,avg:kg/days,kg,inc,feedKg:f.kg,feed:f.usd,net:inc-f.usd,perKg:kg>0&&f.usd>0?f.usd/kg:0,hasFeed:f.usd>0}}
