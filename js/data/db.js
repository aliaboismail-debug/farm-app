/* طبقة قاعدة البيانات: IndexedDB + سجل التراجع. الوحيدة اللي بتلمس التخزين. */
import {parseNo} from '../domain/animals.js';
import {num} from '../domain/format.js';
import {D,S,STORES} from '../state.js';
let db;
export function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open('farm-db',12);
 r.onupgradeneeded=()=>{const d=r.result;STORES.forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id',autoIncrement:true})});if(!d.objectStoreNames.contains('settings'))d.createObjectStore('settings',{keyPath:'key'})};
 r.onblocked=()=>{const s=document.getElementById('splash');if(s&&!s.querySelector('.blk'))s.insertAdjacentHTML('beforeend','<p class="blk" style="margin:14px 0 0;padding:0 24px;text-align:center;font-weight:700">في نافذة تانية من التطبيق مفتوحة. سكّرها (أو سكّر التطبيق المثبّت) وهاد رح يكمل لحاله.</p>')};
 r.onsuccess=()=>{db=r.result;db.onversionchange=()=>{db.close();location.reload()};res()};r.onerror=()=>rej(r.error)})}
export const tx=(s,m='readonly')=>db.transaction(s,m).objectStore(s);
export const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
export const dbAll=s=>req(tx(s).getAll());
export const UNDO=[];
let UG=null,UT=null;
const SN={animals:'حيوان',weights:'وزنة',treatments:'علاج/دفعة',rates:'سعر صرف',feed:'حركة علف',inseminations:'تلقيح',calvings:'ولادة',milk:'حليب',mixes:'خلطة',rations:'توزيع علف',workers:'عامل',wlog:'سجل عامل',stock:'حركة مخزون',sales:'بيع',incomes:'إيراد',expenses:'مصروف عام',pens:'حضيرة',doctors:'طبيب'};
function uRec(e){if(UNDO.busy||UNDO.off)return;if(!UG)UG={ops:[]};UG.ops.push(e);clearTimeout(UT);UT=setTimeout(()=>{if(UG&&UG.ops.length){const g=UG,o=g.ops,ad=o.filter(x=>x.op==='add').length,dl=o.filter(x=>x.op==='del').length,ed=o.length-ad-dl,st=[...new Set(o.map(x=>SN[x.s]))].join('/');
  g.label=(dl?'حذف '+dl:ad&&!ed?'إضافة '+ad:'تعديل '+(ed||o.length))+' '+st;UNDO.push(g);if(UNDO.length>15)UNDO.shift();hooks.undoChanged(true)}UG=null},700)}
export const dbPut=async(s,o)=>{const tr=STORES.includes(s)&&!UNDO.busy&&!UNDO.off;let prev=null;if(tr&&o&&o.id!==undefined)prev=await req(tx(s).get(o.id));const r=await req(tx(s,'readwrite').put(o));if(tr)uRec(prev?{s,op:'put',prev}:{s,op:'add',id:r});return r};
export const dbDel=async(s,id)=>{const tr=STORES.includes(s)&&!UNDO.busy&&!UNDO.off;const prev=tr?await req(tx(s).get(id)):null;const r=await req(tx(s,'readwrite').delete(id));if(tr&&prev)uRec({s,op:'del',prev});return r};
/* استبدال كل البيانات بمعاملة وحدة: يا بتنكتب كلها يا بيضل القديم متل ما هو */
export function dbReplaceAll(data,settings){return new Promise((res,rej)=>{UNDO.length=0;
 const t=db.transaction([...STORES,'settings'],'readwrite');t.oncomplete=()=>res();t.onabort=t.onerror=()=>rej(t.error||new Error('abort'));
 try{for(const s of STORES){const o=t.objectStore(s);o.clear();for(const r of(data[s]||[]))o.put(r)}
  const st=t.objectStore('settings');for(const k in(settings||{}))st.put({key:k,value:settings[k]})}
 catch(e){try{t.abort()}catch{/* */}rej(e)}})}
export async function undoLast(){const g=UNDO.pop();if(!g)return null;UNDO.busy=true;
 try{for(const e of g.ops.slice().reverse()){if(e.op==='add')await req(tx(e.s,'readwrite').delete(e.id));else await req(tx(e.s,'readwrite').put(e.prev))}}finally{UNDO.busy=false}
 for(const s of STORES)D[s]=await dbAll(s);return g}
export async function loadAll(){for(const s of STORES)D[s]=await dbAll(s);const st=await dbAll('settings');st.forEach(x=>S[x.key]=x.value);if(num(S.rate)>5000){S.rate=154.75;await dbPut('settings',{key:'rate',value:154.75})}for(const a of D.animals){if(a.no===undefined||a.no===''||a.no===null){const n=parseNo(a.tag);if(n!==null){a.no=n;await dbPut('animals',a)}}}}
export const setSet=(k,v)=>{S[k]=v;return dbPut('settings',{key:k,value:v})};
/* خطّاف: الواجهة بتسجّل نفسها هون ليتحدّث زر التراجع بدون ما طبقة البيانات تعرف شي عن الواجهة */
export const hooks={undoChanged(){}};
