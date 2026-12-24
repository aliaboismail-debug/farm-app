/* توزيع التكاليف والإيرادات العامة على الحيوانات حسب الأقسام (بدون واجهة، بالدولار).
   القاعدة: المبلغ بيتقسم بالتساوي على رؤوس الأقسام المختارة اللي كانت موجودة بالمزرعة بتاريخ المبلغ (أو خلال الشهر للرواتب).
   الأقسام فاضية = كل المزرعة. إذا ما في ولا حيوان بالفترة، المبلغ بيروح لـ«غير موزّع» وبيضل محسوب بصافي المزرعة.
   - الرواتب: حسب اختصاص العامل (spec)؛ حارس / عامل زراعي / عامل لكل المزرعة أو بدون اختصاص = كل المزرعة.
   - المصاريف العامة (expenses) والإيرادات الأخرى (incomes): حسب الحقل secs. */
import {D} from '../state.js';
import {num} from './format.js';
import {purposeOf} from './gain.js';
import {incUSD} from './incomes.js';
import {laborByMonth} from './workers.js';
import {SECOPTS,WSPEC} from './secopts.js';
export {SECOPTS,WSPEC};
const PUR=SECOPTS.map(x=>x[0]);
export const secsText=(arr,opts=SECOPTS)=>{const a=Array.isArray(arr)?arr:[];return a.length?a.map(k=>(opts.find(o=>o[0]===k)||[k,k])[1]).join('، '):'كل المزرعة'};
export const expUSD=e=>num(e.usd);
export const workerSecs=w=>{const s=Array.isArray(w.spec)?w.spec:[],sec=s.filter(x=>PUR.includes(x));return s.length&&sec.length===s.length?sec:[]};
const presentIn=(a,from,to)=>(!a.buyDate||a.buyDate<=to)&&(!a.saleDate||a.saleDate>=from);
export function allocAll(){
 const by={},pool={labor:0,exp:0,inc:0},tot={labor:0,exp:0,inc:0};
 const spread=(kind,usd,secs,from,to)=>{if(!usd)return;tot[kind]+=usd;
  const hs=D.animals.filter(a=>presentIn(a,from,to)&&(!secs.length||secs.includes(purposeOf(a))));
  if(!hs.length){pool[kind]+=usd;return}
  const sh=usd/hs.length;hs.forEach(a=>{const o=by[a.tag]||(by[a.tag]={labor:0,exp:0,inc:0});o[kind]+=sh})};
 laborByMonth().forEach(({w,ym,usd})=>spread('labor',usd,workerSecs(w),ym+'-01',ym+'-31'));
 (D.expenses||[]).forEach(e=>spread('exp',expUSD(e),Array.isArray(e.secs)?e.secs:[],e.date||'',e.date||''));
 (D.incomes||[]).forEach(i=>spread('inc',incUSD(i),Array.isArray(i.secs)?i.secs:[],i.date||'',i.date||''));
 return{by,pool,tot}}
