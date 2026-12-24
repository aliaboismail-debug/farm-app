/* العمال (مطابق للشيت v30 مع توضيح صاحب المزرعة): الراتب الشهري يتقسم حسب أيام الشهر الفعلية (28/30/31) وحسب نوع الدوام:
   «مع عطلة»: الراتب ÷ أيام العمل بالشهر (بدون الجمع والأعياد) · «بدون عطلة»: الراتب ÷ كل أيام الشهر وكل الأيام دوام · «مياومة»: الحقل = أجر اليوم.
   الدوام الكامل = الراتب الكامل بأي شهر. «حالة: إجازة/انتهت الخدمة» توقف الأجر لحد ما ترجع «حاضر» · «حالة: مرضي» أجرها نسبة (إعدادات)
   · «يوم جزئي» (0 .. 1) بيحل مكان اليوم (1 = دوام يوم جمعة/عيد) · «تأخير» (ساعات) بيخصم نسبة من أجر اليوم حسب الجدول (إعدادات)
   · «تعديل الراتب» (الراتب الجديد من تاريخ معيّن، الأيام القديمة بسعرها القديم) · ما في استحقاق للمستقبل ولا قبل تاريخ البدء */
import {D,S} from '../state.js';
import {addDays,num,today} from './format.js';
export const MODES=['مع عطلة','بدون عطلة','مياومة'];
export const PERIODS=['شهري','أسبوعي','يومي'];
export const KINDS=['حالة: حاضر','حالة: إجازة','حالة: مرضي','حالة: انتهت الخدمة','يوم جزئي','تأخير','مكافأة','خصم','سلفة','خصم سلفة','دفعة','تعديل الراتب','عطلة'];
export const MONEY_KINDS=['مكافأة','خصم','سلفة','خصم سلفة','دفعة','تعديل الراتب'];
export const LATE_DEFAULT='1:10, 2:20, 3:35, 4:50';
/* جدول التأخير والمرضي قابلين للتعديل من الإعدادات: S.wLate نص «ساعات:نسبة%» و S.wSickPct نسبة أجر يوم المرضي */
export function lateTable(txt=S.wLate){const t=String(txt==null||txt===''?LATE_DEFAULT:txt).split(/[,،;\n]+/).map(x=>x.split(':').map(y=>parseFloat(String(y).replace('%','').trim()))).filter(a=>a.length===2&&a[0]>=0&&a[1]>=0&&a[1]<=100).map(([h,p])=>[h,p/100]).sort((a,b)=>a[0]-b[0]);return[[0,0],...t]}
export const sickPct=()=>{const v=parseFloat(S.wSickPct);return v>=0&&v<=100?v/100:0};
export const DAYS=30;
const ymOf=d=>d.slice(0,7);
const dim=ym=>{const[y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()};
const lastDay=ym=>ym+'-'+String(dim(ym)).padStart(2,'0');
export const isFriday=d=>new Date(d+'T00:00:00').getDay()===5;
export const modeOf=w=>{const m=w.offMode;if(m==='أيام العمل فقط')return 'مع عطلة';if(m==='طول الشهر بدون عطلة')return 'بدون عطلة';return m||(w.offPaid==='نعم'?'بدون عطلة':'مع عطلة')};
/* نوع الراتب: شهري (الافتراضي) أو أسبوعي أو يومي. «مياومة» القديمة = يومي */
export const periodOf=w=>modeOf(w)==='مياومة'?'يومي':(PERIODS.includes(w.payPeriod)?w.payPeriod:'شهري');
/* أيام الدوام بأسبوع التاريخ d (السبت..الجمعة) بدون الجمعة والعطل الرسمية: الراتب الأسبوعي ÷ هالعدد (عادةً 6) */
const weekWork=(d,ix)=>{const back=(new Date(d+'T00:00:00').getDay()+1)%7,s=addDays(d,-back);let c=0;for(let i=0;i<7;i++){const x=addDays(s,i);if(!isFriday(x)&&!ix.hol.has(x))c++}return c};
export function months(from,to){const out=[];let y=+from.slice(0,4),m=+from.slice(5,7);const ye=+to.slice(0,4),me=+to.slice(5,7);while(y<ye||(y===ye&&m<=me)){out.push(y+'-'+String(m).padStart(2,'0'));if(++m>12){m=1;y++}}return out}
export const latePct=h=>{let p=0;for(const[a,b]of lateTable())if(h>=a)p=b;return p};
/* فهرس سجلات عامل */
function index(w){const L=D.wlog.filter(r=>r.worker===w.name||(r.worker==='الكل'&&r.kind==='عطلة'));
 const by=f=>L.filter(f).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id);
 const st=by(r=>(r.kind||'').startsWith('حالة')),sal=by(r=>r.kind==='تعديل الراتب'),part=new Map(),hol=new Set(),late=new Map();
 L.forEach(r=>{if(r.kind==='يوم جزئي')part.set(r.date,Math.min(1,Math.max(0,num(r.frac))));if(r.kind==='عطلة')hol.add(r.date);if(r.kind==='تأخير')late.set(r.date,(late.get(r.date)||0)+num(r.amount))});
 const k=n=>L.filter(r=>r.kind===n);
 return{st,sal,part,hol,late,bonus:k('مكافأة'),ded:k('خصم'),adv:k('سلفة'),advBack:k('خصم سلفة'),pay:k('دفعة'),wd:new Map()}}
