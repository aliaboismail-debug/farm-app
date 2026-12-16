/* الحضائر: حيوانات بوسم (a.pen = رقم الحضيرة) أو بالعدد فقط (سجل أحداث داخل الحضيرة). بدون واجهة. */
import {D} from '../state.js';
import {addDays,dayDiff,num,today} from './format.js';
import {adg,buyUSD,lastW,present,treatUSDa} from './animals.js';
import {feedOf,itemPrice} from './mixes.js';
import {incUSD} from './incomes.js';
export const PEN_TYPES=['عجول تسمين','بكاكير','أخرى'];
export const OUT_TYPES=['نفوق','بيع','نقل خارج'];
export const penById=id=>D.pens.find(p=>p.id===id);
export const penName=id=>{const p=penById(id);return p?p.name:''};
export const members=p=>D.animals.filter(a=>a.pen===p.id);
export const penTag=p=>'حضيرة: '+p.name;
export const logOf=p=>(p.log||[]).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||num(a.uid)-num(b.uid));
const startDay=p=>p.buyDate||'0000-00-00';
/* عدد الرؤوس بيوم معيّن */
export function headsOn(p,day){
 if(p.mode==='tagged')return members(p).filter(a=>present(a,day)).length;
 if(startDay(p)>day)return 0;
 let n=num(p.headStart);
 logOf(p).forEach(e=>{if((e.date||'')<=day){if(e.type==='استلام')n+=num(e.n);else if(OUT_TYPES.includes(e.type))n-=num(e.n)}});
 return Math.max(0,n)}
/* توزيع علف الحضيرة (للرأس باليوم) المعتمد بيوم معيّن: آخر توزيع تاريخه ≤ اليوم */
export function feedOn(p,day){let r=null;(p.feeds||[]).forEach(f=>{if((f.date||'')<=day&&(!r||f.date>r.date||(f.date===r.date&&num(f.uid)>num(r.uid))))r=f});return r}
export function feedDay(p,day){const f=feedOn(p,day);if(!f)return{kg:0,usd:0,perHeadKg:0,perHeadUSD:0};const parts=(f.parts||[]).filter(x=>num(x.kg)>0);const kg=parts.reduce((s,x)=>s+num(x.kg),0),usd=parts.reduce((s,x)=>s+num(x.kg)*itemPrice(x.item,day),0),h=headsOn(p,day);return{kg:kg*h,usd:usd*h,perHeadKg:kg,perHeadUSD:usd}}
/* علف الحضيرة بين تاريخين (شامل) */
export function feedRange(p,from,to){let kg=0,usd=0;if(!from||!to||from>to||!(p.feeds||[]).length)return{kg,usd};const n=dayDiff(from,to);for(let i=0;i<=n;i++){const x=feedDay(p,addDays(from,i));kg+=x.kg;usd+=x.usd}return{kg,usd}}
const firstFeed=p=>(p.feeds||[]).map(f=>f.date).filter(Boolean).sort()[0]||'';
/* علاجات الحضيرة (سجلات علاج عليها حقل pen) */
export const medsOf=(p,upto)=>D.treatments.filter(t=>t.pen===p.id&&(!upto||(t.date||'')<=upto));
export const medsUSD=(p,upto)=>medsOf(p,upto).reduce((s,t)=>s+num(t.costUSD),0);
/* إيرادات المبيعات (سجلات الإيراد المرتبطة بالحضيرة) */
export const salesOf=p=>D.incomes.filter(i=>i.pen===p.id);
export const salesUSD=p=>salesOf(p).reduce((s,i)=>s+incUSD(i),0);
/* وزن الحضيرة: متوسط وزن الرأس */
export function weightsOfPen(p){
 const out=[];if(p.mode==='tagged'){const M=members(p).filter(a=>present(a,today()));M.forEach(a=>{const w=lastW(a);if(w)out.push({date:w.date,avg:w.w})});return out}
 if(num(p.buyKg)>0&&num(p.headStart)>0&&p.buyDate)out.push({date:p.buyDate,avg:num(p.buyKg)/num(p.headStart),src:'شراء'});
 logOf(p).forEach(e=>{if(e.type==='وزن عينة'&&num(e.n)>0&&num(e.kg)>0)out.push({date:e.date,avg:num(e.kg)/num(e.n),src:'عينة'});else if(e.type==='وزن كلي'&&num(e.kg)>0){const h=headsOn(p,e.date);if(h>0)out.push({date:e.date,avg:num(e.kg)/h,src:'كلي'})}});
 return out.sort((a,b)=>a.date.localeCompare(b.date))}
