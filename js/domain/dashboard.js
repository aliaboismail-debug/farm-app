/* حسابات لوحة القيادة والتنبيهات (بدون واجهة) */
import {D} from '../state.js';
import {groupOf,pharmData,supplierBalances,tKind} from './accounts.js';
import {farmGain} from './gain.js';
import {doctorsOwedUSD,doctorsPaidUSD} from './doctors.js';
import {buyUSD,isSold,present,profitBeforeFeed,saleUSD} from './animals.js';
import {laborUSD} from './workers.js';
import {dayDiff,num,today} from './format.js';
export function dashData(){
 const A=D.animals,inF=A.filter(a=>!isSold(a)),sold=A.filter(isSold);
 const buy=A.reduce((s,a)=>s+buyUSD(a),0);
 const trs=D.treatments.filter(t=>tKind(t)!=='دفعة على الحساب'),tr=trs.reduce((s,t)=>s+num(t.costUSD),0);
 const br=D.inseminations.reduce((s,i)=>s+num(i.costUSD),0),lab=laborUSD();
 const PH=Object.values(pharmData()),owedPh=PH.filter(p=>p.owed>0).reduce((s,p)=>s+p.owed,0);
 const fbuy=D.feed.filter(f=>f.kind==='شراء نقدي'||f.kind==='شراء دين'),feedT=fbuy.reduce((s,f)=>s+num(f.totalUSD),0);
 const owed=Object.values(supplierBalances()).filter(v=>v>0).reduce((s,v)=>s+v,0);
 const owedDr=doctorsOwedUSD(),paid=doctorsPaidUSD()+PH.reduce((s,p)=>s+num(p.cash)+num(p.paid),0)+D.feed.filter(f=>f.kind==='شراء نقدي'||f.kind==='دفعة'||f.kind==='سلفة').reduce((s,f)=>s+num(f.totalUSD),0);
 const avgAdg=farmGain().calves.adg;
 const pf=sold.reduce((s,a)=>s+(profitBeforeFeed(a)||0),0),dueSoon=dueAll();
 /* سلاسل شهرية للرسوم */
 const mk=d=>d&&String(d).length>=7?String(d).slice(0,7):null,B={},F={},T={},S2={};let neg=false;
 const add=(o,d,v)=>{const m=mk(d);if(m)o[m]=(o[m]||0)+v};
 A.forEach(a=>add(B,a.buyDate,buyUSD(a)));sold.forEach(a=>add(S2,a.saleDate,saleUSD(a)));
 fbuy.forEach(f=>add(F,f.date,num(f.totalUSD)));trs.forEach(t=>{const v=num(t.costUSD);if(v<0)neg=true;add(T,t.date,v)});
 const all=[...new Set([...Object.keys(B),...Object.keys(F),...Object.keys(T),...Object.keys(S2)])].sort(),months=[];
 if(all.length){let [y,m]=all[0].split('-').map(Number);const last=all[all.length-1];while(true){const k=y+'-'+String(m).padStart(2,'0');months.push(k);if(k>=last)break;m++;if(m>12){m=1;y++}}}
 const ms=months.slice(-12),cl=v=>Math.max(0,v||0);
 const eom=k=>{const [y,m]=k.split('-').map(Number),d=new Date(y,m,0),e=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return e>today()?today():e};
 return{inF,sold,buy,tr,owedPh,owedDr,feedT,owed,paid,avgAdg,pf,dueSoon,total:buy+feedT+tr+br+lab+(D.expenses||[]).reduce((s,e)=>s+num(e.usd),0),br,lab,debts:owed+owedPh+owedDr,neg,
  months:ms,B:ms.map(k=>cl(B[k])),F:ms.map(k=>cl(F[k])),T:ms.map(k=>cl(T[k])),S:ms.map(k=>cl(S2[k])),cnt:ms.map(k=>A.filter(a=>present(a,eom(k))).length)}}
export function dueAll(){const soldTags=new Set(D.animals.filter(isSold).map(a=>a.tag));return D.treatments.filter(t=>t.nextDue&&!t.remindOff&&!soldTags.has(t.tag)&&tKind(t)!=='دفعة على الحساب'&&!D.treatments.some(u=>u.tag===t.tag&&groupOf(u)===groupOf(t)&&u.date>t.date)).map(t=>({...t,late:dayDiff(t.nextDue,today())}))}
export const overdue=()=>dueAll().filter(t=>t.late>0);
