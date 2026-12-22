/* تقرير صافي الربح المفصل: لكل قسم ولكل المزرعة، مع مشاركة نصية وطباعة */
import {profitReport} from '../domain/profit.js';
import {esc,today,fmtD,usd} from '../domain/format.js';
import {printDlg} from '../services/share.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const sg=v=>(v<0?'−':'')+usd(Math.abs(v));
function txt(R){
 const L=['*تقرير صافي الربح — '+fmtD(today())+'*',''];
 [...R.sections,...(R.hasOther?[R.other]:[])].forEach(s=>{L.push('▪ '+s.label+': صافي '+sg(s.net));
  L.push('   إيراد '+usd(s.income)+' · تكلفة '+usd(s.cost)+' · مباع '+s.soldN+(s.deadN?' · نافق '+s.deadN:'')+' · موجود '+s.liveN)});
 L.push('');L.push('مجموع الأقسام: '+sg(R.secNet));if(R.otherInc)L.push('إيرادات أخرى (روث…): +'+usd(R.otherInc));L.push('رواتب العمال: −'+usd(R.labor));
 L.push('*صافي ربح المزرعة: '+sg(R.net)+'*');return L.join('\n')}
export function openProfit(){
 const R=profitReport(),secs=[...R.sections,...(R.hasOther?[R.other]:[])];
 dlg().innerHTML=`<form class="dl" method="dialog"><h3>${ic('wallet',22)} صافي ربح المزرعة</h3>
 <div class="profitbig ${R.net<0?'neg':''}"><small>الصافي بعد كل التكاليف ورواتب العمال · ${fmtD(today())}</small><b>${sg(R.net)}</b></div>
 ${secs.map(s=>`<div class="card" style="margin:8px 0;padding:10px"><b>${esc(s.label)}</b> <span class="pill ${s.net<0?'soon':'cash'}">صافي ${sg(s.net)}</span>
  <div class="meta">الحيوانات: مباع <b>${s.soldN}</b>${s.deadN?' · نافق <b>'+s.deadN+'</b>':''} · موجود <b>${s.liveN}</b></div>
  <div class="meta">الإيراد: <b>${usd(s.income)}</b>${s.milk?' (حليب '+usd(s.milk)+' + بيع '+usd(s.rev)+')':''}</div>
  <div class="meta">التكلفة: <b>${usd(s.cost)}</b> <small>(مباع/نافق ${usd(s.costSold)} + تشغيل الموجود ${usd(s.liveOp)})</small></div>
  ${s.liveN?`<div class="meta"><small>سعر شراء الموجود (لسا ما تحقق): ${usd(s.liveBuy)}</small></div>`:''}</div>`).join('')}
 <div class="card" style="margin:8px 0;padding:10px"><b>على مستوى المزرعة</b>
  <div class="meta">مجموع الأقسام: <b>${sg(R.secNet)}</b></div>${R.otherInc?`<div class="meta">إيرادات أخرى (روث…): <b>+${usd(R.otherInc)}</b></div>`:''}
  <div class="meta">رواتب العمال: <b>−${usd(R.labor)}</b></div><div class="meta">الصافي: <b>${sg(R.net)}</b></div></div>
 <div class="note">التكلفة للمباع والنافق = شراء + علاجات وأجرة دكتور وتلقيح + علف موزّع. وللموجود حالياً بنحسب العلاجات والعلف بس لأنو الشراء ما اتحقق. ${R.feedStock>0.5?'علف مشترى وما انوزّع لسا: '+usd(R.feedStock)+' (مخزون، مو محسوب). ':''}الربح بيكون أدق لما يكون توزيع العلف مسجّل لكل الحيوانات. ما في «مصاريف عامة» بالتطبيق بعد، فما انطرحت.</div>
 <div class="acts"><button type="button" class="btn" id="pfs">${ic('share',18)} مشاركة</button><button type="button" class="btn ghost" id="pfp">${ic('print',18)} طباعة / PDF</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 $('#pfp',dlg()).onclick=printDlg;
 $('#pfs',dlg()).onclick=async()=>{const t=txt(R);try{if(navigator.share){await navigator.share({title:'تقرير صافي الربح',text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
  const w=window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');if(!w){try{await navigator.clipboard.writeText(t);toast('اننسخ التقرير، الصقو بأي تطبيق')}catch(e){toast('ما قدرت أشارك')}}};
 showDlg()}
