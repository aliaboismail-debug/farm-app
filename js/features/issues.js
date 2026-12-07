/* أخطاء البيانات: قائمة منسدلة بالرئيسية + الانتقال لمكان الخطأ (القوائم بتظلّل السجل الغلط بالأحمر لحد ما يتصلّح) */
import {integrityChecks} from '../domain/integrity.js';
import {D,V} from '../state.js';
import {esc} from '../domain/format.js';
import {$,dlg} from '../ui/dom.js';
import {showDlg} from '../ui/dialog.js';
import {nav} from '../ui/shell.js';
import {ic} from '../ui/icons.js';
import {openForm} from './forms.js';
import {openRates} from './rates.js';
const TAB={animals:'animals',weights:'weights',treatments:'treatments',feed:'feed',milk:'milk',inseminations:'inseminations',calvings:'calvings',workers:'workers',wlog:'wlog',stock:'stock'};
export function goToIssue(k,id){const rec=(D[k]||[]).find(x=>String(x.id)===String(id));
 if(dlg().open)dlg().close();
 if(k==='rates'){openRates();return}
 if(TAB[k]&&V.tab!==TAB[k])nav(TAB[k]);
 if(rec)setTimeout(()=>openForm(k,rec),150)}
export function openIssues(){document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
 const C=integrityChecks().filter(c=>c.n),tot=C.reduce((n,c)=>n+c.n,0);
 dlg().innerHTML=`<div class="dl"><h3>${ic('alert',22)} أخطاء البيانات (${tot})</h3><div class="list">${C.length?C.map(c=>`<details open style="margin:6px 0"><summary><b>${esc(c.name)}</b> <span class="pill late">${c.n}</span></summary><small>${esc(c.fix)}</small>${c.all.slice(0,20).map(e=>`<div class="row"><div class="main"><small>${esc(e.t)}</small></div><button type="button" class="btn ghost gi" data-k="${esc(e.k)}" data-id="${esc(e.id)}">اذهب</button></div>`).join('')}${c.n>20?`<small>… و${c.n-20} غيرها (افتح «فحص البيانات»)</small>`:''}</details>`).join(''):'<p class="empty">✔ ما في أخطاء</p>'}</div>
 <div class="acts stk"><button class="btn ghost" type="button" id="isc">إغلاق</button></div></div>`;
 const d=dlg();showDlg();$('#isc',d).onclick=()=>d.close();
 d.querySelectorAll('.gi').forEach(b=>b.onclick=()=>goToIssue(b.dataset.k,b.dataset.id))}
