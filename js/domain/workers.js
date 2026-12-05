/* العمال: الاستحقاق اليومي، الخصومات، الدفعات، الرصيد (بدون واجهة).
   قواعد: اليوم = الراتب ÷ 30 · الجمعة والأعياد بدون راتب (إلا إذا «مدفوعة» للعامل) · «إجازة» توقف الاستحقاق لحد ما ترجع «حاضر»
   · «يوم جزئي» بيحل مكان اليوم (0 = غياب) · استحقاق الشهر ما بيزيد عن الراتب الشهري · ما في استحقاق للمستقبل */
import {D} from '../state.js';
import {rateOn} from './rates.js';
import {addDays,num,today} from './format.js';
export const KINDS=['حالة: حاضر','حالة: إجازة','حالة: انتهت الخدمة','يوم جزئي','خصم','دفعة','عطلة'];
export const DAYS=30;
const ymOf=d=>d.slice(0,7);
const lastDay=ym=>{const[y,m]=ym.split('-').map(Number);return ym+'-'+String(new Date(y,m,0).getDate()).padStart(2,'0')};
export const isFriday=d=>new Date(d+'T00:00:00').getDay()===5;
export function months(from,to){const out=[];let y=+from.slice(0,4),m=+from.slice(5,7);const ye=+to.slice(0,4),me=+to.slice(5,7);while(y<ye||(y===ye&&m<=me)){out.push(y+'-'+String(m).padStart(2,'0'));if(++m>12){m=1;y++}}return out}
/* فهرس سجلات عامل (حالات، أيام جزئية، عطل، خصومات، دفعات) */
function index(w){const L=D.wlog.filter(r=>r.worker===w.name||(r.worker==='الكل'&&r.kind==='عطلة'));
 const st=L.filter(r=>(r.kind||'').startsWith('حالة')).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id),part=new Map(),hol=new Set();
 L.forEach(r=>{if(r.kind==='يوم جزئي')part.set(r.date,Math.min(1,Math.max(0,num(r.frac))));if(r.kind==='عطلة')hol.add(r.date)});
 return{st,part,hol,ded:L.filter(r=>r.kind==='خصم'),pay:L.filter(r=>r.kind==='دفعة')}}
const statusOn=(ix,d)=>{let s='حاضر';for(const r of ix.st){if(r.date<=d)s=r.kind.slice(6);else break}return s};
/* استحقاق يوم واحد بالليرة */
export function dayPay(w,d,ix=index(w)){const daily=num(w.salary)/DAYS;if(!w.startDate||d<w.startDate)return 0;
 if(statusOn(ix,d)!=='حاضر')return 0;
 if(ix.part.has(d))return daily*ix.part.get(d);
 if(isFriday(d)||ix.hol.has(d))return w.offPaid==='نعم'?daily:0;
 return daily}
/* كشف شهر: أيام مدفوعة، المستحق (بسقف الراتب)، الخصومات، الدفعات، الصافي */
export function workerMonth(w,ym,ix=index(w)){const first=ym+'-01',to=lastDay(ym)<today()?lastDay(ym):today(),from=w.startDate&&w.startDate>first?w.startDate:first;let sum=0;
 if(from<=to){for(let d=from;d<=to;d=addDays(d,1))sum+=dayPay(w,d,ix)}
 const sal=num(w.salary),accrual=Math.min(sum,sal),ded=ix.ded.filter(r=>ymOf(r.date||'')===ym).reduce((s,r)=>s+num(r.amount),0),pay=ix.pay.filter(r=>ymOf(r.date||'')===ym).reduce((s,r)=>s+num(r.amount),0);
 return{ym,days:sal>0?accrual/(sal/DAYS):0,accrual,ded,pay,net:accrual-ded-pay}}
/* الرصيد الكلي: موجب = مستحق للعامل، سالب = سلفة عليه */
export function workerBalance(w){if(!w.startDate)return{accrual:0,ded:0,pay:0,bal:0};const ix=index(w);let a=0,d=0,p=0;
 months(w.startDate.slice(0,7),today().slice(0,7)).forEach(ym=>{const m=workerMonth(w,ym,ix);a+=m.accrual;d+=m.ded;p+=m.pay});
 const extra=ix.pay.filter(r=>ymOf(r.date||'')<w.startDate.slice(0,7)||ymOf(r.date||'')>today().slice(0,7)).reduce((s,r)=>s+num(r.amount),0);
 return{accrual:a,ded:d,pay:p+extra,bal:a-d-p-extra}}
export const statusToday=w=>{if(!w.startDate||w.startDate>today())return 'لم يبدأ';return statusOn(index(w),today())};
/* تكلفة العمالة بالدولار (الاستحقاق − الخصومات) بسعر صرف نهاية كل شهر (أو اليوم للشهر الحالي) */
export function laborUSD(){let t=0;D.workers.forEach(w=>{if(!w.startDate)return;const ix=index(w);months(w.startDate.slice(0,7),today().slice(0,7)).forEach(ym=>{const m=workerMonth(w,ym,ix),r=rateOn(lastDay(ym)<today()?lastDay(ym):today());if(r>0)t+=(m.accrual-m.ded)/r})});return t}
export function laborMonthUSD(ym=today().slice(0,7)){let t=0;const r=rateOn(lastDay(ym)<today()?lastDay(ym):today());D.workers.forEach(w=>{if(w.startDate&&r>0){const m=workerMonth(w,ym);t+=(m.accrual-m.ded)/r}});return t}
