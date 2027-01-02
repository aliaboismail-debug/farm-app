/* إضافات نموذج الولادة: اقتراح الأب من التلقيح، وعدد المواليد (1–6) */
import {bornLetter,parseNo,suggestTag} from '../domain/animals.js';
import {dayDiff,esc,fmtD} from '../domain/format.js';
import {insOf,sireFromIns} from '../domain/pedigree.js';
import {D} from '../state.js';
const HEALTH=['سليم','ضعيف','مريض','تشوه خلقي','بحاجة متابعة'];
/* وسوم متتالية بدون تكرار قبل الحفظ */
function nextTags(taken,n){const L=bornLetter(),len=D.animals.length,out=[];
 try{for(const t of taken)if(t)D.animals.push({tag:t,no:parseNo(t)});
  for(let i=0;i<n;i++){const t=suggestTag(L);out.push(t);D.animals.push({tag:t,no:parseNo(t)})}}finally{D.animals.length=len}
 return out}
export function wireCalving(form,item){
 const sire=form.sire,box=document.createElement('small');box.className='rh';sire.closest('.f').appendChild(box);
 let auto='';
 const upd=()=>{const dam=form.tag.value,date=form.date.value,p=insOf(dam,date),s=sireFromIns(dam,date);
  if(!item&&(!sire.value||sire.value===auto)){sire.value=s;auto=s}
  const d=p?dayDiff(p.date,date):0;
  box.innerHTML=p?'من تلقيح '+fmtD(p.date)+' ('+d+' يوم)'+(s?': '+esc(s):'')+(d<260?' <b style="color:#c0392b">ولادة مبكرة</b>':''):dam&&date?'ما في تلقيح مسجّل بيناسب هالتاريخ':''};
 form.tag.addEventListener('change',upd);form.date.addEventListener('change',upd);upd();
 if(item)return null;
 const first=form.calfTag.closest('.f'),cnt=document.createElement('div');cnt.className='f full';
 cnt.innerHTML='<label>عدد المواليد</label><select name="calfCount">'+[1,2,3,4,5,6].map(i=>'<option>'+i+'</option>').join('')+'</select>';
 form.sex.closest('.f').before(cnt);
 const more=document.createElement('div');more.className='f full';form.damState.closest('.f').before(more);
 const sel=(name,list,def)=>'<select data-k="'+name+'">'+(def?'':'<option value=""></option>')+list.map(o=>'<option'+(o===def?' selected':'')+'>'+o+'</option>').join('')+'</select>';
 const draw=()=>{const n=+form.calfCount.value,old=read(),tags=nextTags([first.querySelector('input').value,...old.map(x=>x.calfTag)],Math.max(0,n-1-old.length));
  more.innerHTML=Array.from({length:n-1},(_,i)=>{const o=old[i]||{calfTag:tags[i-old.length]||'',status:'حي'};
   return '<fieldset class="calfx" style="border:1px solid var(--line);border-radius:12px;margin:0 0 8px;padding:8px"><legend><b>المولود '+(i+2)+'</b></legend><div class="f2"><div class="f"><label>الجنس</label>'+sel('sex',['ذكر','أنثى'],o.sex)+'</div><div class="f"><label>الوسم</label><input data-k="calfTag" autocomplete="off" value="'+esc(o.calfTag||'')+'"></div><div class="f"><label>الوزن (كغ)</label><input data-k="calfWeight" type="number" min="0" step="any" inputmode="decimal" value="'+esc(o.calfWeight||'')+'"></div><div class="f"><label>الحالة</label>'+sel('status',['حي','نافق'],o.status||'حي')+'</div><div class="f"><label>صحة المولود</label>'+sel('calfHealth',HEALTH,o.calfHealth)+'</div></div></fieldset>'}).join('');
  if(n>1&&!form.birthType.value)form.birthType.value='توأم'};
 const read=()=>[...more.querySelectorAll('.calfx')].map(b=>{const o={};b.querySelectorAll('[data-k]').forEach(i=>{o[i.dataset.k]=i.value.trim()});if(o.calfWeight!=='')o.calfWeight=parseFloat(o.calfWeight);return o});
 form.calfCount.addEventListener('change',draw);
 return{extra:read}}
