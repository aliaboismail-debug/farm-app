/* مرفقات صور للسجلات (فواتير، لوحة الميزان) مع وقت التصوير الفعلي */
import {resizePhoto} from '../services/images.js';
import {ic} from './icons.js';
import {openImage} from './dialog.js';
import {$,toast} from './dom.js';
export const ATT={feed:'صور فاتورة العلف',weights:'صور العجل ولوحة الميزان',treatments:'صور فاتورة الدواء',stock:'صور المنتج (العلبة / الفاتورة)',equip:'صور المعدّة',eqlog:'صور العطل / الصيانة'};
const p2=n=>String(n).padStart(2,'0');
export const fmtStamp=iso=>{const d=new Date(iso);return isNaN(d)?'':p2(d.getDate())+'/'+p2(d.getMonth()+1)+'/'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes())};
export const attachHTML=title=>`<div class="att"><label class="lbl">${title} <small>(بتنحفظ مع تاريخ ووقت التصوير)</small></label><div class="attl" id="attl"></div><div class="phc"><label class="btn sm">${ic('camera',16)} تصوير<input type="file" accept="image/*" capture="environment" id="atc" hidden></label><label class="btn ghost sm">${ic('image',16)} من المعرض<input type="file" accept="image/*" id="atg" hidden></label></div></div>`;
/* list: مصفوفة الصور {d:dataURL,t:ISO,s:'cam'|'file'} بتتعدّل مباشرة */
export function wireAttach(form,list,title){const box=$('#attl',form);
 const paint=()=>{box.innerHTML=list.map((x,i)=>`<figure class="atf"><img src="${x.d}" data-i="${i}" alt=""><figcaption>${fmtStamp(x.t)}</figcaption><button type="button" class="atx" data-x="${i}" aria-label="حذف الصورة">${ic('x',14)}</button></figure>`).join('')||'<small class="mut">ما في صور</small>';
  box.querySelectorAll('img').forEach(im=>im.onclick=()=>{const x=list[+im.dataset.i];openImage(x.d,title,fmtStamp(x.t))});
  box.querySelectorAll('.atx').forEach(b=>b.onclick=()=>{list.splice(+b.dataset.x,1);paint()})};
 const add=async(f,cam)=>{if(!f)return;if(list.length>=6)return toast('الحد الأقصى 6 صور للسجل');
  try{const d=await resizePhoto(f,1280,0.8);const t=cam?new Date().toISOString():new Date(f.lastModified||Date.now()).toISOString();list.push({d,t,s:cam?'cam':'file'});paint()}catch(x){toast('ما قدرت أقرأ الصورة')}};
 $('#atc',form).onchange=e=>{add(e.target.files[0],true);e.target.value=''};$('#atg',form).onchange=e=>{add(e.target.files[0],false);e.target.value=''};paint()}
