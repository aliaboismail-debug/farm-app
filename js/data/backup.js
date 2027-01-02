/* النسخة الاحتياطية JSON: إنشاء، قراءة، استرجاع */
import {STORES,S} from '../state.js';
import {dbAll,dbReplaceAll,loadAll,UNDO} from './db.js';
/* ينشئ كائن النسخة الاحتياطية (بدون مفتاح SPToday والذاكرة المؤقتة) */
export async function makeBackup(){const st={...S};delete st.spKey;delete st.spCache;delete st.spTry;delete st.spAutoKey;delete st.spAutoDate;const out={app:'farm',v:1,settings:st};for(const s of STORES)out[s]=await dbAll(s);return out}
/* يقرأ نص JSON ويتأكد إنه نسخة من التطبيق، وإلا بيرمي خطأ */
export function parseBackup(text){const j=JSON.parse(text);if(j.app!=='farm')throw 0;for(const s of STORES)if(j[s]!==undefined&&(!Array.isArray(j[s])||j[s].some(r=>!r||typeof r!=='object')))throw 0;return j}
/* يستبدل كل البيانات بمحتوى النسخة */
export async function restoreBackup(j){await dbReplaceAll(j,j.settings);Object.assign(S,j.settings||{});UNDO.off=false;await loadAll()}
