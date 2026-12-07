/* حاسبة الخلطات: اختار مواد من المكتبة واكتب الكميات (كغ للدفعة) وبيطلع التحليل الغذائي والتحذيرات */
import {analyze,customItems,lib,libGroups} from '../domain/mixcalc.js';
import {setSet} from '../data/db.js';
import {showDlg} from '../ui/dialog.js';
import {dlg,toast} from '../ui/dom.js';
import {esc,num} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const KEY='farm-calc-rows';
let ROWS=null;
const load=()=>{if(ROWS)return ROWS;try{ROWS=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{ROWS=[]}if(!Array.isArray(ROWS))ROWS=[];return ROWS};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ROWS))}catch{/* بدون تخزين */}};
const f1=(v,d=1)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
const opts=()=>libGroups().map(g=>`<optgroup label="${esc(g)}">${lib().filter(x=>x[1]===g).map(x=>`<option value="${esc(x[0])}">${esc(x[0])}</option>`).join('')}</optgroup>`).join('');
export const calcRows=()=>load();
export function calcView(){
 const R=load(),A=analyze(R),pr=n=>A.rows.find(r=>r.name===n);
 $('#view').innerHTML=`<h2 class="ph">${ic('flask',26)}حاسبة الخلطات</h2>
 <div class="note">اختار المواد من المكتبة واكتب الكمية بالكيلو للدفعة كلها. التحليل بيعتمد قيم المكتبة (متوسطات مرجعية). الأدق تحليل مخبري أو بطاقة المنتج. لا يغني عن أخصائي تغذية.</div>
 <div class="card"><div class="fg"><label class="f"><span>المادة</span><select id="cn" name="calcname"><option value="">— اختر مادة —</option>${opts()}</select></label>
 <label class="f"><span>الكمية (كغ بالدفعة)</span><input id="ck" name="calckg" type="number" inputmode="decimal" min="0" step="any"></label>
 <label class="f"><span>سعر الكغ $ (اختياري)</span><input id="cpr" name="calcprice" type="number" inputmode="decimal" min="0" step="any"></label></div>
 <button class="btn gold" id="cadd" type="button">${ic('plus',18)} إضافة للخلطة</button> <button class="btn ghost" id="cnew" type="button">${ic('plus',18)} مادة علفية جديدة / موادي</button></div>
 ${R.length?`<div class="tbw"><table class="tb"><thead><tr><th>المادة</th><th>كغ</th><th>%</th><th>سعر $/كغ</th><th></th></tr></thead><tbody>${R.map((r,i)=>{const x=pr(r.name);return `<tr><td>${esc(r.name)}${x&&x.over?` <span class="pill late">فوق الحد (${x.max}%)</span>`:''}</td><td><input class="ce" data-i="${i}" data-f="kg" name="ckg${i}" type="number" inputmode="decimal" step="any" value="${esc(r.kg)}" style="width:80px"></td><td>${x?f1(x.pct):'—'}</td><td><input class="ce" data-i="${i}" data-f="price" name="cpp${i}" type="number" inputmode="decimal" step="any" value="${esc(r.price||'')}" style="width:70px"></td><td><button type="button" class="btn ghost cdel" data-i="${i}" aria-label="حذف">${ic('trash',16)}</button></td></tr>`}).join('')}<tr><td><b>المجموع</b></td><td><b>${f1(A.kg,2)}</b></td><td></td><td></td><td></td></tr></tbody></table></div>
 <div class="card"><h3>نتيجة التحليل</h3><div class="tbw"><table class="tb"><tbody>
 <tr><td>المادة الجافة % من الخلطة</td><td>${f1(A.dmPct)}%</td></tr>
 <tr><td>بروتين خام % من المادة الجافة</td><td>${f1(A.cpPct)}%</td></tr>
 <tr><td>البروتين المهضوم RDP % من البروتين</td><td>${f1(A.rdpOfCp*100,0)}%</td></tr>
 <tr><td>RDP % من المادة الجافة</td><td>${f1(A.rdpPct)}%</td></tr>
 <tr><td>البروتين العابر RUP % من المادة الجافة</td><td>${f1(A.rupPct)}%</td></tr>
 <tr><td>الطاقة TDN %</td><td>${f1(A.tdnPct)}%</td></tr>
 <tr><td>الطاقة ME (م.ك/كغ مادة جافة)</td><td>${f1(A.me,2)}</td></tr>
 <tr><td>NEm / NEg (م.ك/كغ)</td><td>${f1(A.nem,2)} / ${f1(A.neg,2)}</td></tr>
 <tr><td>ألياف NDF %</td><td>${f1(A.ndfPct)}%</td></tr>
 <tr><td>كالسيوم / فوسفور %</td><td>${f1(A.caPct,2)}% / ${f1(A.pPct,2)}%</td></tr>
 <tr><td>نسبة Ca:P</td><td>${f1(A.caP,2)}</td></tr>
 ${A.usd>0?`<tr><td>سعر الخلطة</td><td>$${f1(A.perKg,3)}/كغ (= $${f1(A.perKg*1000,0)}/طن)</td></tr>`:''}
 </tbody></table></div>
 <div class="list" style="margin-top:8px">${A.warn.map(([c,t])=>`<div class="pill ${c==='ok'?'cash':c==='bad'?'late':'soon'}" style="display:block;margin:4px 0;white-space:normal">${c==='ok'?'✔':c==='bad'?'✖':'⚠'} ${esc(t)}</div>`).join('')}</div></div>
 <button class="btn ghost" id="cclr" type="button">${ic('trash',18)} مسح الخلطة</button>`:'<p class="empty">ما في مواد بعد. ضيف أول مادة فوق.</p>'}`;
 $('#cadd').onclick=()=>{const n=$('#cn').value,k=num($('#ck').value);if(!n||!(k>0)){$('#cn').focus();return}
  const e=load().find(r=>r.name===n);if(e)e.kg=num(e.kg)+k;else load().push({name:n,kg:k,price:num($('#cpr').value)||''});save();calcView()};
 $('#cnew').onclick=()=>openFeedItem();
 document.querySelectorAll('.ce').forEach(i=>i.onchange=()=>{const r=load()[+i.dataset.i];if(r){r[i.dataset.f]=i.value===''?'':num(i.value);save();calcView()}});
 document.querySelectorAll('.cdel').forEach(b=>b.onclick=()=>{load().splice(+b.dataset.i,1);save();calcView()});
 const c=$('#cclr');if(c)c.onclick=()=>{ROWS=[];save();calcView()}}


