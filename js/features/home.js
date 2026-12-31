/* الصفحة الرئيسية (لوحة القيادة) */
import {farmGain,gsgn} from '../domain/gain.js';
import {breedAlerts} from '../domain/breeding.js';
import {dashData,overdue} from '../domain/dashboard.js';
import {addDays,dayDiff,esc,fmtD,num,sgn,syp,today,usd} from '../domain/format.js';
import {curRate} from '../domain/rates.js';
import {D,S} from '../state.js';
import {barChart,lineChart,monLbl} from '../ui/charts.js';
import {$} from '../ui/dom.js';
import {ic,ltr} from '../ui/icons.js';
import {nav} from '../ui/shell.js';
import {openScan} from './qr.js';
import {openAssistant,openQuickAdd} from './assistant.js';
import {openAlerts} from './alerts.js';
import {profitReport} from '../domain/profit.js';
import {openProfit} from './profit.js';
import {integrityChecks} from '../domain/integrity.js';
import {goToIssue,openIssues} from './issues.js';
import {stockAlerts} from '../domain/stock.js';
import {equipAlerts} from '../domain/equip.js';
import {openFetchRate,openRates} from './rates.js';
import {openHelp} from './settings.js';
import {receivables} from '../domain/sales.js';
const ODL0=()=>overdue();
export function home(){
 const A=D.animals,X=dashData(),late=ODL0().length,ODL=overdue(),BR=breedAlerts(14);
 const K=(go,ico,val,lab,cls='')=>`<button type="button" class="kpi ${cls}" data-go="${go}"><span class="ki">${ic(ico,22)}</span><span class="kv">${ltr(val)}</span><span class="kl">${lab}</span></button>`;
 const rr=D.rates.slice().sort((a,b)=>a.date.localeCompare(b.date)).pop(),age=rr?dayDiff(today(),rr.date):null;
 const rateCard=`<div class="ratecard ${age!==null&&age>3?'old':''}" data-go="rates"><div class="ri">${ic('dollar',24)}</div><div><small>سعر الدولار اليوم (دمشق)</small><b>${ltr(syp(curRate()))}</b><small>${rr?(age>3?'آخر تحديث قبل '+age+' يوم — حدّثه':'آخر تحديث: '+fmtD(rr.date)+(rr.auto?' · تلقائي':' · يدوي')):'ما في سعر مسجّل'}</small></div><button class="btn gold sm" data-go="fetch" aria-label="تحديث السعر">${ic('refresh',18)} تحديث</button></div>`;
 const IC=integrityChecks(),ITOT=IC.reduce((n,c)=>n+c.n,0),ONE=ITOT===1?IC.find(c=>c.n).all[0]:null;
 const rpInc=(()=>{const lim=addDays(today(),-3),by={};D.rations.filter(r=>r.auto).forEach(r=>{(by[r.tag]=by[r.tag]||[]).push(r)});const out=[];for(const tag of Object.keys(by)){const l=by[tag].sort((x,y)=>(x.date||'').localeCompare(y.date||'')||num(x.id)-num(y.id)),n=l[l.length-1],p=l[l.length-2];if(p&&n.date>=lim&&num(n.kgPerDay)>num(p.kgPerDay))out.push(`<div class="it">${esc(tag)}: ${num(p.kgPerDay)} ← <b>${num(n.kgPerDay)} كغ/يوم</b> (${fmtD(n.date)})</div>`)}return out})();
 const FG=farmGain(),gRow=(t,g)=>g.n?(g.counted?`<div class="meta">${t}: <b>${g.adg===null?'—':sgn(g.adg)+' كغ/يوم'}</b> · الزيادة <b>${gsgn(g.gain)} كغ</b> (${g.counted} من ${g.n} رأس إلهم وزنتين أو أكتر)</div>`:`<div class="meta">${t}: ${g.n} رأس، لسا ما في وزنتين لأي منهم لحساب الزيادة</div>`):'';
 const gainCard=FG.all.n?`<div class="note"><b>${ic('trend',16)} زيادة الوزن بالمزرعة (التسمين)</b>${gRow('عجول التسمين',FG.calves)}${gRow('بكيرات التسمين',FG.heifers)}${FG.grow||FG.cows?`<div class="meta">${FG.grow?'بكيرات تخشين وتلقيح: <b>'+FG.grow+'</b> رأس':''}${FG.grow&&FG.cows?' · ':''}${FG.cows?'أبقار حليب: <b>'+FG.cows+'</b> رأس':''} (ما بتدخل بحساب زيادة التسمين)</div>`:''}<div class="meta">إجمالي الأوزان الزايدة بالتسمين الآن: <b>${gsgn(FG.all.gain)} كغ</b>${FG.sold.counted?' · المباع سابقاً: <b>'+gsgn(FG.sold.gain)+' كغ</b> ('+FG.sold.counted+' رأس)':''}</div></div>`:'';
 const rpCard=rpInc.length?`<div class="note"><b>${ic('wheat',16)} زيادات العلف الأخيرة</b>${rpInc.join('')}</div>`:'';
 const issueCard=ITOT?`<button type="button" class="issuecard" data-go="issues">${ic('alert',24)}<span><b>${ITOT===1?'في خطأ ببيانات التطبيق':'في '+ITOT+' أخطاء ببيانات التطبيق'}</b><small>${ITOT===1?esc(ONE.t):'اضغط لعرض القائمة والذهاب لمكان كل خطأ'}</small></span></button>`:'';
 const RCV=receivables(),RDUE=RCV.filter(x=>x.late>=-7),recvCard=RDUE.length?`<button type="button" class="issuecard" data-go="${RDUE.every(x=>x.kind==='income')?'incomes':'sales'}">${ic('dollar',24)}<span><b>مبالغ مؤجلة: ${RDUE.filter(x=>x.late>=0).length?RDUE.filter(x=>x.late>=0).length+' مستحق الآن':RDUE.length+' قريباً'}</b><small>${RDUE.slice(0,3).map(x=>esc(x.s.buyer||'بدون اسم')+' — '+usd(x.usd)+(x.late>0?' (متأخر '+x.late+' يوم)':x.late===0?' (اليوم)':' (بعد '+(-x.late)+' يوم)')).join(' · ')}</small></span></button>`:'';
 const hero=`<section class="hero"><div class="hero-main"><div class="hero-num">${ltr(X.inF.length)}</div><div class="hero-lab">رأس في المزرعة<small>${X.sold.length?X.sold.length+' مباع':'ما في مبيعات بعد'}</small></div></div>
  <div class="hero-stats"><div><small>إجمالي المصاريف</small><b>${ltr(usd(X.total))}</b></div><div><small>الديون المستحقة</small><b>${ltr(usd(X.debts))}</b></div><div><small>المبالغ المدفوعة</small><b>${ltr(usd(X.paid))}</b></div></div></section>`;
 const legend=a=>'<div class="legend">'+a.map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')+'</div>';
 const CH=(t,sub,svg,lg)=>`<div class="chart"><h4>${t}</h4><div class="cs">${sub}</div>${svg}${lg||''}<div class="ctip" aria-live="polite"></div></div>`;
 const G='#1f5d3a',Y='#c9971c',N='#8d8a7d',L=X.months.map(monLbl),m2=v=>usd(v),hasM=X.months.length>0;
 let charts='';
 if(hasM){
  charts+=CH('تطور المصاريف','شهرياً بالدولار (شراء + علف + علاج)',barChart({title:'تطور المصاريف',labels:L,stack:true,fmt:m2,series:[{n:'شراء حيوانات',c:G,v:X.B},{n:'علف',c:Y,v:X.F},{n:'علاجات',c:N,v:X.T}]}),legend([[G,'شراء حيوانات'],[Y,'علف'],[N,'علاجات']])+(X.neg?'<div class="cs">ملاحظة: سجلات علاج سالبة تم تجاهلها بالرسم.</div>':''));
  if(X.F.some(v=>v>0))charts+=CH('مشتريات الأعلاف','شهرياً بالدولار',barChart({title:'مشتريات الأعلاف',labels:L,fmt:m2,series:[{n:'علف',c:Y,v:X.F}]}));
  if(X.cnt.some(v=>v>0))charts+=CH('تطور أعداد الحيوانات','عدد الرؤوس بنهاية كل شهر',lineChart({title:'أعداد الحيوانات',labels:L,values:X.cnt,unit:'رأس'}));
  if(X.S.some(v=>v>0))charts+=CH('المبيعات مقابل المشتريات','شهرياً بالدولار',barChart({title:'المبيعات مقابل المشتريات',labels:L,fmt:m2,series:[{n:'مشتريات',c:G,v:X.B},{n:'مبيعات',c:Y,v:X.S}]}),legend([[G,'مشتريات'],[Y,'مبيعات']]))}
 const scanBtn=`<button type="button" class="scanbar" data-go="scan">${ic('qr',22)}<span>مسح باركود حيوان</span><small>فتح الكاميرا</small></button>`;
 const P=profitReport(),pfv=(P.net<0?'−':'')+usd(Math.abs(P.net)),profitCard=`<button type="button" class="profitcard ${P.net<0?'neg':''}" data-go="profit"><span class="pi">${ic('wallet',26)}</span><span><small>صافي ربح المزرعة (بعد التكاليف والرواتب)</small><b>${ltr(pfv)}</b></span><em>التقرير المفصل ‹</em></button>`;
 const lateCard=ODL.length?`<div class="alert" data-go="alerts">${ic('alert',26)}<div><b>${ODL.length} جرعة / دواء متأخر عن موعده</b><small>التفاصيل</small></div></div>`:'';
 const fn=S.farmName||'',farmT=fn?(/^مزرعة/.test(fn)?fn:'مزرعة '+fn):'مزرعتي',
 sbar=`<section class="sbar"><div class="sb-t">${esc(farmT)}</div><div class="sb-box" role="search"><button type="button" class="sb-i" data-sb="plus" aria-label="إضافة سريعة">${ic('plus',22)}</button><button type="button" class="sb-ph" data-sb="open">اسأل هنا ما تريد عن مزرعتك…</button><button type="button" class="sb-i" data-sb="mic" aria-label="سؤال بالصوت">${ic('mic',22)}</button><button type="button" class="sb-i" data-sb="cam" aria-label="مسح باركود">${ic('camera',22)}</button></div></section>`;
 $('#view').innerHTML=`<h2>لوحة القيادة</h2>${sbar}${hero}<div class="toprow">${scanBtn}${rateCard}</div>${lateCard}${profitCard}${gainCard}${rpCard}${issueCard}${recvCard}${stockAlerts().length?`<div class="alert ${stockAlerts().some(s=>s.neg)?'bad':''}" data-go="stock">${ic('flask',26)}<div><b>${stockAlerts().length} تنبيه مخزون أدوية (نقص / انتهاء)${stockAlerts().some(s=>s.neg)?' — في دوا رصيده سالب، زوّد الصيدلية':''}</b><small>التفاصيل</small></div></div>`:''}${equipAlerts().length?`<div class="alert" data-go="equip">${ic('building',26)}<div><b>${equipAlerts().length} تنبيه معدات وآليات (عطل مفتوح / صيانة مستحقة)</b><small>التفاصيل</small></div></div>`:''}${BR.length?`<div class="alert" data-go="alerts">${ic('heart',26)}<div><b>${BR.length} تنبيه تكاثر (فحص حمل / ولادة)</b><small>التفاصيل</small></div></div>`:''}
 <div class="sec">الحيوانات</div><div class="kgrid">
 ${K('animals','cow',X.inF.length,'في المزرعة')}${K('animals','check',X.sold.length,'المباعة','gold')}
 ${K('weights','trend',X.avgAdg===null?'—':sgn(X.avgAdg)+' كغ','زيادة عجول التسمين اليومية')}${K('profit','wallet',pfv,'صافي ربح المزرعة','gold')}</div>
 <div class="sec">المصاريف</div><div class="kgrid">
 ${K('animals','wallet',usd(X.total),'إجمالي المصاريف (شراء + علف + علاج + تلقيح + عمال)','gold')}${K('animals','tag',usd(X.buy),'قيمة الشراء','gold')}
 ${K('feed','wheat',usd(X.feedT),'مشتريات العلف','gold')}${K('treatments','flask',usd(X.tr),'العلاجات (نقد + دين)','gold')}</div>
 <div class="sec">الديون والمدفوعات</div><div class="kgrid">
 ${K('feed','wallet',usd(X.debts),'إجمالي الديون','red')}${K('feed','wheat',usd(X.owed),'عليّ للموردين','red')}
 ${K('treatments','flask',usd(X.owedPh),'عليّ للصيدليات','red')}${X.owedDr>0.005?K('doctors','user',usd(X.owedDr),'عليّ للأطباء','red'):''}${K('feed','check',usd(X.paid),'المبالغ المدفوعة (نقد + دفعات)','grey')}</div>
 <div class="sec">التنبيهات</div><div class="kgrid">
 ${K('alerts','bell',X.dueSoon.filter(t=>t.late<=0&&t.late>=-14).length,'جرعات خلال 14 يوم','gold')}${K('alerts','alert',late,'جرعات متأخرة','red')}</div>
 ${charts?`<div class="sec">الرسوم البيانية</div><div class="charts">${charts}</div>`:''}
 <div class="helpcard" data-go="help">${ic('info',22)}<span>مساعدة وتواصل مع المطوّر</span></div>
 ${A.length?'':'<p class="empty">ابدأ بإضافة أول حيوان من تبويب «عجول وبقر»</p>'}`;
 $('#view').onclick=e=>{const tp=e.target.closest('[data-tip]');if(tp){const b=tp.closest('.chart');if(b)b.querySelector('.ctip').textContent=tp.dataset.tip;return}
  const sb=e.target.closest('[data-sb]');if(sb){const k=sb.dataset.sb;return k==='plus'?openQuickAdd():k==='mic'?openAssistant({voice:true}):k==='cam'?openScan():openAssistant()}
  const c=e.target.closest('[data-go]');if(!c)return;const g=c.dataset.go;if(g==='rates')return openRates();if(g==='fetch')return openFetchRate();if(g==='help')return openHelp();if(g==='alerts')return openAlerts();if(g==='profit')return openProfit();if(g==='issues')return ONE?goToIssue(ONE.k,ONE.id):openIssues();if(g==='scan')return openScan();nav(g)}
}
