/* حقول النماذج المشتركة: التاريخ (يوم/شهر/سنة) والاختيار والتحقق */
import {byNo,isSold} from '../domain/animals.js';
import {MONTHS,esc} from '../domain/format.js';
import {D} from '../state.js';
import {feedItems} from '../domain/mixes.js';
import {libNames} from '../domain/mixcalc.js';
import {stockNames} from '../domain/stock.js';
import {$} from './dom.js';
export function wireDt(form){form.querySelectorAll('.mf').forEach(w=>{const h=form[w.dataset.k];w.onchange=()=>{h.value=[...w.querySelectorAll('.mfc')].filter(c=>c.checked).map(c=>c.value).join('|')}});form.querySelectorAll('.dt').forEach(w=>{const h=form[w.dataset.k],dd=$('.dd',w),mm=$('.mm',w),yy=$('.yy',w);
  const upd=()=>{const d=+dd.value,m=+mm.value,y=+yy.value;let v='';
   if(d&&m&&y&&y>=2000&&y<=2100){const t=new Date(y,m-1,d);if(t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d)v=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
   w.classList.toggle('bad',!v&&!!(dd.value||mm.value||yy.value));if(h.value!==v){h.value=v;h.dispatchEvent(new Event('change'))}};
  [dd,mm,yy].forEach(x=>{x.addEventListener('input',upd);x.addEventListener('change',upd)})})}
export const dateBad=(form,FL)=>{for(const f of FL.filter(x=>x.t==='date')){const w=form.querySelector('.dt[data-k="'+f.k+'"]');if(!w)continue;const anyv=[...w.querySelectorAll('input,select')].some(x=>x.value);if(!form[f.k].value&&(f.req||anyv))return f.l}return ''};
const splitL=l=>{const a=[l.indexOf(' ('),l.indexOf(' — '),l.indexOf('. ')].filter(i=>i>0);const i=a.length?Math.min(...a):-1;if(i<0)return [l,''];const h=l.slice(i+1).replace(/^—\s*/,'');return h.length<=9?[l,'']:[l.slice(0,i),h]};
const lh=h=>h?'<small class="lh">'+esc(h)+'</small>':'';
export function fieldHTML(f,v,k){const [LM,LH]=splitL(f.l||'');
 let inp='';const val=v??'';
 if(f.t==='date'){const p=String(val).split('-');const y=p[0]||'',m=p[1]?+p[1]:0,d=p[2]?+p[2]:'';
  return `<div class="f full"><label>${esc(LM)}${f.req?' *':''} <small>(يوم / شهر / سنة)</small></label><div class="dt" data-k="${f.k}"><input type="number" class="dd" inputmode="numeric" min="1" max="31" placeholder="يوم" autocomplete="off" value="${d}"><select class="mm"><option value="">الشهر</option>${MONTHS.map((n,i)=>`<option value="${i+1}" ${m===i+1?'selected':''}>${i+1} - ${n}</option>`).join('')}</select><input type="number" class="yy" inputmode="numeric" min="2000" max="2100" placeholder="سنة" autocomplete="off" value="${y}"></div><input type="hidden" name="${f.k}" value="${esc(val)}">${lh(LH)}</div>`}
 if(f.t==='multi'){const sl=Array.isArray(v)?v:[];return `<div class="f full mf" data-k="${f.k}"><label>${esc(LM)}</label><div class="mfl">${f.o.map(([x,l])=>`<label class="chk"><input type="checkbox" class="mfc" value="${esc(x)}" ${sl.includes(x)?'checked':''}> ${esc(l)}</label>`).join('')}</div><input type="hidden" name="${f.k}" value="${esc(sl.join('|'))}">${lh(LH)}</div>`}
 if(f.dyn){const L=[...new Set(D.treatments.map(x=>(x[f.dyn]||'').trim()).filter(Boolean))];
  return `<div class="f"><label>${esc(LM)}</label><input name="${f.k}" type="${f.t==='tel'?'tel':'text'}" autocomplete="off" list="dl_${f.k}" value="${esc(val)}"><datalist id="dl_${f.k}">${L.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>${lh(LH)}</div>`}
 if(f.t==='select')inp=`<select name="${f.k}"><option value=""></option>${f.o.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 else if(f.t==='tag'){const tags=D.animals.filter(a=>(!isSold(a)||a.tag===val)&&!((k==='inseminations'||k==='calvings')&&a.type==='ثور'&&a.tag!==val)).sort(byNo).map(a=>a.tag);inp=`<select name="${f.k}"><option value=""></option>${f.all?'<option '+(val==='الكل'?'selected':'')+'>الكل</option>':''}${tags.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='breed'){const L=[...new Set([...f.list,...D.animals.map(a=>(a.breed||'').trim()).filter(Boolean),...(val?[String(val)]:[])])];inp=`<select name="${f.k}"><option value=""></option>${L.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}<option value="__new">＋ سلالة جديدة…</option></select><input name="breedNew" autocomplete="off" placeholder="اكتب اسم السلالة الجديدة" hidden style="margin-top:6px">`}
 else if(f.t==='stkitem'){const nm=[...new Set([...stockNames(),...(val?[String(val)]:[])])];inp=`<select name="${f.k}"><option value=""></option>${nm.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='eqsel'){const nm=[...new Set([...D.equip.map(e=>String(e.name||'').trim()).filter(Boolean),...(val?[String(val)]:[])])];inp=`<select name="${f.k}"><option value=""></option>${nm.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='worker'){const nm=[...new Set(D.workers.map(w=>w.name))].concat(['الكل']);inp=`<select name="${f.k}"><option value=""></option>${nm.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='mix'){const nm=[...new Set([...feedItems(),...D.mixes.map(m=>m.name),...(val?[String(val)]:[])])];inp=`<select name="${f.k}"><option value=""></option>${nm.map(t=>`<option ${t===val?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
 else if(f.t==='textarea')inp=`<textarea name="${f.k}" rows="2" autocomplete="off">${esc(val)}</textarea>`;
 else inp=`<input name="${f.k}" autocomplete="off" type="${f.t==='number'?'number':f.t}" ${f.t==='number'?'min="0" step="any" inputmode="decimal"':''} value="${esc(val)}" ${f.list?'list="dl_'+f.k+'"':''} ${f.sup?'list="dl_sup"':''} ${f.itm?'list="dl_itm"':''} ${f.stk?'list="dl_stk"':''} ${f.unit?'list="dl_unit"':''} ${f.req?'required':''}>`+(f.list?`<datalist id="dl_${f.k}">${f.list.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'')+(f.stk?`<datalist id="dl_stk">${stockNames().map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'')+(f.unit?`<datalist id="dl_unit">${[...new Set(['عبوة','قارورة','جرعة','مل','حبة','علبة',...D.stock.map(x=>String(x.unit||'').trim()).filter(Boolean)])].map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'')+(f.itm?`<datalist id="dl_itm">${[...new Set([...D.feed.map(x=>String(x.item||'').trim()).filter(Boolean),...libNames()])].map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'')+(f.sup?`<datalist id="dl_sup">${[...new Set(D.feed.map(x=>x.supplier))].map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:'');
 return `<div class="f"><label>${esc(LM)}${f.req?' *':''}</label>${inp}${lh(LH)}</div>`}
