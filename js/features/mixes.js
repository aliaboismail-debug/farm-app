/* نافذة خلطة علف: مكونات (كغ وسعر الكغ $) مع حساب التكلفة */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {mixCost} from '../domain/mixes.js';
import {esc,num,today,usd} from '../domain/format.js';
import {D} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {wireDt} from '../ui/fields.js';
import {fieldHTML} from '../ui/fields.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';
export function openMix(item){
 const o=item||{},ing=(o.ing&&o.ing.length?o.ing:[{item:'',kg:'',usd:''}]).map(x=>({...x}));
 const row=(x,i)=>`<div class="ingr" data-i="${i}"><input class="ii" placeholder="المادة" list="dl_ing" value="${esc(x.item)}"><input class="ik" type="number" inputmode="decimal" min="0" step="any" placeholder="كغ" value="${esc(x.kg)}"><input class="iu" type="number" inputmode="decimal" min="0" step="any" placeholder="$/كغ" value="${esc(x.usd)}"><button type="button" class="btn ghost sm ir" aria-label="حذف">${ic('x',16)}</button></div>`;
 const names=[...new Set(D.mixes.flatMap(m=>(m.ing||[]).map(i=>i.item)).filter(Boolean))];
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${item?'تعديل':'إضافة'} خلطة</h3>
 <div class="f"><label>اسم الخلطة *</label><input name="name" list="dl_mix" value="${esc(o.name||'')}" required><datalist id="dl_mix">${[...new Set(D.mixes.map(m=>m.name))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
 ${fieldHTML({k:'date',l:'التاريخ',t:'date',req:1},o.date||today(),'mixes')}
 <label class="lbl">المكونات <small>(كغ + سعر الكغ بالدولار)</small></label><div id="ings"></div><datalist id="dl_ing">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
 <button type="button" class="btn ghost sm" id="ia">${ic('plus',16)} مكوّن</button>
 <div class="note" id="mtot"></div>
 <div class="f"><label>ملاحظات</label><textarea name="notes" rows="2">${esc(o.notes||'')}</textarea></div>
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} حفظ</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button>${item?'<button class="btn red" type="button" id="del" style="margin-inline-start:auto">'+ic('trash',18)+' حذف</button>':''}</div></form>`;
 const form=$('form',dlg()),box=$('#ings',form);
 const tot=()=>{const m=mixCost({ing:ing.map(x=>({kg:x.kg,usd:x.usd}))});$('#mtot',form).innerHTML=`المجموع: <b>${Math.round(m.kg*100)/100} كغ</b> · التكلفة <b>${usd(m.usd)}</b> · سعر الكغ <b>${usd(m.perKg)}</b>`};
 const paint=()=>{box.innerHTML=ing.map(row).join('');tot()};paint();
 box.oninput=e=>{const r=e.target.closest('.ingr');if(!r)return;const x=ing[+r.dataset.i];x.item=$('.ii',r).value;x.kg=$('.ik',r).value;x.usd=$('.iu',r).value;tot()};
 box.onclick=e=>{const b=e.target.closest('.ir');if(!b)return;ing.splice(+b.closest('.ingr').dataset.i,1);if(!ing.length)ing.push({item:'',kg:'',usd:''});paint()};
 $('#ia',form).onclick=()=>{ing.push({item:'',kg:'',usd:''});paint();const l=box.querySelectorAll('.ii');l[l.length-1].focus()};
 wireDt(form);
 form.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;
  if(!form.date.value){e.preventDefault();return toast('تاريخ غير صالح — اكتب اليوم والشهر والسنة')}
  const clean=ing.filter(x=>x.item.trim()||num(x.kg)>0).map(x=>({item:x.item.trim(),kg:num(x.kg),usd:num(x.usd)}));
  if(!clean.length||!(mixCost({ing:clean}).kg>0)){e.preventDefault();return toast('اكتب مكوّن واحد على الأقل مع كميتو')}
  await dbPut('mixes',{...o,name:form.name.value.trim(),date:form.date.value,notes:form.notes.value.trim(),ing:clean});
  D.mixes=await dbAll('mixes');toast('تم الحفظ');render()};
 const del=$('#del',dlg());if(del)del.onclick=async()=>{await dbDel('mixes',o.id);D.mixes=await dbAll('mixes');dlg().close();toast('تم الحذف');render()};
 showDlg()}
