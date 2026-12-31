/* حسابات الصيدليات والموردين: الدفعات، الدين، ونقدي مقابل دين (بدون واجهة) */
import {D} from '../state.js';
import {docAccount,docNames,sypOf} from './doctors.js';
import {num,today} from './format.js';
import {rateOn} from './rates.js';
import {FARM_SRC} from './srcconst.js';
export const tKind=t=>t.kind||'شراء نقدي';
/* نوع الدواء للتنبيهات: «رباعي ايفر مكتين» و«رباعي اباماك» نفس النوع، فالتنبيه القديم بيروح لما تعطي الثاني */
export const GROUP_WORDS=['رباعي','طباق','دمي','فيتامين','طفيليات'];
export const groupOf=t=>{const g=String(t.group||'').trim();if(g)return g;const n=String(t.name||'');return GROUP_WORDS.find(w=>n.includes(w))||n};
export function pharmData(){const m={};D.treatments.forEach(t=>{if(t.kind===FARM_SRC||t.drAcc)return;const p=(t.pharmacy||'').trim()||'(بدون اسم)';const o=m[p]=m[p]||{name:p,loc:'',phone:'',cash:0,debt:0,paid:0,rows:[]};
 if(t.pharmLoc)o.loc=t.pharmLoc;if(t.pharmPhone)o.phone=t.pharmPhone;const k=tKind(t),c=num(t.costUSD);
 if(k==='شراء نقدي')o.cash+=c;else if(k==='شراء دين')o.debt+=c;else o.paid+=c;o.rows.push(t)});
 Object.values(m).forEach(o=>{o.total=o.cash+o.debt;o.owed=o.debt-o.paid});return m}
export function supplierBalances(){const m={};D.feed.forEach(f=>{const s=f.supplier||'—';m[s]=m[s]||0;const t=num(f.totalUSD);
 if(f.kind==='شراء دين')m[s]+=t;else if(f.kind==='دفعة'||f.kind==='سلفة')m[s]-=t});return m}
export const TACC={amt:t=>num(t.costUSD),cls:t=>{const k=tKind(t);return k==='دفعة على الحساب'?'pay':k==='شراء دين'?'debt':'cash'}};
export const FACC={amt:t=>num(t.totalUSD),cls:t=>{const k=t.kind;return(k==='دفعة'||k==='سلفة')?'pay':k==='شراء دين'?'debt':'cash'}};
export function pharmGroups(){const M=pharmData(),m={};Object.keys(M).forEach(n=>m[n]={name:n,rows:M[n].rows,loc:M[n].loc,phone:M[n].phone});return m}
export function feedGroups(){const m={};D.feed.forEach(f=>{const s=(f.supplier||'').trim()||'(بدون اسم)';(m[s]=m[s]||{name:s,rows:[]}).rows.push(f)});return m}
export function pharmCalc(groups,mode,custom,acc){acc=acc||TACC;
 const last=rateOn(today()),vr=(mode==='custom'&&num(custom)>0)?num(custom):last;
 const mr=d=>mode==='day'?rateOn(d):vr;
 const R={vr,last,mode,cashUSD:0,debtUSD:0,paidUSD:0,paidSYP:0,owedUSD:0,owedSYP:0,buySYP:0,debtSYP:0,wouldCashSYP:0,rowSYP:{},rowRate:{}};
 groups.forEach(rows=>{const debts=[],pays=[];
  rows.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id)).forEach(t=>{const c=acc.cls(t),u=acc.amt(t);
   if(c==='pay'){pays.push(t);return}
   R.rowRate[t.id]=mr(t.date);R.rowSYP[t.id]=u*mr(t.date);R.buySYP+=u*mr(t.date);
   if(c==='cash')R.cashUSD+=u;else{R.debtUSD+=u;debts.push({t,u,rem:u,paid:0})}});
  let extra=0;
  pays.forEach(p=>{const u=acc.amt(p),psyp=num(p.paySYP)>0?num(p.paySYP):u*(num(p.payRate)>0?num(p.payRate):rateOn(p.date)),eff=u>0?psyp/u:0;
   R.paidUSD+=u;R.paidSYP+=psyp;R.rowSYP[p.id]=psyp;R.rowRate[p.id]=eff;
   let a=u;for(const d of debts){if(a<=1e-9)break;const tk=Math.min(a,d.rem);d.rem-=tk;d.paid+=tk*eff;a-=tk}extra+=a});
  debts.forEach(d=>{const un=d.rem*mr(d.t.date);R.debtSYP+=d.paid+un;R.wouldCashSYP+=d.u*rateOn(d.t.date);R.owedUSD+=d.rem;R.owedSYP+=un});
  if(extra>1e-9){R.owedUSD-=extra;R.owedSYP-=extra*vr}});
 R.diffSYP=R.debtSYP-R.wouldCashSYP;R.diffUSD=vr>0?R.diffSYP/vr:0;return R}
export const negRows=k=>D[k].filter(r=>(k==='feed'?num(r.totalUSD):num(r.costUSD))<0);

/* ديون الصيدليات غير المسدّدة لكل علاج: الدفعات بتسدد الأقدم أولاً (الدفعة المقدّمة بتغطي الأحدث). بيرجّع Map(رقم العلاج ← المتبقي بالدولار) */
export function unpaidDebts(){const m=new Map(),g={};
 D.treatments.forEach(t=>{if(t.kind===FARM_SRC||t.drAcc)return;const p=(t.pharmacy||'').trim()||'(بدون اسم)';(g[p]=g[p]||[]).push(t)});
 Object.values(g).forEach(rows=>{const debts=[];let credit=0;
  rows.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id)).forEach(t=>{const k=tKind(t),u=num(t.costUSD);
   if(k==='دفعة على الحساب'){credit+=u;for(const d of debts){if(credit<=1e-9)break;const tk=Math.min(credit,d.rem);d.rem-=tk;credit-=tk}}
   else if(k==='شراء دين'){const d={t,rem:u},tk=Math.min(credit,u);d.rem-=tk;credit-=tk;debts.push(d)}});
  debts.forEach(d=>{if(d.rem>1e-6)m.set(d.t.id,d.rem)})});
 for(const n of docNames())for(const[id,rem]of docAccount(n).left){const t=D.treatments.find(x=>x.id===id);if(t&&sypOf(t)>0)m.set(id,num(t.costUSD)*rem/sypOf(t))}
 return m}
