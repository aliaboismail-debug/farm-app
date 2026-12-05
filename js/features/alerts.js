/* تنبيهات الأدوية واللقاحات: عرض + إلغاء تنبيه عنصر أو أكتر */
import {dbAll,dbPut} from '../data/db.js';
import {ic} from '../ui/icons.js';
import {breedAlerts} from '../domain/breeding.js';
import {dueAll,overdue} from '../domain/dashboard.js';
import {esc,fmtD,today} from '../domain/format.js';
import {D} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {render} from '../ui/shell.js';
export function openAlerts(){
 const br=breedAlerts(30),od=overdue(),soon=dueAll().filter(t=>t.late<=0&&t.late>=-14),picked=new Set();
 const grp=l=>{const m={};l.forEach(t=>{const k=t.name+'|'+t.nextDue;(m[k]=m[k]||{name:t.name,due:t.nextDue,late:t.late,items:[]}).items.push({tag:t.tag,id:t.id})});return Object.values(m).sort((a,b)=>b.late-a.late)};
 const card=(g,red)=>`<div class="row alr"><div class="main"><b><label class="chk"><input type="checkbox" class="ag" data-ids="${g.items.map(i=>i.id).join(',')}"> ${esc(g.name)}</label> <span class="tag ${red?'late':'sold'}">${red?'متأخر '+g.late+' يوم':'بعد '+(-g.late)+' يوم'}</span></b><small>الموعد: ${fmtD(g.due)} · ${g.items.length} حيوان — اضغط على رقم حيوان لتحديده</small><div class="chips">${g.items.map(i=>`<button type="button" class="chip" data-id="${i.id}">${esc(i.tag)}</button>`).join('')}</div></div></div>`;
 dlg().innerHTML=`<div class="dl"><h3>${ic('alert',22)} تنبيهات الأدوية واللقاحات</h3>
 ${od.length?`<div class="note red"><b>متأخرة (${od.length})</b></div><div class="list">${grp(od).map(g=>card(g,1)).join('')}</div>`:'<p class="empty">ما في أدوية متأخرة</p>'}
 ${soon.length?`<div class="note"><b>قريباً خلال 14 يوم (${soon.length})</b></div><div class="list">${grp(soon).map(g=>card(g,0)).join('')}</div>`:''}
 ${br.length?`<div class="note"><b>${ic('heart',16)} التكاثر (${br.length})</b></div><div class="list">${br.map(x=>`<div class="row alr"><div class="main"><b><span class="tg">${esc(x.tag)}</span> ${esc(x.label)} <span class="tag ${x.late>0?'late':'sold'}">${x.late>0?'متأخر '+x.late+' يوم':x.late===0?'اليوم':'بعد '+(-x.late)+' يوم'}</span></b><small>الموعد: ${fmtD(x.due)}</small></div></div>`).join('')}</div>`:''}
 <div class="note">التنبيه بيختفي لحاله إذا انباع الحيوان، أو إذا أخدت جرعة أحدث من نفس الدواء. تنبيهات التكاثر بتختفي لما تسجّل الولادة أو تكتب نتيجة «فاضية».</div>
 <div class="acts stk"><button class="btn red" id="acx" type="button">${ic('belloff',18)} إلغاء تنبيه المحدد (0)</button><button class="btn ghost" id="aca" type="button">${ic('select',18)} تحديد الكل</button><button class="btn ghost" id="ac" type="button">إغلاق</button></div></div>`;
 const d=dlg(),cnt=()=>{$('#acx',d).innerHTML=ic('belloff',18)+' إلغاء تنبيه المحدد ('+picked.size+')'},
  chips=()=>[...d.querySelectorAll('.chip')],
  paint=()=>{chips().forEach(c=>c.classList.toggle('on',picked.has(+c.dataset.id)));d.querySelectorAll('.ag').forEach(g=>{const ids=g.dataset.ids.split(',').map(Number);g.checked=ids.every(i=>picked.has(i))});cnt()};
 chips().forEach(c=>c.onclick=()=>{const i=+c.dataset.id;picked.has(i)?picked.delete(i):picked.add(i);paint()});
 d.querySelectorAll('.ag').forEach(g=>g.onchange=()=>{const ids=g.dataset.ids.split(',').map(Number);ids.forEach(i=>g.checked?picked.add(i):picked.delete(i));paint()});
 $('#aca',d).onclick=()=>{const all=chips().length&&chips().every(c=>picked.has(+c.dataset.id));chips().forEach(c=>all?picked.delete(+c.dataset.id):picked.add(+c.dataset.id));paint()};
 $('#acx',d).onclick=async()=>{if(!picked.size)return toast('حدد حيوان أو أكتر لإلغاء تنبيهه');
  if(!confirm('إلغاء التنبيه لـ '+picked.size+' سجل؟ (السجل نفسه ما بينحذف، وبتقدر ترجّع بزر تراجع)'))return;
  for(const id of picked){const r=D.treatments.find(x=>x.id===id);if(r)await dbPut('treatments',{...r,remindOff:today()})}
  D.treatments=await dbAll('treatments');toast('تم إلغاء '+picked.size+' تنبيه');render();openAlerts()};
 $('#ac',d).onclick=()=>d.close();showDlg()}
