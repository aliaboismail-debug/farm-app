/* تقرير صافي الربح المفصل: لكل قسم ولكل المزرعة، مع الربح الحالي (لو بيعت اليوم)، ومشاركة نصية وطباعة */
import {allocAll} from '../domain/alloc.js';
import {sectionCurrent} from '../domain/market.js';
import {profitReport} from '../domain/profit.js';
import {esc,today,fmtD,usd} from '../domain/format.js';
import {printDlg} from '../services/share.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {openMarket} from './market.js';
const sg=v=>(v<0?'−':'')+usd(Math.abs(v));
const cur=(R,A)=>R.sections.map(s=>({s,c:sectionCurrent(s.key,A)}));
function txt(R,C){
 const L=['*تقرير صافي الربح — '+fmtD(today())+'*',''];
 [...R.sections,...(R.hasOther?[R.other]:[])].forEach(s=>{L.push('▪ '+s.label+': صافي '+sg(s.net));
  L.push('   إيراد '+usd(s.income)+' · تكلفة '+usd(s.cost)+' · مباع '+s.soldN+(s.deadN?' · نافق '+s.deadN:'')+' · موجود '+s.liveN);
  const c=C.find(x=>x.s===s);if(c&&c.c.n)L.push('   الربح الحالي للموجود (لو انباع اليوم): '+(c.c.priced?sg(c.c.profit):'بدون سعر سوق')+(c.c.missing&&c.c.priced?' ('+c.c.missing+' بدون سعر/وزن)':''))});
 L.push('');L.push('مجموع الأقسام: '+sg(R.secNet));if(Math.abs(R.poolNet)>0.005)L.push('غير موزّع على أقسام: '+sg(R.poolNet));
 L.push('(إجمالي رواتب العمال '+usd(R.labor)+' · مصاريف عامة '+usd(R.exp)+(R.otherInc?' · إيرادات أخرى '+usd(R.otherInc):'')+' — موزّعة على الأقسام)');
 L.push('*صافي ربح المزرعة: '+sg(R.net)+'*');return L.join('\n')}
export function openProfit(){
 const A=allocAll(),R=profitReport(),C=cur(R,A),secs=[...R.sections,...(R.hasOther?[R.other]:[])];
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>${ic('wallet',22)} صافي ربح المزرعة</h3>
 <div class="profitbig ${R.net<0?'neg':''}"><small>الصافي بعد كل التكاليف والرواتب والمصاريف العامة · ${fmtD(today())}</small><b>${sg(R.net)}</b></div>
 ${secs.map(s=>{const c=C.find(x=>x.s===s),cc=c&&c.c;return `<div class="card" style="margin:8px 0;padding:10px"><b>${esc(s.label)}</b> <span class="pill ${s.soldN+s.deadN?(s.net<0?'soon':'cash'):'sold'}">${s.soldN+s.deadN?'صافي محقق':'محقق (ما انباع شي)'} ${sg(s.net)}</span>
  <div class="meta">الحيوانات: مباع <b>${s.soldN}</b>${s.deadN?' · نافق <b>'+s.deadN+'</b>':''} · موجود <b>${s.liveN}</b></div>
  <div class="meta">الإيراد: <b>${usd(s.income)}</b> <small>(${s.milk?'حليب '+usd(s.milk)+' + ':''}بيع ${usd(s.rev)}${s.inc?' + إيرادات أخرى '+usd(s.inc):''})</small></div>
  <div class="meta">التكلفة: <b>${usd(s.cost)}</b> <small>(مباع/نافق ${usd(s.costSold)} + تشغيل الموجود ${usd(s.liveOp)}${s.labor?' + رواتب '+usd(s.labor):''}${s.exp?' + مصاريف عامة '+usd(s.exp):''})</small></div>
  ${s.liveN?`<div class="meta"><small>سعر شراء الموجود (لسا ما تحقق): ${usd(s.liveBuy)}</small></div>`:''}
  ${cc&&cc.n?`<div class="note ${cc.priced&&cc.profit<0?'red':''}"><b>الربح الحالي للموجود (لو انباع اليوم):</b> ${cc.priced?'<b>'+sg(cc.profit)+'</b> <small>(قيمة '+usd(cc.value)+' − تكلفة كاملة '+usd(cc.cost)+(cc.income?' + إيراد '+usd(cc.income):'')+')</small>':'<small>حدد سعر السوق ليتحسب</small>'}${cc.missing&&cc.priced?'<br><small>'+cc.missing+' حيوان بدون سعر أو وزن (مو محسوبين)</small>':''}${cc.noFeed?'<br><small>'+cc.noFeed+' حيوان بدون علف موزّع مسجّل (الربح ممكن يطلع أعلى من الحقيقي)</small>':''}</div>`:''}</div>`}).join('')}
 <div class="card" style="margin:8px 0;padding:10px"><b>على مستوى المزرعة</b>
  <div class="meta">مجموع الأقسام: <b>${sg(R.secNet)}</b></div>${Math.abs(R.poolNet)>0.005?`<div class="meta">غير موزّع (ما كان في رؤوس بالفترة): <b>${sg(R.poolNet)}</b></div>`:''}
  <div class="meta"><small>إجمالي رواتب العمال ${usd(R.labor)} · مصاريف عامة ${usd(R.exp)}${R.otherInc?' · إيرادات أخرى '+usd(R.otherInc):''} (موزّعة على الأقسام أعلاه حسب الاختصاص والاختيار)</small></div>
  <div class="meta">الصافي: <b>${sg(R.net)}</b></div></div>
 <div class="note">الصافي هنا هو المحقق من المبيعات: الحيوانات الموجودة بتظهر تكلفتها بدون إيراد لحد ما تنباع، فالرقم السالب لقسم ما انباع منو شي مو خسارة فعلية. المقياس الصحيح للموجود هو «الربح الحالي لو انباع اليوم».</div>
 <div class="note">التكلفة للمباع والنافق = شراء + علاجات وأجرة دكتور وتلقيح + علف موزّع. وللموجود حالياً بنحسب العلاجات والعلف بس لأنو الشراء ما اتحقق ${R.feedStock>0.5?'(علف مشترى وما انوزّع لسا: '+usd(R.feedStock)+' — مخزون، مو محسوب). ':'. '}«الربح الحالي» بيحسب التكلفة الكاملة بما فيها الشراء مقابل قيمة اليوم. الدقة بتعتمد على تسجيل توزيع العلف والأوزان.</div>
 <div class="acts"><button type="button" class="btn" id="pfs">${ic('share',18)} مشاركة</button><button type="button" class="btn ghost" id="pfp">${ic('print',18)} طباعة / PDF</button><button type="button" class="btn gold" id="pfm">${ic('dollar',18)} أسعار السوق</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 $('#pfp',dlg()).onclick=printDlg;$('#pfm',dlg()).onclick=()=>openMarket(()=>openProfit());
 $('#pfs',dlg()).onclick=async()=>{const t=txt(R,C);try{if(navigator.share){await navigator.share({title:'تقرير صافي الربح',text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
  const w=window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');if(!w){try{await navigator.clipboard.writeText(t);toast('اننسخ التقرير، الصقو بأي تطبيق')}catch(e){toast('ما قدرت أشارك')}}};
 showDlg()}
