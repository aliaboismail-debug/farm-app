/* منطق المبيعات (بدون واجهة): البيع = سجل بجدول «مبيعات» + حقول البيع على كل حيوان (saleId يربطهم) */
import {D} from '../state.js';
import {dayDiff,num,today} from './format.js';
import {isSold,lastW,saleUSD} from './animals.js';
import {incSYP,incUSD} from './incomes.js';
export const SALE_TYPES=['عجل','بكيرة','بقرة','ثور'];
export const typeOf=a=>a.type||'عجل';
/* حيوانات هالبيع (من حقولهم الحالية) */
export const itemsOf=s=>D.animals.filter(a=>a.saleId===s.id&&isSold(a));
export const saleTotals=s=>{const L=itemsOf(s);return{n:L.length,kg:L.reduce((m,a)=>m+num(a.saleWeight),0),syp:L.reduce((m,a)=>m+num(a.salePriceSYP),0),usd:L.reduce((m,a)=>m+saleUSD(a),0)}};
export const saleNo=s=>'ف-'+String(s.date||'').replace(/-/g,'')+'-'+s.id;
/* الحيوانات المتاحة للبيع من نوع معين (غير مباعة وغير مؤرشفة) */
export const sellable=type=>D.animals.filter(a=>!isSold(a)&&!a.arch&&typeOf(a)===type);
export const buyers=()=>[...new Set([...D.animals.map(a=>(a.buyer||'').trim()),...(D.sales||[]).map(s=>(s.buyer||'').trim())].filter(Boolean))];
/* توزيع وزن إجمالي على حيوانات حسب آخر وزنة (أو وزن الشراء). بيرجّع {tag:kg} والمجموع مضبوط */
export function distribute(total,list){
 const base=list.map(a=>{const l=lastW(a);return{tag:a.tag,b:l?l.w:num(a.buyWeight)}});
 const sum=base.reduce((m,x)=>m+x.b,0);if(!(total>0)||!(sum>0))return null;
 const out={};let acc=0;base.forEach((x,i)=>{const v=i===base.length-1?Math.round((total-acc)*10)/10:Math.round(total*x.b/sum*10)/10;out[x.tag]=v;acc+=v});return out}
/* المبالغ المؤجلة غير المستلمة: late>0 متأخر، late<=0 قادم */
export function receivables(){const a=(D.sales||[]).filter(s=>s.payType==='credit'&&!s.received&&s.dueDate).map(s=>({s,kind:'sale',late:dayDiff(s.dueDate,today()),usd:saleTotals(s).usd,syp:saleTotals(s).syp}));
 const b=(D.incomes||[]).filter(i=>i.payType==='credit'&&!i.received&&i.dueDate).map(i=>({s:{buyer:i.buyer,id:i.id},kind:'income',late:dayDiff(i.dueDate,today()),usd:incUSD(i),syp:incSYP(i)}));
 return [...a,...b].sort((x,y)=>y.late-x.late)}
