/* إرسال خلطة للجاروشة: كشف مرتب بصورة بدون أسعار، تتشارك عالواتساب */
import {renderSheet} from '../services/mixsheet.js';
import {cvBlob,downloadBlob,shareFiles} from '../services/share.js';
import {farmName,esc,num,today} from '../domain/format.js';
import {S} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const KG='mixSendQty';
/* o: {name,date,rows:[{name,kg,note}],note,persist(rows,note)} */
export function openSend(o){
 const rows=o.rows.filter(r=>num(r.kg)>0).map(r=>({name:r.name,kg:num(r.kg),note:r.note||''}));
 if(!rows.length)return toast('ما في مواد بكميات');
 const base=rows.reduce((s,r)=>s+r.kg,0),miss=!(S.ownerName||'').trim()||!(S.ownerPhone||'').trim();
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('share',20)} إرسال للجاروشة</h3>
 ${miss?`<div class="note">اسم المالك أو رقم الهاتف فاضي بالإعدادات، فما رح يظهروا بالكشف. عبّيهم من الإعدادات.</div>`:''}
 <div class="f"><label>اسم الخلطة</label><input name="nm" value="${esc(o.name||'')}"></div>
 <div class="f"><label>الكمية المطلوبة (كغ)</label><input name="qty" type="number" inputmode="decimal" min="0" step="any" placeholder="${Math.round(base*100)/100}"><small>فاضي = كمية الخلطة الأصلية (${Math.round(base*100)/100} كغ). أي رقم بيمشي مثل 3500 أو 4200.</small></div>
 <label class="lbl">ملاحظة قدام كل مادة</label>
 ${rows.map((r,i)=>`<div class="f"><label>${esc(r.name)}</label><input class="mn" data-i="${i}" value="${esc(r.note)}" placeholder="مثلاً: جرش خشن"></div>`).join('')}
 <div class="f"><label>ملاحظات عامة للجاروشة</label><textarea name="gn" rows="2">${esc(o.note||'')}</textarea></div>
 <div id="msp" style="text-align:center;margin:8px 0"></div>
 <div class="acts"><button class="btn" type="button" id="msh">${ic('share',18)} مشاركة</button><button class="btn ghost" type="button" id="msv">${ic('download',18)} حفظ كصورة</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 const form=$('form',dlg());
 const data=()=>{const q=num(form.qty.value),tot=q>0?q:base,k=tot/base;rows.forEach((r,i)=>r.note=($$('.mn')[i]||{value:''}).value.trim());
  return {farm:farmName(),owner:(S.ownerName||'').trim(),phone:(S.ownerPhone||'').trim(),name:form.nm.value.trim(),date:o.date||today(),total:tot,
   rows:rows.map(r=>({name:r.name,kg:r.kg*k,pct:r.kg/base*100,note:r.note})),note:form.gn.value.trim()}};
 const $$=s=>[...form.querySelectorAll(s)];
 let tm=0;const prev=async()=>{const cv=await renderSheet(data()),im=new Image();im.src=cv.toDataURL('image/png');im.style.cssText='max-width:100%;border:1px solid #ccc;border-radius:8px';const b=$('#msp',form);if(b){b.innerHTML='';b.appendChild(im)}};
 const later=()=>{clearTimeout(tm);tm=setTimeout(prev,350)};
 form.oninput=later;prev();
 const save=async()=>{const d=data();if(o.persist)try{await o.persist(rows.map(r=>({name:r.name,note:r.note})),d.note)}catch{}return d};
 const fname=d=>'mix-'+(d.name||'khalta').replace(/[^\w؀-ۿ]+/g,'_')+'-'+today()+'.png';
 $('#msh',form).onclick=async()=>{const d=await save(),b=await cvBlob(await renderSheet(d)),file=new File([b],fname(d),{type:'image/png'});
  const r=await shareFiles([file],'خلطة علف');if(r==='ok'||r==='cancel')return;downloadBlob(b,fname(d));toast('المشاركة المباشرة مو متاحة: انحفظت الصورة، ابعتها من المعرض')};
 $('#msv',form).onclick=async()=>{const d=await save(),b=await cvBlob(await renderSheet(d));downloadBlob(b,fname(d));toast('تم حفظ الصورة')};
 showDlg()}
