/* نقطة التشغيل */
import './ui/inputs.js';
import './features/photos.js';
import './ui/undo.js';
import {loadAll,openDB} from './data/db.js';
import {home} from './features/home.js';
import {listView} from './features/list.js';
import {spAuto} from './features/rates.js';
import {openSettings} from './features/settings.js';
import {S,V,stack} from './state.js';
import {goBack,lbInit,syncBack} from './ui/dialog.js';
import {$,dlg} from './ui/dom.js';
import {fabInit,fabUpdate} from './ui/fab.js';
import {reportsView} from './features/reports.js';
import {calcView} from './features/calc.js';
import {needsView} from './features/needs.js';
import {checkView} from './features/check.js';
import {fatView} from './features/fatten.js';
import {premixView} from './features/premix.js';
import {guideView} from './features/guide.js';
import {render,routes} from './ui/shell.js';
import {doUndo} from './ui/undo.js';
import {closeSheet,moreOpen} from './ui/more.js';
routes.home=home;routes.reports=reportsView;routes.calc=calcView;routes.needs=needsView;routes.check=checkView;routes.fat=fatView;routes.premix=premixView;routes.guide=guideView;routes.animals=routes.weights=routes.treatments=routes.feed=routes.inseminations=routes.calvings=routes.milk=routes.mixes=routes.rations=routes.workers=routes.wlog=routes.stock=listView;
(async function(){
 try{await openDB();await loadAll()}catch(e){document.body.insertAdjacentHTML('afterbegin','<p class="note">تعذّر فتح قاعدة البيانات. جرّب متصفح آخر.</p>')}
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 $('#btnSettings').onclick=()=>openSettings(false);$('#btnUndo').onclick=doUndo;$('#btnBack').onclick=goBack;
 dlg().addEventListener('close',()=>{dlg().dataset.first='';if(V.popClosing){V.popClosing=false;syncBack();return}V.skipPop++;history.back();syncBack()});
 lbInit();
 window.addEventListener('popstate',()=>{if(V.skipPop){V.skipPop--;return}if(moreOpen()){closeSheet(true);return}if($('#lb').open){V.lbPop=true;$('#lb').close();return}if(dlg().open){V.popClosing=true;dlg().close();return}if(stack.length){V.tab=stack.pop();V.query='';render()}syncBack()});
 render();fabInit();fabUpdate();
 requestAnimationFrame(()=>$('#splash').classList.add('hide'));
 if(!S.farmName)setTimeout(()=>openSettings(true),500);
 setTimeout(spAuto,2500);
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
