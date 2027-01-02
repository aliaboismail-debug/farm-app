/* نقطة التشغيل */
import './ui/inputs.js';
import './features/photos.js';
import './ui/undo.js';
import {loadAll,openDB} from './data/db.js';
import {fixStillborn} from './domain/birth.js';
import {home} from './features/home.js';
import {listView} from './features/list.js';
import {spAuto} from './features/rates.js';
import {syncAll} from './services/rplansync.js';
import {checkAndNotify,checkSalesDue,watchErrors} from './services/notify.js';
import {openSettings} from './features/settings.js';
import {openAssistant} from './features/assistant.js';
import {openIntro} from './features/intro.js';
import {S,V,stack} from './state.js';
import {goBack,lbInit,syncBack} from './ui/dialog.js';
import {$,dlg,toast} from './ui/dom.js';
import {fabInit,fabUpdate} from './ui/fab.js';
import {reportsView} from './features/reports.js';
import {calcView} from './features/calc.js';
import {needsView} from './features/needs.js';
import {checkView} from './features/check.js';
import {fatView} from './features/fatten.js';
import {premixView} from './features/premix.js';
import {mealsView} from './features/meals.js';
import {guideView} from './features/guide.js';
import {salesView} from './features/sales.js';
import {incomesView} from './features/incomes.js';
import {pensView} from './features/pens.js';
import {deadView,scrapView} from './features/lifecycle.js';
import {clearSel,render,routes} from './ui/shell.js';
import {doUndo} from './ui/undo.js';
import {doctorsView} from './features/doctors.js';
import {closeSheet,moreOpen} from './ui/more.js';
routes.home=home;routes.reports=reportsView;routes.calc=calcView;routes.needs=needsView;routes.check=checkView;routes.fat=fatView;routes.premix=premixView;routes.meals=mealsView;routes.guide=guideView;routes.sales=salesView;routes.incomes=incomesView;routes.pens=pensView;routes.dead=deadView;routes.scrap=scrapView;routes.doctors=doctorsView;routes.animals=routes.weights=routes.treatments=routes.feed=routes.inseminations=routes.calvings=routes.milk=routes.mixes=routes.rations=routes.expenses=routes.workers=routes.wlog=routes.stock=routes.equip=routes.eqlog=listView;
(async function(){
 try{await openDB();await loadAll();await fixStillborn()}catch(e){document.body.insertAdjacentHTML('afterbegin','<p class="note">تعذّر فتح قاعدة البيانات. جرّب متصفح آخر.</p>')}
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 $('#btnSettings').onclick=()=>openSettings(false);$('#btnAsk').onclick=openAssistant;$('#btnUndo').onclick=doUndo;$('#btnBack').onclick=goBack;
 dlg().addEventListener('close',()=>{dlg().dataset.first='';if(V.popClosing){V.popClosing=false;syncBack();return}V.skipPop++;history.back();syncBack()});
 lbInit();
 window.addEventListener('popstate',()=>{if(V.skipPop){V.skipPop--;return}if(moreOpen()){closeSheet(true);return}if($('#lb').open){V.lbPop=true;$('#lb').close();return}if(dlg().open){V.popClosing=true;dlg().close();return}if(stack.length){clearSel();V.tab=stack.pop();V.query='';render()}syncBack()});
 render();fabInit();fabUpdate();
 requestAnimationFrame(()=>$('#splash').classList.add('hide'));
 if(!S.farmName)setTimeout(openIntro,300);
 setTimeout(spAuto,2500);
 const rps=async()=>{try{const w=await syncAll();if(w.length){toast('زيادة علف تلقائية: '+[...new Set(w.map(x=>x.tag))].join('، '));if(V.tab==='home')render()}}catch{/* تجاهل */}};
 setTimeout(rps,3500);setInterval(rps,30*60e3);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(rps,1200)});
 watchErrors();setTimeout(checkSalesDue,6000);setInterval(checkSalesDue,15*60e3);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(checkSalesDue,1800)});setTimeout(checkAndNotify,5000);setInterval(checkAndNotify,15*60e3);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(checkAndNotify,1500)});
 /* التطبيق ممكن يبقى مفتوح بالخلفية: جرّب كل 10 دقايق وكل ما رجع للواجهة */
 setInterval(spAuto,10*60e3);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(spAuto,800)});
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').then(reg=>{const had=!!navigator.serviceWorker.controller;const chk=()=>reg.update().catch(()=>{});setInterval(chk,30*60e3);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chk()});
  /* إصدار جديد فعّل نفسه: أعد التحميل لحالو إذا ما في نافذة مفتوحة أو كتابة، وإلا نبّه */
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||V.reloading)return;const busy=dlg().open||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');if(!busy){V.reloading=1;location.reload()}else toast('نزل إصدار جديد: سكّر النافذة وافتح التطبيق من جديد')})}).catch(()=>{});
})();
