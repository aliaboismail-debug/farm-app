/* حقول النماذج المشتركة: التاريخ (يوم/شهر/سنة) والاختيار والتحقق */
import {byNo,isSold} from '../domain/animals.js';
import {MONTHS,esc} from '../domain/format.js';
import {D} from '../state.js';
import {$} from './dom.js';
export function wireDt(form){form.querySelectorAll('.dt').forEach(w=>{const h=form[w.dataset.k],dd=$('.dd',w),mm=$('.mm',w),yy=$('.yy',w);
  const upd=()=>{const d=+dd.value,m=+mm.value,y=+yy.value;let v='';
   if(d&&m&&y&&y>=2000&&y<=2100){const t=new Date(y,m-1,d);if(t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d)v=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
   w.classList.toggle('bad',!v&&!!(dd.value||mm.value||yy.value));if(h.value!==v){h.value=v;h.dispatchEvent(new Event('change'))}};
  [dd,mm,yy].forEach(x=>{x.addEventListener('input',upd);x.addEventListener('change',upd)})})}
export const dateBad=(form,FL)=>{for(const f of FL.filter(x=>x.t==='date')){const w=form.querySelector('.dt[data-k="'+f.k+'"]');if(!w)continue;const anyv=[...w.querySelectorAll('input,select')].some(x=>x.value);if(!form[f.k].value&&(f.req||anyv))return f.l}return ''};
export function fieldHTML(f,v,k){
 let inp='';const val=v??'';
 if(f.t==='date'){const p=String(val).split('-');const y=p[0]||'',m=p[1]?+p[1]:0,d=p[2]?+p[2]:'';
  return `<div class="f full"><label>${esc(f.l)}${f.req?' *':''} <small>(يوم / شهر / سنة)</small></label><div class="dt" data-k="${f.k}"><input type="number" class="dd" inputmode="numeric" min="1" max="31" placeholder="يوم" autocomplete="off" value="${d}"><select class="mm"><option value="">الشهر</option>${MONTHS.map((n,i)=>`<option value="${i+1}" ${m===i+1?'selected':''}>${i+1} - ${n}</option>`).join('')}</select><input type="number" class="yy" inputmode="numeric" min="2000" max="2100" placeholder="سنة" autocomplete="off" value="${y}"></div><input type="hidden" name="${f.k}" value="${esc(val)}"></div>`}
 if(f.dyn){const L=[...new Set(D.treatments.map(x=>(x[f.dyn]||'').trim()).filter(Boolean))];
  return `<div class="f"><label>${esc(f.l)}</label><input name="${f.k}" type="${f.t==='tel'?'tel':'text'}" autocomplete="off" list="dl_${f.k}" value="${esc(val)}"><datalist id="dl_${f.k}">${L.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>`}
 if(f.t==='select')inp=`<select name="${f.k}"><option value=""></option>${f.o.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 else if(f.t==='tag'){const tags=D.animals.filter(a=>!isSold(a)||a.tag===val).sort(byNo).map(a=>a.tag);inp=`<select name="${f.k}"><option value=""></option>${f.all?'<option '+(val==='الكل'?'selected':'')+'>الكل</option>':''}${tags.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='textarea')inp=`<textarea name="${f.k}" rows="2" autocomplete="off">${esc(val)}</textarea>`;
 else inp=`<input name="${f.k}" autocomplete="off" type="${f.t==='number'?'number':f.t}" ${f.t==='number'?'min="0" step="any" inputmode="decimal"':''} value="${esc(val)}" ${f.list?'list="dl_'+f.k+'"':''} ${f.sup?'list="dl_sup"':''} ${f.req?'required':''}>`+(f.list?`<datalist id="dl_${f.k}">${f.list.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'')+(f.sup?`<datalist id="dl_sup">${[...new Set(D.feed.map(x=>x.supplier))].map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'');
 return `<div class="f"><label>${esc(f.l)}${f.req?' *':''}</label>${inp}</div>`}
