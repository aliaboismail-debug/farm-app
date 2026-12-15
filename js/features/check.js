/* صفحة فحص سلامة البيانات */
import {integrityChecks} from '../domain/integrity.js';
import {goToIssue} from './issues.js';
import {esc} from '../domain/format.js';
import {$,toast} from '../ui/dom.js';
import {dbAll,dbDel} from '../data/db.js';
import {D} from '../state.js';
import {ic} from '../ui/icons.js';
export function rateDupGroups(){const m={};D.rates.forEach(r=>{(m[r.date]=m[r.date]||[]).push(r)});return Object.values(m).filter(g=>g.length>1)}
async function mergeRates(){const G=rateDupGroups();if(!G.length)return;
 if(!confirm('دمج '+G.length+' تاريخ مكرر بأسعار الصرف؟ بيضل سجل واحد لكل تاريخ (اليدوي أولاً، وإلا الأحدث)، وبتقدر ترجّع بزر تراجع.'))return;
 let del=0;for(const g of G){const man=g.filter(r=>!r.auto),pool=man.length?man:g;const keep=pool.reduce((a,b)=>(Number(b.id)>Number(a.id)?b:a));
  for(const r of g)if(r!==keep){await dbDel('rates',r.id);del++}}
 D.rates=await dbAll('rates');toast('انشال '+del+' سجل مكرر');checkView()}
export function checkView(){
 const C=integrityChecks(),n=C.filter(c=>c.n).length;
 $('#view').innerHTML=`<h2 class="ph">${ic('check',26)}فحص سلامة البيانات</h2>
 <div class="note ${n?'red':''}"><b>${n?'✖ في '+n+' فحص يحتاج مراجعة':'✔ البيانات سليمة: ما في أخطاء'}</b></div>
 <div class="list">${C.map(c=>`<div class="card" style="margin:8px 0;padding:10px"><b>${c.n?'✖':'✔'} ${esc(c.name)}</b> <span class="pill ${c.n?'late':'cash'}">${c.n}</span>${c.n?`<div class="meta">${esc(c.fix)}</div><ul style="margin:6px 18px">${c.ex.map(e=>`<li><small class="go-issue" data-k="${esc(e.k)}" data-id="${esc(e.id)}" style="cursor:pointer;text-decoration:underline">${esc(e.t)}</small></li>`).join('')}${c.n>c.ex.length?`<li><small>… و${c.n-c.ex.length} غيرها</small></li>`:''}</ul>`:''}</div>`).join('')}</div>
 ${rateDupGroups().length?`<button class="btn gold" id="ckm" type="button">دمج أسعار الصرف المكررة (${rateDupGroups().length})</button> `:''}<button class="btn ghost" id="ckr" type="button">${ic('refresh',18)} إعادة الفحص</button>`;
 document.querySelectorAll('.go-issue').forEach(x=>x.onclick=()=>goToIssue(x.dataset.k,x.dataset.id));
 const m=$('#ckm');if(m)m.onclick=mergeRates;const b=$('#ckr');if(b)b.onclick=checkView}
