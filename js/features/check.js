/* صفحة فحص سلامة البيانات */
import {integrityChecks} from '../domain/integrity.js';
import {goToIssue} from './issues.js';
import {esc} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
export function checkView(){
 const C=integrityChecks(),n=C.filter(c=>c.n).length;
 $('#view').innerHTML=`<h2 class="ph">${ic('check',26)}فحص سلامة البيانات</h2>
 <div class="note ${n?'red':''}"><b>${n?'✖ في '+n+' فحص يحتاج مراجعة':'✔ البيانات سليمة: ما في أخطاء'}</b></div>
 <div class="list">${C.map(c=>`<div class="card" style="margin:8px 0;padding:10px"><b>${c.n?'✖':'✔'} ${esc(c.name)}</b> <span class="pill ${c.n?'late':'cash'}">${c.n}</span>${c.n?`<div class="meta">${esc(c.fix)}</div><ul style="margin:6px 18px">${c.ex.map(e=>`<li><small class="go-issue" data-k="${esc(e.k)}" data-id="${esc(e.id)}" style="cursor:pointer;text-decoration:underline">${esc(e.t)}</small></li>`).join('')}${c.n>c.ex.length?`<li><small>… و${c.n-c.ex.length} غيرها</small></li>`:''}</ul>`:''}</div>`).join('')}</div>
 <button class="btn ghost" id="ckr" type="button">${ic('refresh',18)} إعادة الفحص</button>`;
 document.querySelectorAll('.go-issue').forEach(x=>x.onclick=()=>goToIssue(x.dataset.k,x.dataset.id));
 const b=$('#ckr');if(b)b.onclick=checkView}
