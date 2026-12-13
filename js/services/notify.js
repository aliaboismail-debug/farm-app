/* إشعارات الجوال المحلية (بدون سيرفر): بتظهر لما التطبيق يشتغل أو يكون حي بالخلفية. للإشعار وهو مسكّر كلياً لازم Push من سيرفر (مرحلة Firebase). */
import {S} from '../state.js';
import {setSet} from '../data/db.js';
import {integrityChecks} from '../domain/integrity.js';
import {receivables} from '../domain/sales.js';
export const notifySupported=()=>'Notification' in window&&'serviceWorker' in navigator;
export const notifyState=()=>!notifySupported()?'unsupported':window.Notification.permission==='denied'?'denied':(S.notifyOn&&window.Notification.permission==='granted')?'on':'off';
async function reg(){try{return await navigator.serviceWorker.ready}catch{return null}}
async function muted(){try{const c=await caches.open('farm-flags'),r=await c.match('mute');if(!r)return false;return Date.now()<Number(await r.text())}catch{return false}}
export async function enableNotify(){if(!notifySupported())return 'unsupported';let p=window.Notification.permission;if(p==='default')p=await window.Notification.requestPermission();if(p!=='granted')return p;await setSet('notifyOn',true);return 'on'}
export async function disableNotify(){await setSet('notifyOn',false);await clearNotify()}
export async function clearNotify(){const r=await reg();if(!r)return;(await r.getNotifications({tag:'farm-issues'})).forEach(n=>n.close())}
export async function showNotify(title,body,tag='farm-issues'){const r=await reg();if(!r)return;try{await r.showNotification(title,{body,tag,renotify:false,requireInteraction:true,lang:'ar',dir:'rtl',icon:'icons/icon-192.png',badge:'icons/icon-192.png',data:{url:'./'},actions:[{action:'open',title:'فتح'},{action:'mute',title:'كتم 24 ساعة'}]})}catch{/* بدون إذن: تجاهل */}}
/* فحص سلامة البيانات وإشعار إذا في أخطاء (وإزالة الإشعار إذا تصلّحت) */
export async function checkAndNotify(){try{if(notifyState()!=='on')return;const C=integrityChecks().filter(c=>c.n),tot=C.reduce((n,c)=>n+c.n,0);
 if(!tot){await clearNotify();return}
 if(await muted())return;
 await showNotify('مزرعة شريدة: '+(tot===1?'في خطأ ببيانات التطبيق':'في '+tot+' أخطاء ببيانات التطبيق'),C.slice(0,3).map(c=>c.name+' ('+c.n+')').join('، ')+'\nافتح التطبيق وصحّحها.')}catch{/* بدون إشعار */}}
/* أي خطأ برمجي بالتطبيق: إشعار واحد بالساعة على الأكتر */
export function watchErrors(){let last=0;const f=m=>{try{if(notifyState()!=='on'||Date.now()-last<3600e3)return;last=Date.now();showNotify('مزرعة شريدة: صار خطأ بالتطبيق',String(m||'خطأ غير معروف').slice(0,120),'farm-error')}catch{/* تجاهل */}};
 window.addEventListener('error',e=>f(e.message+(e.filename?' @'+String(e.filename).split('/').slice(-2).join('/')+':'+e.lineno:'')));window.addEventListener('unhandledrejection',e=>f(e.reason&&e.reason.message||e.reason))}

/* مبالغ البيع المؤجل اللي حان موعد استلامها (اليوم أو متأخرة): إشعار واحد، وبيختفي لما تنسجّل «تم الاستلام» */
export async function checkSalesDue(){try{if(notifyState()!=='on')return;const r=await reg();if(!r)return;const due=receivables().filter(x=>x.late>=0);
 if(!due.length){(await r.getNotifications({tag:'farm-recv'})).forEach(n=>n.close());return}
 if(await muted())return;
 const tot=due.reduce((m,x)=>m+x.usd,0);
 await showNotify('مزرعة شريدة: مبالغ بيع مؤجلة مستحقة ('+due.length+')',due.slice(0,3).map(x=>(x.s.buyer||'بدون اسم')+' — $'+Math.round(x.usd).toLocaleString('en-US')).join('، ')+(due.length>3?'…':'')+'\nالمجموع ≈ $'+Math.round(tot).toLocaleString('en-US'),'farm-recv')}catch{/* بدون إشعار */}}
