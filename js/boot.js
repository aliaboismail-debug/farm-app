'use strict';
/* ===== تشغيل ===== */
(async function(){
 try{await openDB();await loadAll()}catch(e){document.body.insertAdjacentHTML('afterbegin','<p class="note">تعذّر فتح قاعدة البيانات. جرّب متصفح آخر.</p>')}
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 $('#btnSettings').onclick=()=>openSettings(false);$('#btnUndo').onclick=doUndo;$('#btnBack').onclick=goBack;
 dlg().addEventListener('close',()=>{dlg().dataset.first='';if(popClosing){popClosing=false;syncBack();return}skipPop++;history.back();syncBack()});
 window.addEventListener('popstate',()=>{if(skipPop){skipPop--;return}if(dlg().open){popClosing=true;dlg().close();return}if(stack.length){tab=stack.pop();query='';render()}syncBack()});
 render();fabInit();fabUpdate();
 setTimeout(()=>$('#splash').classList.add('hide'),1500);
 if(!S.farmName)setTimeout(()=>openSettings(true),1700);
 setTimeout(spAuto,2500);
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();