const statusOn=(ix,d)=>{let s='حاضر';for(const r of ix.st){if(r.date<=d)s=r.kind.slice(6);else break}return s};
export const salaryOn=(w,d,ix=index(w))=>{let s=num(w.salary);for(const r of ix.sal){if(r.date<=d)s=num(r.amount);else break}return s};
function workDays(ym,ix){let c=ix.wd.get(ym);if(c!==undefined)return c;const n=dim(ym);c=0;for(let i=1;i<=n;i++){const d=ym+'-'+String(i).padStart(2,'0');if(!isFriday(d)&&!ix.hol.has(d))c++}ix.wd.set(ym,c);return c}
/* تفصيل يوم واحد: نسبة اليوم + الأجر (بالليرة) */
export function dayInfo(w,d,ix=index(w)){const none={f:0,pay:0,rate:0,k:''};if(!w.startDate||d<w.startDate||d>today())return none;
 const mode=modeOf(w),stt=statusOn(ix,d);if(stt==='انتهت الخدمة')return{...none,k:'انتهت الخدمة'};
 let f,why='';if(ix.part.has(d)){f=ix.part.get(d);why='غياب'}
 else if(mode!=='بدون عطلة'&&(isFriday(d)||ix.hol.has(d))){f=0;why=ix.hol.has(d)?'عطلة رسمية':'جمعة'}
 else if(stt==='إجازة'){f=0;why='إجازة'}else if(stt==='مرضي'){f=sickPct();why='مرضي'}else f=1;
 if(!f)return{...none,k:why};
 const ym=ymOf(d),sal=salaryOn(w,d,ix);let rate;
 const per=periodOf(w);
 if(per==='يومي')rate=sal;else if(per==='أسبوعي')rate=mode==='بدون عطلة'?sal/7:sal/(weekWork(d,ix)||6);
 else if(mode==='مع عطلة')rate=sal/(workDays(ym,ix)||dim(ym));else rate=sal/dim(ym);
 const h=ix.late.get(d)||0;return{f,pay:f*rate*(1-(h>0?latePct(h):0)),rate,k:f===1?'دوام':(why==='مرضي'?'مرضي':'دوام جزئي'),late:h}}
export const dayPay=(w,d,ix=index(w))=>dayInfo(w,d,ix).pay;
const sumIn=(L,ym)=>L.filter(r=>ymOf(r.date||'')===ym).reduce((s,r)=>s+num(r.amount),0);
/* كشف شهر */
export function workerMonth(w,ym,ix=index(w)){const first=ym+'-01',to=lastDay(ym)<today()?lastDay(ym):today(),from=w.startDate&&w.startDate>first?w.startDate:first;let acc=0,days=0;
 if(w.startDate&&from<=to)for(let d=from;d<=to;d=addDays(d,1)){const i=dayInfo(w,d,ix);acc+=i.pay;days+=i.f}
 const bonus=sumIn(ix.bonus,ym),ded=sumIn(ix.ded,ym),pay=sumIn(ix.pay,ym),adv=sumIn(ix.adv,ym),advBack=sumIn(ix.advBack,ym);
 return{ym,days,accrual:acc,bonus,ded,pay,adv,advBack,net:acc+bonus-ded-advBack-pay}}
