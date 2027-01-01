/* هيكل الواجهة: التنقل والرأس والتبويبات (الصفحات بتسجّل نفسها بـ routes) */
import {S,V,sel,stack} from '../state.js';
import {syncBack} from './dialog.js';
import {$} from './dom.js';
import {ic} from './icons.js';
import {barHTML,closeThen,initMore,initNavDrag,moreOpen,toggleMore} from './more.js';
export const clearSel=()=>{V.selMode=false;V.selTab='';V.negOnly=false;sel.clear()};
export function nav(t){if(t===V.tab)return;clearSel();stack.push(V.tab);history.pushState({n:1},'');V.tab=t;V.query='';render()}
function renderTabs(){$('#tabs').innerHTML=barHTML();
 $('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s==='more')return toggleMore();const t=b.dataset.t;if(moreOpen())closeThen(()=>nav(t));else nav(t)}}
initMore({go:nav,refresh:renderTabs});initNavDrag();
export function renderHeader(){$('#btnBack').innerHTML=ic('arrow',22);$('#btnUndo').innerHTML=ic('undo',20)+'<span>تراجع</span>';$('#btnAsk').innerHTML=ic('chat',22);$('#btnSettings').innerHTML=ic('sliders',22);$('#farmTitle').textContent=S.farmName||'إدارة مزرعة';$('#ownerTitle').textContent=S.ownerName?('المالك: '+S.ownerName):'العجول والأبقار'}
/* معالجات اللمس على #view بتضل من الصفحة السابقة (مثلاً الكبسة الطويلة بقائمة العمال)، فمنمسحها قبل كل رسم */
const clearView=()=>{const v=$('#view');for(const h of ['click','pointerdown','pointermove','pointerup','pointercancel','contextmenu','input','change'])v['on'+h]=null;V.longTap=0};
export function render(){clearView();renderTabs();renderHeader();routes[V.tab](V.tab);scrollTo(0,0);syncBack()}
export const routes={};
