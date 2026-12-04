/* فتح النوافذ وزر الرجوع */
import {esc} from '../domain/format.js';
import {ic} from './icons.js';
import {V,stack} from '../state.js';
import {$,dlg} from './dom.js';
export function showDlg(){if(!dlg().open){dlg()['showModal']();history.pushState({d:1},'')}decorate();syncBack()}
function decorate(){const d=dlg(),h=$('.dl h3',d);if(h&&!$('.x',h)&&!d.dataset.first){h.insertAdjacentHTML('beforeend','<button type="button" class="x" aria-label="إغلاق">'+ic('x',18)+'</button>');$('.x',h).onclick=()=>d.close()}
 const a=$('.dl .acts',d);if(a)a.classList.add('stk')}
export function syncBack(){$('#btnBack').hidden=!(stack.length||dlg().open)}
export function goBack(){if(dlg().open||stack.length)history.back()}
/* عرض صورة كبيرة فوق النافذة الحالية بدون ما تسكّرها: الإغلاق بيرجّع للي قبلها */
export function openImage(src,title,cap){const lb=$('#lb');
 lb.innerHTML=`<div class="dl"><h3>${esc(title)}<button type="button" class="x" aria-label="إغلاق">${ic('x',18)}</button></h3><img class="bigph" src="${src}" alt="">${cap?`<small class="cap">${esc(cap)}</small>`:''}<div class="acts stk"><button class="btn ghost" type="button" id="lbc">إغلاق</button></div></div>`;
 $('.x',lb).onclick=$('#lbc',lb).onclick=()=>lb.close();
 if(!lb.open){lb.showModal();history.pushState({lb:1},'')}}
export function lbInit(){const lb=$('#lb');lb.addEventListener('close',()=>{lb.innerHTML='';if(V.lbPop){V.lbPop=false;return}V.skipPop++;history.back()})}
