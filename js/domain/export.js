/* تجهيز بيانات أوراق Excel (بدون تنزيل أو واجهة) */
import {D} from '../state.js';
import {pharmData,supplierBalances} from './accounts.js';
import {fatKind,purposeOf} from './gain.js';
import {adg,buyUSD,byNo,isSold,lastW,noOf,profitBeforeFeed,saleUSD,treatUSDa} from './animals.js';
import {calvingDue} from './breeding.js';
import {milkSYP,milkUSD} from './milk.js';
import {mixCost} from './mixes.js';
import {stockSummary} from './stock.js';
import {workerBalance,workerMonth} from './workers.js';
import {ENT} from './entities.js';
import {docAccount,docByName,docNames,sypOf} from './doctors.js';
import {num,today} from './format.js';
function exportRows(k,extraCols){const E=ENT[k];const F=E.fields.filter(f=>f.k!=='docFee');
 const head=F.map(f=>f.l).concat((extraCols||[]).map(c=>c[0]));
 const items=D[k].slice().sort((a,b)=>k==='animals'?byNo(a,b):(a.date||a.buyDate||'').localeCompare(b.date||b.buyDate||''));
 return [head].concat(items.map(o=>F.map(f=>{const v=(f.k==='no'&&k==='animals')?noOf(o):o[f.k];return v===undefined?'':v}).concat((extraCols||[]).map(c=>c[1](o)))))}
export function exportSheets(){
 const rnd=v=>Math.round(num(v)*100)/100;
 const M=pharmData(),ph=[['الصيدلية','المكان','الهاتف','نقدي $','دين $','دفعات $','المتبقي عليّ $','الإجمالي $']].concat(Object.values(M).map(o=>[o.name,o.loc,o.phone,rnd(o.cash),rnd(o.debt),rnd(o.paid),rnd(o.owed),rnd(o.total)]));
 const sup=supplierBalances(),sp=[['المورد','الرصيد $ (موجب = عليّ)']].concat(Object.keys(sup).map(s=>[s,rnd(sup[s])]));
 const sheets=[
  {name:'الحيوانات',rows:exportRows('animals',[['سعر الشراء $',a=>rnd(buyUSD(a))],['سعر البيع $',a=>isSold(a)?rnd(saleUSD(a)):''],['آخر وزن كغ',a=>{const w=lastW(a);return w?w.w:''}],['الغرض',a=>purposeOf(a)],['زيادة يومية كغ',a=>{const g=fatKind(a)?adg(a):null;return g===null?'':rnd(g)}],['تكلفة العلاجات $',a=>rnd(treatUSDa(a))],['ربح قبل العلف $',a=>{const p=profitBeforeFeed(a);return p===null?'':rnd(p)}]])},
  {name:'الأوزان',rows:exportRows('weights')},
  {name:'العلاجات',rows:exportRows('treatments',[['سعر الصرف يوم الدفع',t=>t.payRate||''],['المدفوع بالليرة',t=>t.paySYP||''],['المبلغ المدخل ل.س',t=>t.costSYP||''],['حساب الطبيب',t=>t.drAcc||''],['مبلغ الطبيب ل.س',t=>t.drAcc?Math.round(sypOf(t)):'']])},
  {name:'الصيدليات',rows:ph},
  {name:'الأطباء',rows:[['الطبيب','النوع','الهاتف','على الحساب ل.س','دفعات ل.س','دفع فوري ل.س','المتبقي ل.س']].concat(docNames().map(n=>{const a=docAccount(n),d=docByName(n)||{};return[n,d.dtype||'',d.phone||'',Math.round(a.debt),Math.round(a.paid),Math.round(a.cash),Math.round(a.owed)]}))},
  {name:'مخزون الأدوية',rows:[['الصنف','الرصيد','الوحدة','حد أدنى','متوسط التكلفة $','قيمة المخزون $','أقرب انتهاء']].concat(stockSummary().map(x=>[x.item,rnd(x.qty),x.unit,x.min||'',rnd(x.avg),rnd(x.valueUSD),x.nextExp]))},
  {name:'حركات المخزون',rows:exportRows('stock')},
  {name:'المعدات والآليات',rows:exportRows('equip')},
  {name:'الصيانة والأعطال',rows:exportRows('eqlog')},
  {name:'العلف',rows:exportRows('feed')},
  {name:'الموردين',rows:sp},
  {name:'التلقيح',rows:exportRows('inseminations',[['الولادة المتوقعة',i=>calvingDue(i.date)]])},
  {name:'الولادات',rows:exportRows('calvings')},
  {name:'الحليب',rows:exportRows('milk',[['الإجمالي ل.س',o=>rnd(milkSYP(o))],['الإجمالي $',o=>rnd(milkUSD(o))]])},
  {name:'الخلطات',rows:[['الخلطة','التاريخ','المادة','كغ','$/كغ','المجموع $']].concat(D.mixes.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).flatMap(m=>(m.ing||[]).map(i=>[m.name,m.date,i.item,num(i.kg),num(i.usd),rnd(num(i.kg)*num(i.usd))]).concat([[m.name,m.date,'الإجمالي',rnd(mixCost(m).kg),rnd(mixCost(m).perKg),rnd(mixCost(m).usd)]])))},
  {name:'توزيع العلف',rows:exportRows('rations')},
  {name:'العمال',rows:exportRows('workers',[['المستحق هالشهر',w=>rnd(workerMonth(w,today().slice(0,7)).accrual)],['الرصيد',w=>rnd(workerBalance(w).due)]])},
  {name:'سجل العمال',rows:exportRows('wlog')},
  {name:'أسعار الصرف',rows:exportRows('rates')}];
 return sheets}
