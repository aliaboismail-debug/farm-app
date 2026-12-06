/* مخزون الأدوية واللقاحات: وارد / صرف / تلف / جرد، حد أدنى، تاريخ انتهاء (صرف الأقرب انتهاءً أولاً) — بدون واجهة */
import {D} from '../state.js';
import {dayDiff,num,today} from './format.js';
export const KINDS=['وارد','صرف','تلف / منتهي','جرد (تسوية)'];
export const EXPIRY_DAYS=30;
const nm=s=>String(s||'').trim();
const order=(a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id;
export const stockNames=()=>[...new Set(D.stock.map(r=>nm(r.item)).filter(Boolean))].sort();
/* تشغيل حركات صنف بالترتيب الزمني: يرجّع الرصيد النهائي والدفعات المتبقية والرصيد عند تاريخ معيّن */
function run(rows,upto,skipId){let batches=[],bal=0,negAt=null;const take=q=>{batches.sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999')||(a.date||'').localeCompare(b.date||''));while(q>1e-9&&batches.length){const b=batches[0];const t=Math.min(b.q,q);b.q-=t;q-=t;if(b.q<=1e-9)batches.shift()}return q};
 for(const r of rows.slice().sort(order)){if(r.id===skipId)continue;if(upto&&(r.date||'')>upto)break;const q=num(r.qty);
  if(r.kind==='وارد'){batches.push({q,exp:r.expiry||'',date:r.date,cost:num(r.costUSD)});bal+=q}
  else if(r.kind==='صرف'||r.kind==='تلف / منتهي'){const left=take(q);bal-=q;if(left>1e-9&&negAt===null)negAt=r.date}
  else if(r.kind==='جرد (تسوية)'){if(q<bal)take(bal-q);else if(q>bal)batches.push({q:q-bal,exp:'',date:r.date,cost:0});bal=q}}
 return{bal,batches,negAt}}
/* الرصيد المتوفر لصنف بتاريخ معيّن (بدون سجل معيّن عند التعديل) */
export const availableOn=(item,date,skipId)=>run(D.stock.filter(r=>nm(r.item)===nm(item)),date,skipId).bal;
export function stockSummary(){const t=today();return stockNames().map(item=>{const rows=D.stock.filter(r=>nm(r.item)===item),R=run(rows),ins=rows.filter(r=>r.kind==='وارد'&&num(r.qty)>0),
  unitRow=rows.slice().sort(order).reverse().find(r=>r.unit),minRow=rows.slice().sort(order).reverse().find(r=>r.min!==undefined&&r.min!==''&&r.min!==null),
  inQ=ins.reduce((s,r)=>s+num(r.qty),0),inC=ins.reduce((s,r)=>s+num(r.costUSD),0),avg=inQ>0?inC/inQ:0,min=minRow?num(minRow.min):0,
  exp=R.batches.filter(b=>b.exp&&b.q>1e-9),expired=exp.filter(b=>b.exp<t),soon=exp.filter(b=>b.exp>=t&&dayDiff(t,b.exp)<=EXPIRY_DAYS),
  nextExp=exp.filter(b=>b.exp>=t).map(b=>b.exp).sort()[0]||'',last=rows.slice().sort(order).pop();
  return{item,unit:unitRow?unitRow.unit:'',qty:R.bal,min,low:min>0&&R.bal<=min,neg:R.bal<-1e-9,avg,valueUSD:Math.max(0,R.bal)*avg,expiredQty:expired.reduce((s,b)=>s+b.q,0),soonQty:soon.reduce((s,b)=>s+b.q,0),nextExp,lastDate:last?last.date:''}})}
export function stockAlerts(){return stockSummary().filter(s=>s.low||s.expiredQty>0||s.soonQty>0||s.neg||s.qty<=0&&s.min>0)}