/* ملخص الحضيرة بيوم معيّن (اليوم افتراضياً) */
export function penSummary(p,upto){
 upto=upto||today();const S={heads:headsOn(p,upto),mode:p.mode};
 if(p.mode==='tagged'){
  const M=members(p),P=M.filter(a=>present(a,upto));let buy=0,feed=0,med=0,feedKg=0;
  P.forEach(a=>{buy+=buyUSD(a);med+=treatUSDa(a);const f=feedOf(a);feed+=f.usd;feedKg+=f.kg});
  const pm=medsUSD(p,upto);
  S.buy=buy;S.feed=feed;S.feedKg=feedKg;S.med=med+pm;S.total=buy+feed+med+pm;S.cost=S.total;
  S.perHead=S.heads>0?S.cost/S.heads:0;
  const W=weightsOfPen(p);S.avgW=W.length?W.reduce((s,x)=>s+x.avg,0)/W.length:null;S.wCount=W.length;
  const G=P.map(a=>adg(a)).filter(x=>x!==null&&x!==undefined);S.adg=G.length?G.reduce((s,x)=>s+x,0)/G.length:null;S.adgN=G.length;
  S.totalW=S.avgW!==null?S.avgW*S.heads:null;S.sold={n:0,cost:0,income:0};S.dead={n:0,cost:0};
  return S}
 /* بالعدد: تسلسل زمني لتقسيم التكلفة المتوسطة على الرؤوس عند كل خروج */
 const buy=num(p.buyUSD);let recv=0,outUSD=0,heads=num(p.headStart);const sold={n:0,cost:0},dead={n:0,cost:0},moved={n:0,cost:0};
 const t0=startDay(p)==='0000-00-00'?(firstFeed(p)||upto):startDay(p);
 const cum=d=>{const fr=feedRange(p,firstFeed(p)||d,d);return fr.usd+medsUSD(p,d)};
 logOf(p).filter(e=>(e.date||'')<=upto).forEach(e=>{
  if(e.type==='استلام'){recv+=num(e.usd);heads+=num(e.n);return}
  if(!OUT_TYPES.includes(e.type))return;
  const pool=buy+recv+cum(e.date)-outUSD,per=heads>0?pool/heads:0,c=Math.max(0,per*num(e.n));outUSD+=c;heads-=num(e.n);
  if(e.type==='بيع'){sold.n+=num(e.n);sold.cost+=c}else if(e.type==='نفوق'){dead.n+=num(e.n);dead.cost+=c}else{moved.n+=num(e.n);moved.cost+=c}});
 const feed=feedRange(p,firstFeed(p)||upto,upto),med=medsUSD(p,upto);
 S.buy=buy+recv;S.feed=feed.usd;S.feedKg=feed.kg;S.med=med;S.total=buy+recv+feed.usd+med;S.cost=S.total-outUSD;
 S.perHead=S.heads>0?S.cost/S.heads:0;
 const W=weightsOfPen(p);S.avgW=W.length?W[W.length-1].avg:null;S.wCount=W.length;
 if(W.length>=2){const d=dayDiff(W[0].date,W[W.length-1].date);S.adg=d>0?(W[W.length-1].avg-W[0].avg)/d:null}else S.adg=null;
 S.totalW=S.avgW!==null?S.avgW*S.heads:null;
 sold.income=salesUSD(p);S.sold=sold;S.dead=dead;S.moved=moved;S.t0=t0;return S}
/* متوسط تكلفة الرأس بحضيرة بالعدد بيوم معيّن (لنقل أو بيع جزئي جديد) */
export function perHeadOn(p,day){const S=penSummary(p,day);return S.perHead}
