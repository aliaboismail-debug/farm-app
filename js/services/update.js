/* تحديث التطبيق: بيفحص الإصدار المنشور وبيمسح كاش الملفات (بدون ما يلمس بياناتك) وبيعيد التحميل */
import {APPV} from '../config.js';
export async function latestVersion(){try{const r=await fetch('js/config.js?'+Date.now(),{cache:'no-store'});const m=/APPV\s*=\s*['"]([\d.]+)['"]/.exec(await r.text());return m?m[1]:null}catch{return null}}
export async function applyUpdate(){try{if('serviceWorker' in navigator){const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}if(window.caches){const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}}catch{/* حتى لو فشل، أعد التحميل */}
 location.reload()}
export const cmpVer=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0};
export const currentVersion=APPV;
