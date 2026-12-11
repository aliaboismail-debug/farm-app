/* خلطات العلف وتوزيعها على الحيوانات: التكلفة اليومية والإجمالية (بدون واجهة) */
import {D} from '../state.js';
import {isSold} from './animals.js';
import {addDays,dayDiff,num,today} from './format.js';
/* كمية وتكلفة خلطة (مكوناتها: كغ وسعر الكغ بالدولار) */
export function mixCost(m){const ing=(m&&m.ing)||[],kg=ing.reduce((s,i)=>s+num(i.kg),0),usd=ing.reduce((s,i)=>s+num(i.kg)*num(i.usd),0);return{kg,usd,perKg:kg>0?usd/kg:0}}
/* تسجيل الخلطة المعتمد بتاريخ معيّن: آخر تسجيل بنفس الاسم تاريخه ≤ اليوم (وإلا أقدم تسجيل) */
export function mixOn(name,day){const l=D.mixes.filter(m=>m.name===name).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id);let r=null;for(const m of l){if((m.date||'')<=day)r=m}return r||l[0]||null}
/* التوزيع المعتمد لحيوان بيوم معيّن: توزيع خاص بالحيوان يغلب توزيع «الكل» */
export function rationFor(tag,day){const pick=t=>{let r=null;D.rations.filter(x=>x.tag===t&&(x.date||'')<=day).forEach(x=>{if(!r||x.date>r.date||(x.date===r.date&&x.id>r.id))r=x});return r};return pick(tag)||pick('الكل')}
/* مواد العلف من سجل «خلطات العلف» (شراء نقدي/دين مع كمية) وسعر الكغ من آخر تسجيل للمادة حتى اليوم المطلوب */
const isBuy=f=>(f.kind==='شراء نقدي'||f.kind==='شراء دين')&&num(f.kg)>0&&num(f.totalUSD)>0&&String(f.item||'').trim();
export const feedItems=()=>[...new Set(D.feed.filter(isBuy).map(f=>String(f.item).trim()))];
export function feedPrice(item,day){const nm=String(item||'').trim(),l=D.feed.filter(f=>isBuy(f)&&String(f.item).trim()===nm).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id);if(!l.length)return null;let r=null;for(const f of l){if((f.date||'')<=day)r=f}r=r||l[0];return{perKg:num(r.totalUSD)/num(r.kg),date:r.date,supplier:r.supplier}}
/* سعر كغ العلف المعتمد لتوزيع: سعر يدوي، وإلا آخر تسجيل للمادة، وإلا (بيانات قديمة) خلطة نصية بنفس الاسم */
/* سعر الكغ لمادة مشتراة أو لخلطة معتمدة بتاريخ معيّن (0 إذا ما في) */
export function itemPrice(name,day){const f=feedPrice(name,day);if(f)return f.perKg;const m=mixOn(String(name||'').trim(),day);return m?mixCost(m).perKg:0}
export function rationPrice(r,day){if(num(r.price)>0)return num(r.price);const f=feedPrice(r.mix,day);if(f)return f.perKg;const m=mixOn(r.mix,day);return m?mixCost(m).perKg:0}
/* سجل توزيع واحد قد يحمل عدة مواد (parts: [{mix,kg,price?}]) — السجلات القديمة (مادة وحدة) بتضل تشتغل متل ما هي */
export const rationParts=r=>Array.isArray(r&&r.parts)&&r.parts.length?r.parts.filter(x=>num(x.kg)>0):null;
export const rationDay=(r,day)=>{if(!r||!(num(r.kgPerDay)>0))return{kg:0,usd:0};const ps=rationParts(r);if(ps)return{kg:ps.reduce((s,x)=>s+num(x.kg),0),usd:ps.reduce((s,x)=>s+num(x.kg)*rationPrice({mix:x.mix,price:x.price},day),0)};return{kg:num(r.kgPerDay),usd:num(r.kgPerDay)*rationPrice(r,day)}};
/* كمية وتكلفة علف حيوان بين تاريخين (شامل) */
export function feedBetween(a,from,to){let kg=0,usd=0;if(!from||!to||from>to||!D.rations.length)return{kg,usd};const n=dayDiff(from,to);for(let i=0;i<=n;i++){const d=addDays(from,i),x=rationDay(rationFor(a.tag,d),d);kg+=x.kg;usd+=x.usd}return{kg,usd}}
/* علف الحيوان طوال وجوده بالمزرعة */
export function feedOf(a){const from=a.buyDate||(D.rations.map(r=>r.date).sort()[0]||''),to=isSold(a)?a.saleDate:today();return feedBetween(a,from,to)}
/* علف الشهر الحالي لكل الحيوانات الموجودة */
export function feedMonth(){const t=today(),from=t.slice(0,7)+'-01';let kg=0,usd=0;D.animals.forEach(a=>{const f0=a.buyDate&&a.buyDate>from?a.buyDate:from,t0=isSold(a)&&a.saleDate<t?a.saleDate:t;const x=feedBetween(a,f0,t0);kg+=x.kg;usd+=x.usd});return{kg,usd}}
