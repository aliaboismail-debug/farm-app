/* الدليل التعليمي: مواضيع قابلة للفتح مع بحث */
import {GUIDES,GUIDE_NOTE} from '../domain/guides.js';
import {esc} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {nav} from '../ui/shell.js';
let Q='',OPEN=new Set();
export function gotoGuide(id){OPEN.add(id);Q='';nav('guide')}
export function guideView(){
 const q=Q.trim().toLowerCase(),L=GUIDES.filter(g=>!q||(g.title+' '+g.body.map(b=>b[0]+' '+b[1]).join(' ')).toLowerCase().includes(q));
 $('#view').innerHTML=`<h2 class="ph">${ic('book',26)}الدليل التعليمي</h2>
 <div class="note">${esc(GUIDE_NOTE)}</div>
 <div class="bar"><input id="gq" name="guidesearch" autocomplete="off" enterkeyhint="search" placeholder="ابحث بالدليل (نفخ، تلقيح، معلف...)" value="${esc(Q)}"></div>
 <div class="list">${L.map(g=>{const o=OPEN.has(g.id)||!!q;return `<div class="card" style="margin:8px 0;padding:0"><button type="button" class="btn ghost gh" data-g="${g.id}" style="width:100%;justify-content:space-between;padding:12px"><span>${ic(g.icon,20)} <b>${esc(g.title)}</b></span><span>${o?'▲':'▼'}</span></button>${o?`<div style="padding:4px 14px 12px">${g.body.map(([h,t])=>`<p style="margin:8px 0"><b>${esc(h)}:</b> ${esc(t)}</p>`).join('')}</div>`:''}</div>`}).join('')||'<p class="empty">ما في نتائج</p>'}</div>`;
 const gq=$('#gq');gq.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();gq.blur()}};
 gq.oninput=e=>{Q=e.target.value;const p=e.target.selectionStart;guideView();const n=$('#gq');n.focus();n.setSelectionRange(p,p)};
 document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const id=b.dataset.g;OPEN.has(id)?OPEN.delete(id):OPEN.add(id);guideView()})}
