/* هيكل الواجهة: التنقل والرأس والتبويبات (الصفحات بتسجّل نفسها بـ routes) */
import {S,V,stack} from '../state.js';
import {syncBack} from './dialog.js';
import {$} from './dom.js';
import {ic} from './icons.js';
const TABS=[['home','home','الرئيسية'],['animals','cow','عجول وبقر'],['weights','scale','الأوزان'],['treatments','flask','العلاجات'],['inseminations','heart','الإنتاج'],['feed','wheat','العلف']];
export function nav(t){if(t===V.tab)return;stack.push(V.tab);history.pushState({n:1},'');V.tab=t;V.query='';render()}
function renderTabs(){$('#tabs').innerHTML=TABS.map(([k,i,l])=>`<button data-t="${k}" class="${(k===V.tab||(k==='feed'&&(V.tab==='mixes'||V.tab==='rations'))||(k==='inseminations'&&(V.tab==='calvings'||V.tab==='milk')))?'on':''}"><span class="pill">${ic(i,24)}</span>${l}</button>`).join('');
 $('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){nav(b.dataset.t)}}}
export function renderHeader(){$('#btnBack').innerHTML=ic('arrow',22);$('#btnUndo').innerHTML=ic('undo',20)+'<span>تراجع</span>';$('#btnSettings').innerHTML=ic('sliders',22);$('#farmTitle').textContent=S.farmName||'إدارة مزرعة';$('#ownerTitle').textContent=S.ownerName?('المالك: '+S.ownerName):'العجول والأبقار'}
export function render(){renderTabs();renderHeader();routes[V.tab](V.tab);scrollTo(0,0);syncBack()}
export const routes={};
