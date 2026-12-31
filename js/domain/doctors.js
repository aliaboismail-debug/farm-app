/* الأطباء: حساب كل طبيب (بدون واجهة). كل أجرة / زيارة / دوا دفعو من جيبو = سجل علاج فيه drAcc (اسم الطبيب) وsyp (المبلغ بالليرة).
   بيدخل بتكاليف الحيوانات متل أي علاج، بس ما بيدخل بحساب الصيدليات. الدفعة = سجل «دفعة على الحساب» فيه drAcc. */
import {D,S} from '../state.js';
import {num,today} from './format.js';
import {curRate,rateOn} from './rates.js';
export const EXAMS=['فحص حمل','فحص حالة','جولة تشييك صحي'];
export const DR_SECS=[['all','المزرعة كاملة'],['بقرة حليب','أبقار الحليب'],['بكيرة تخشين','بكاكير التخشين والتلقيح'],['بكيرة تسمين','بكاكير التسمين'],['عجل تسمين','عجول التسمين']];
export const rateAt=d=>rateOn(d)||curRate()||num(S.rate)||1;
export const sypOf=t=>(t.syp!==undefined&&t.syp!==''&&t.syp!==null)?num(t.syp):num(t.costUSD)*rateAt(t.date);
export const usdAt=(syp,d)=>Math.round(syp/rateAt(d)*1e6)/1e6;
export const docByName=n=>(D.doctors||[]).find(d=>d.name===String(n||'').trim());
export const docRows=name=>D.treatments.filter(t=>t.drAcc===name).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id);
/* الدفعات بتسكّر الأقدم أولاً (والدفعة المقدّمة بتغطي اللي بعدها). left = Map(id ← الباقي بالليرة) */
export function docAccount(name){
 const rows=docRows(name),left=new Map(),debts=[];let credit=0,debt=0,paid=0,cash=0;
 for(const t of rows){const v=sypOf(t);
  if(t.kind==='دفعة على الحساب'){paid+=v;credit+=v;for(const d of debts){if(credit<=0.5)break;const tk=Math.min(credit,d.rem);d.rem-=tk;credit-=tk}}
  else if(t.kind==='شراء دين'){debt+=v;const d={id:t.id,rem:v},tk=Math.min(credit,v);d.rem-=tk;credit-=tk;debts.push(d)}
  else cash+=v}
 debts.forEach(d=>{if(d.rem>0.5)left.set(d.id,d.rem)});
 return{rows,left,debt,paid,cash,owed:debt-paid}}
export const docNames=()=>[...new Set([...(D.doctors||[]).map(d=>d.name),...D.treatments.map(t=>t.drAcc).filter(Boolean)])];
export const doctorsOwedSYP=()=>docNames().reduce((s,n)=>{const o=docAccount(n).owed;return s+(o>0?o:0)},0);
export const doctorsOwedUSD=()=>doctorsOwedSYP()/rateAt(today());
export const doctorsPaidUSD=()=>D.treatments.filter(t=>t.drAcc&&t.kind!=='شراء دين').reduce((s,t)=>s+num(t.costUSD),0);
/* سجلات الزيارة الوحدة (نفس vid) بتنعرض سطر واحد */
export function docEvents(name){const a=docAccount(name),m=new Map();
 for(const t of a.rows){const k=t.kind==='دفعة على الحساب'?'p'+t.id:(t.vid?'v'+t.vid:'r'+t.id);
  const e=m.get(k)||m.set(k,{key:k,date:t.date,name:t.name,kind:t.kind,pay:t.kind==='دفعة على الحساب',rows:[],tags:[],syp:0,left:0,notes:t.notes||''}).get(k);
  e.rows.push(t);if(t.tag)e.tags.push(t.tag);e.syp+=sypOf(t);e.left+=a.left.get(t.id)||0}
 return{...a,events:[...m.values()].sort((x,y)=>(y.date||'').localeCompare(x.date||'')||y.rows[0].id-x.rows[0].id)}}
/* تقسيم الأجرة على الرؤوس: basis='visit' المبلغ للزيارة كلها، 'head' المبلغ للراس */
export const splitFee=(amount,basis,n)=>{if(!(n>0))return 0;const per=basis==='head'?amount:amount/n;return Math.round(per*100)/100};