const FLD=[['dm','مادة جافة %',90],['cp','بروتين خام % (من المادة الجافة)',0],['rdp','RDP % (نسبة المهضوم بالكرش من البروتين)',60],['tdn','طاقة TDN %',0],['ndf','ألياف NDF %',0],['adf','ألياف ADF %',0],['ca','كالسيوم %',0],['p','فوسفور %',0],['max','الحد الآمن % من خلطة المادة الجافة (اختياري)','']];
/* إضافة/تعديل/حذف مادة علفية خاصة (محفوظة مع إعدادات التطبيق) */
export function openFeedItem(idx=-1){document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
 const L=customItems(),cur=idx>=0?L[idx]:null,v=k=>{const m={dm:2,cp:3,rdp:4,tdn:5,ndf:6,adf:7,ca:8,p:9,max:10};if(!cur)return FLD.find(x=>x[0]===k)[2];return cur[m[k]]==null?'':cur[m[k]]};
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('plus',22)} ${cur?'تعديل مادة':'مادة علفية جديدة'}</h3>
 <small>اكتب القيم من بطاقة المنتج أو التحليل المخبري. كلها % من المادة الجافة ما عدا «مادة جافة %». المادة بتنحفظ مع إعدادات التطبيق وبتظهر بالحاسبة وبتقييم الوجبة.</small>
 <div class="fg"><label class="f full"><span>اسم المادة</span><input id="fn" name="fname" required value="${esc(cur?cur[0]:'')}"></label>
 <label class="f"><span>المجموعة</span><input id="fg" name="fgroup" list="fgl" required value="${esc(cur?cur[1]:'موادي')}"><datalist id="fgl">${libGroups().map(g=>`<option value="${esc(g)}">`).join('')}</datalist></label>
 ${FLD.map(([k,l])=>`<label class="f"><span>${l}</span><input id="f_${k}" name="f${k}" type="number" inputmode="decimal" step="any" min="0" ${k==='max'?'':'required'} value="${esc(v(k))}"></label>`).join('')}
 <label class="f full"><span>ملاحظة</span><input id="fnote" name="fnote" value="${esc(cur?cur[11]:'')}"></label></div>
 <div class="acts"><button class="btn gold" id="fsv" value="ok">حفظ</button>${cur?'<button class="btn red" id="fdel" type="button">حذف</button>':''}<button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div>
 ${!cur&&L.length?`<h3 style="margin-top:12px">موادي</h3>${L.map((x,i)=>`<div class="row"><div class="main"><b>${esc(x[0])}</b> <small>${esc(x[1])}</small></div><button type="button" class="btn ghost fed" data-i="${i}">تعديل</button></div>`).join('')}`:''}</form>`;
 const d=dlg();showDlg();
 d.querySelectorAll('.fed').forEach(b=>b.onclick=()=>openFeedItem(+b.dataset.i));
 const fd=$('#fdel',d);if(fd)fd.onclick=async()=>{if(!confirm('حذف هالمادة؟ (بتنشال من الخلطة الحالية كمان)'))return;const n=L[idx][0];await setSet('feedCustom',L.filter((_,i)=>i!==idx));load();ROWS=ROWS.filter(r=>r.name!==n);save();d.close();toast('تم الحذف');calcView()};
 $('#fsv',d).onclick=async e=>{const f=d.querySelector('form');if(!f.reportValidity())return;e.preventDefault();
  const name=$('#fn',d).value.trim(),g=$('#fg',d).value.trim(),n=k=>$('#f_'+k,d).value===''?null:num($('#f_'+k,d).value);
  if(!name||!g)return toast('اكتب الاسم والمجموعة');
  if(lib().some(x=>x[0]===name&&!(cur&&cur[0]===name)))return toast('الاسم موجود مسبقاً بالمكتبة');
  for(const k of ['dm','cp','rdp','tdn','ndf','adf','ca','p'])if(n(k)<0||n(k)>100)return toast('القيم لازم بين 0 و100: '+k);
  if(!(n('dm')>0))return toast('المادة الجافة لازم أكبر من صفر');
  const row=[name,g,n('dm'),n('cp'),n('rdp'),n('tdn'),n('ndf'),n('adf'),n('ca'),n('p'),n('max'),$('#fnote',d).value.trim()],N=L.slice();
  if(cur){N[idx]=row;load().forEach(r=>{if(r.name===cur[0])r.name=name})}else N.push(row);
  await setSet('feedCustom',N);save();d.close();toast('تم الحفظ');calcView()}}
