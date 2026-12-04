/* بطاقات الباركود للحيوانات: توليد، اسم ملف، ZIP */
import {noOf} from '../domain/animals.js';
import {farmName} from '../domain/format.js';
import {PIMG} from './images.js';
import {qrCanvas} from './qr-render.js';
import {cvBlob} from './share.js';
import {XLSX} from './xlsx.js';
const kindOf=a=>/بقر|بكير/.test(a.type||'')?'cow':'calf';
const qrText=a=>'FARM:'+a.tag;
export function qrFor(a,px){const n=noOf(a);return qrCanvas(qrText(a),{px:px||720,kind:kindOf(a),label:n!==null?n:a.tag,img:a.photo?PIMG.get(a.photo):null,caption:[farmName(),(n!==null?'#'+n+' · ':'')+a.tag+(a.type?' · '+a.type:'')]})}
export const qrName=a=>'QR-'+(noOf(a)!==null?noOf(a)+'-':'')+String(a.tag).replace(/[^A-Za-z0-9؀-ۿ_-]/g,'_')+'.png';
const qrBlobs=new Map();
export const qrBlob=a=>{const key=a.tag+'|'+(a.photo?a.photo.length:0)+'|'+noOf(a)+'|'+(a.type||'')+'|'+farmName();let p=qrBlobs.get(key);if(!p){p=cvBlob(qrFor(a,720));qrBlobs.set(key,p)}return p};
export async function zipQR(list){const files=[];for(const a of list){const b=await qrBlob(a);files.push({name:qrName(a),data:new Uint8Array(await b.arrayBuffer())})}return XLSX.zip(files,'application/zip')}
