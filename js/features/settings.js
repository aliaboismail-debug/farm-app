/* الإعدادات والمساعدة والنسخ الاحتياطي */
import {APPV} from '../config.js';
import {applyUpdate,cmpVer,latestVersion} from '../services/update.js';
import {disableNotify,enableNotify,notifyState,showNotify} from '../services/notify.js';
import {ic} from '../ui/icons.js';
import {makeBackup,parseBackup,restoreBackup} from '../data/backup.js';
import {resetNavOrder} from '../ui/more.js';
import {setSet} from '../data/db.js';
import {downloadBlob} from '../services/share.js';
import {openIntro} from './intro.js';
import {esc,num,stamp,today} from '../domain/format.js';
import {S} from '../state.js';
import {LATE_DEFAULT,lateTable} from '../domain/workers.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {render,renderHeader} from '../ui/shell.js';
import {exportXlsx} from './export.js';
import {openRates} from './rates.js';
export function openSettings(first){dlg().dataset.first=first?'1':'';
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${first?'أهلاً بك في إدارة مزرعة':''+ic('sliders',22)+' الإعدادات'}</h3>
 <div class="f"><label>اسم المزرعة</label><input name="farm" autocomplete="off" value="${esc(S.farmName)}" placeholder="مثلاً: مزرعة الشريدة" ${first?'required':''}></div>
 <div class="f"><label>اسم المالك</label><input name="owner" autocomplete="off" value="${esc(S.ownerName)}"></div>
 <div class="f"><label>رقم الهاتف</label><input name="phone" type="tel" inputmode="tel" autocomplete="off" value="${esc(S.ownerPhone||'')}" placeholder="بيظهر على كشف الجاروشة"></div>
 <div class="f"><label>سعر الصرف الافتراضي (ل.س مقابل 1$)</label><input name="rate" autocomplete="off" type="number" step="any" value="${esc(S.rate)}"></div>
 ${first?'':`<div class="f"><label>أجر يوم المرضي (% من أجر اليوم)</label><input name="wsick" type="number" min="0" max="100" step="any" inputmode="decimal" value="${esc(S.wSickPct||0)}"><small class="lh">0 = بدون أجر، 100 = أجر كامل</small></div><div class="f"><label>خصم التأخير (ساعات:نسبة%)</label><input name="wlate" value="${esc(S.wLate||LATE_DEFAULT)}"><small class="lh">مثال: 1:10, 2:20, 3:35, 4:50 — يعني ساعة تأخير = خصم 10% من أجر اليوم</small></div>`}
 ${first?'':`<label class="chk"><input type="checkbox" name="sa" ${S.spAuto===false?'':'checked'}> تحديث الدولار تلقائياً مرتين باليوم (بعد 6 ص و2 ظ)</label>`}
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} حفظ</button>${first?'':'<button class="btn ghost" value="cancel" formnovalidate>إلغاء</button>'}</div>
 ${first?'':`<hr><div class="acts"><button type="button" class="btn ghost" id="rt">${ic('dollar',18)} أسعار الصرف</button><button type="button" class="btn ghost" id="hp">ℹ️ مساعدة وتواصل</button><button type="button" class="btn ghost" id="ex">${ic('download',18)} نسخة احتياطية</button><button type="button" class="btn ghost" id="xl">${ic('table',18)} تصدير Excel</button><label class="btn ghost" style="margin:0">${ic('upload',18)} استرجاع<input type="file" id="im" accept=".json" hidden></label></div><small>البيانات محفوظة على هالجهاز. خد نسخة احتياطية دورياً.</small>`}
 ${first?'':`<button type="button" class="btn ghost" id="nvr" style="width:100%;margin-top:10px">${ic('refresh',18)} استعادة ترتيب الأقسام الافتراضي</button>`}

 ${first?'':`<button type="button" class="btn ghost" id="ipv" style="width:100%;margin-top:10px">${ic('info',18)} عرض شاشة الترحيب (معاينة بدون حفظ)</button>`}
 ${first?'':`<button type="button" class="btn ghost" id="ntf" style="width:100%;margin-top:10px">${ic('bell',18)} إشعارات الأخطاء على الجوال: ${({on:'مفعّلة (اضغط للإيقاف)',off:'مطفأة (اضغط للتفعيل)',denied:'ممنوعة من إعدادات المتصفح',unsupported:'غير مدعومة بهالجهاز'})[notifyState()]}</button>`}
 ${first?'':`<button type="button" class="btn gold" id="upd" style="width:100%;margin-top:10px">${ic('refresh',18)} تحديث التطبيق</button><small id="updm"></small>`}
 <small>الإصدار ${APPV} · تطوير: م. علي إسماعيل شريدة</small></form>`;
 const f=$('form',dlg());
 f.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;if(f.wlate&&f.wlate.value.trim()&&lateTable(f.wlate.value).length<2){e.preventDefault();return toast('جدول التأخير غير صالح: اكتبو هيك 1:10, 2:20')}await setSet('farmName',f.farm.value.trim());await setSet('ownerName',f.owner.value.trim());await setSet('ownerPhone',f.phone.value.trim());await setSet('rate',num(f.rate.value)||154.75);if(f.sa)await setSet('spAuto',f.sa.checked);if(f.wsick){const v=parseFloat(f.wsick.value);await setSet('wSickPct',v>=0&&v<=100?v:0);await setSet('wLate',f.wlate.value.trim()||LATE_DEFAULT)}renderHeader();toast('تم الحفظ');render()};
 if(!first){$('#ipv',dlg()).onclick=()=>{dlg().close();setTimeout(()=>openIntro(true),250)};$('#ntf',dlg()).onclick=async()=>{const st=notifyState();if(st==='on'){await disableNotify();toast('تم إيقاف الإشعارات');openSettings(false);return}if(st==='denied'||st==='unsupported')return toast(st==='denied'?'فعّلها من إعدادات الموقع بالمتصفح':'جهازك أو متصفحك ما بيدعمها');const r=await enableNotify();if(r==='on'){await showNotify('مزرعة شريدة','تم تفعيل الإشعارات: رح توصلك تنبيهات الأخطاء هون','farm-test');toast('تم التفعيل')}else toast('ما انعطى الإذن');openSettings(false)};$('#upd',dlg()).onclick=async()=>{const m=$('#updm',dlg());m.textContent='عم أفحص...';const v=await latestVersion();m.textContent=v==null?'ما قدرت أفحص (النت؟) وبحدّث الملفات...':cmpVer(v,APPV)>0?'في إصدار أحدث '+v+' عم أحمّلو...':'أنت على أحدث إصدار ('+APPV+')، عم أنعش الملفات...';setTimeout(applyUpdate,900)};$('#rt',dlg()).onclick=()=>openRates();$('#hp',dlg()).onclick=openHelp;$('#nvr',dlg()).onclick=()=>{resetNavOrder();toast('رجع ترتيب الأقسام الافتراضي')};$('#xl',dlg()).onclick=exportXlsx;
  $('#ex',dlg()).onclick=async e=>{const b=e.currentTarget;if(b.disabled)return;b.disabled=true;setTimeout(()=>{b.disabled=false},2500);const out=await makeBackup(),n='farm-backup-'+today()+'-'+stamp()+'.json';
   downloadBlob(new Blob([JSON.stringify(out)],{type:'application/json'}),n);toast('انحفظت النسخة الاحتياطية «'+n+'» بمجلد التنزيلات')};
  $('#im',dlg()).onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const j=parseBackup(await file.text());if(!confirm('استرجاع النسخة بيستبدل كل البيانات الحالية. متأكد؟'))return;
    await restoreBackup(j);dlg().close();toast('تم الاسترجاع');render()}catch(err){toast(err===0||err instanceof SyntaxError?'الملف غير صالح':'ما تم الاسترجاع، وبياناتك الحالية متل ما هي')}}}
 showDlg()}
export function openHelp(){
 dlg().innerHTML=`<div class="dl"><h3>${ic("info",22)} مساعدة وتواصل</h3>
 <div class="note"><b>إدارة مزرعة</b> — العجول والأبقار<br><small>الإصدار ${APPV} · تطوير: م. علي إسماعيل شريدة</small></div>
 <p>لأي استفسار أو مشكلة أو اقتراح، تواصل معي:</p>
 <div class="hl"><a class="btn" href="https://wa.me/963937095736" target="_blank" rel="noopener">${ic('chat',16)} واتساب: +963 937 095 736</a>
 <a class="btn ghost" href="mailto:sharedaa4@gmail.com">${ic('mail',16)} sharedaa4@gmail.com</a>
 <a class="btn ghost" href="https://www.facebook.com/share/1NFx4UyzeK/" target="_blank" rel="noopener">${ic('link',16)} صفحتي على فيسبوك</a></div>
 <h4>نصائح سريعة</h4><ul class="tips"><li>خذ <b>نسخة احتياطية</b> من الإعدادات بشكل دوري، وخزّنها خارج الجهاز.</li><li>بياناتك محفوظة على جهازك ويشتغل التطبيق <b>بدون إنترنت</b>.</li><li>لتثبيته: افتح الرابط بـ Chrome ثم ⋮ ← «تثبيت التطبيق».</li><li>الباركود: من صفحة «عجول وبقر» ← «QR».</li></ul>
 <div class="acts stk"><button class="btn ghost" id="hc">إغلاق</button></div></div>`;
 $('#hc',dlg()).onclick=()=>dlg().close();showDlg()}