const tot=L=>L.reduce((s,r)=>s+num(r.amount),0);
/* الرصيد الكلي. bal = الباقي للعامل قبل السلف (موجب = مستحق له)، advBal = رصيد السلف المتبقي، due = الصافي المستحق الآن */
export function workerBalance(w){const ix=index(w);let a=0;if(w.startDate)months(w.startDate.slice(0,7),today().slice(0,7)).forEach(ym=>{a+=workerMonth(w,ym,ix).accrual});
 const bonus=tot(ix.bonus),ded=tot(ix.ded),pay=tot(ix.pay),adv=tot(ix.adv),advBack=tot(ix.advBack),bal=a+bonus-ded-advBack-pay,advBal=adv-advBack;
 return{accrual:a,bonus,ded,pay,adv,advBack,advBal,bal,due:bal-advBal}}
export const statusToday=w=>{if(!w.startDate||w.startDate>today())return 'لم يبدأ';return statusOn(index(w),today())};
/* التكلفة بالدولار: كل يوم بسعر صرف يومه، + المكافآت − الخصومات بسعر يومها */
function rateFn(){const R=D.rates.map(r=>({d:r.date,r:num(r.rate)})).sort((a,b)=>a.d.localeCompare(b.d)),def=num(S.rate),memo=new Map();
 return d=>{if(memo.has(d))return memo.get(d);let v=def;for(let i=R.length-1;i>=0;i--)if(R[i].d<=d){v=R[i].r;break}memo.set(d,v);return v}}
function costUSD(w,ym,rf){const ix=index(w);if(!w.startDate)return 0;const first=ym?ym+'-01':w.startDate,to=ym?(lastDay(ym)<today()?lastDay(ym):today()):today(),from=w.startDate>first?w.startDate:first;let t=0;
 for(let d=from;d<=to;d=addDays(d,1)){const p=dayPay(w,d,ix),r=rf(d);if(p&&r>0)t+=p/r}
 const inR=r=>!ym||ymOf(r.date||'')===ym;
 ix.bonus.filter(inR).forEach(r=>{const x=rf(r.date);if(x>0)t+=num(r.amount)/x});ix.ded.filter(inR).forEach(r=>{const x=rf(r.date);if(x>0)t-=num(r.amount)/x});return t}
export function laborUSD(){const rf=rateFn();return D.workers.reduce((s,w)=>s+costUSD(w,null,rf),0)}
/* تكلفة كل عامل شهر بشهر (لتوزيعها على أقسام اختصاصو): مجموعها = laborUSD() */
const nextYm=ym=>{const[y,m]=ym.split('-').map(Number);return m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')};
export function laborByMonth(){const rf=rateFn(),out=[],end=today().slice(0,7);
 D.workers.forEach(w=>{if(!w.startDate)return;for(let ym=ymOf(w.startDate);ym<=end;ym=nextYm(ym)){const u=costUSD(w,ym,rf);if(Math.abs(u)>1e-9)out.push({w,ym,usd:u})}});return out}
export function laborMonthUSD(ym=today().slice(0,7)){const rf=rateFn();return D.workers.reduce((s,w)=>s+costUSD(w,ym,rf),0)}
/* تقرير شهري مفصل لعامل: عدّادات الأيام + قائمة الأيام غير العادية + الحركات المالية */
export function workerReport(w,ym){const ix=index(w),first=ym+'-01',to=lastDay(ym)<today()?lastDay(ym):today(),from=w.startDate&&w.startDate>first?w.startDate:first;
 const c={دوام:0,'دوام جزئي':0,غياب:0,جمعة:0,'عطلة رسمية':0,إجازة:0,مرضي:0,'انتهت الخدمة':0},odd=[];let late=0,acc=0,days=0,rt=0;
 if(w.startDate&&from<=to)for(let d=from;d<=to;d=addDays(d,1)){const i=dayInfo(w,d,ix);acc+=i.pay;days+=i.f;if(i.rate)rt=i.rate;if(i.k in c)c[i.k]++;if(i.late)late+=i.late;
  if(i.k&&i.k!=='دوام'&&!(i.k==='جمعة'))odd.push({d,k:i.k,f:i.f,pay:i.pay,late:i.late||0});else if(i.late)odd.push({d,k:'دوام',f:i.f,pay:i.pay,late:i.late})}
 const inM=L=>L.filter(r=>ymOf(r.date||'')===ym).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(r=>({d:r.date,amount:num(r.amount),notes:r.notes||''}));
 const m=workerMonth(w,ym,ix);
 return{ym,counts:c,odd,lateHours:late,accrual:acc,days,money:{bonus:inM(ix.bonus),ded:inM(ix.ded),adv:inM(ix.adv),advBack:inM(ix.advBack),pay:inM(ix.pay)},month:m,mode:modeOf(w),period:periodOf(w),salary:salaryOn(w,to,ix),rate:rt}}
