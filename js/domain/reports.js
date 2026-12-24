/* ملخصات شهرية: دخل ومصاريف وصافي (بدون واجهة). كل المبالغ بالدولار */
import {D} from '../state.js';
import {tKind} from './accounts.js';
import {buyUSD,isSold,saleUSD,profitBeforeFeed} from './animals.js';
import {incUSD} from './incomes.js';
import {milkUSD} from './milk.js';
import {laborMonthUSD} from './workers.js';
import {num,today} from './format.js';
const inM=(d,ym)=>String(d||'').slice(0,7)===ym;
export function monthReport(ym){
 const mk=D.milk.filter(o=>inM(o.date,ym)),milk=mk.reduce((s,o)=>s+milkUSD(o),0),milkKg=mk.reduce((s,o)=>s+num(o.kg),0);
 const soldM=D.animals.filter(a=>isSold(a)&&!a.dead&&inM(a.saleDate,ym)),sales=soldM.reduce((s,a)=>s+saleUSD(a),0);
 const buy=D.animals.filter(a=>inM(a.buyDate,ym)).reduce((s,a)=>s+buyUSD(a),0);
 const feed=D.feed.filter(f=>(f.kind==='شراء نقدي'||f.kind==='شراء دين')&&inM(f.date,ym)).reduce((s,f)=>s+num(f.totalUSD),0);
 const treat=D.treatments.filter(t=>tKind(t)!=='دفعة على الحساب'&&inM(t.date,ym)).reduce((s,t)=>s+num(t.costUSD),0);
 const ins=D.inseminations.filter(i=>inM(i.date,ym)).reduce((s,i)=>s+num(i.costUSD),0);
 const labor=laborMonthUSD(ym),other=(D.incomes||[]).filter(i=>inM(i.date,ym)).reduce((s,i)=>s+incUSD(i),0),income=milk+sales+other,exp=(D.expenses||[]).filter(e=>inM(e.date,ym)).reduce((s,e)=>s+num(e.usd),0),cost=buy+feed+treat+ins+labor+exp;
 return{ym,other,milk,milkKg,sales,soldCount:soldM.length,sold:soldM.map(a=>({tag:a.tag,sale:saleUSD(a),profit:profitBeforeFeed(a)})),buy,feed,treat,ins,labor,exp,income,cost,net:income-cost}}
export function lastMonths(ym,n=6){const out=[];let [y,m]=ym.split('-').map(Number);for(let i=0;i<n;i++){out.unshift(y+'-'+String(m).padStart(2,'0'));if(--m<1){m=12;y--}}return out}
export const curYM=()=>today().slice(0,7);
