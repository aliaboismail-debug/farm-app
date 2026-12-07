/* حاسبة الخلطات: اختار مواد من المكتبة واكتب الكميات (كغ للدفعة) وبيطلع التحليل الغذائي والتحذيرات */
import {analyze,libGroups} from '../domain/mixcalc.js';
import {FEEDLIB} from '../domain/feedlib.js';
import {esc,num} from '../domain/format.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const KEY='farm-calc-rows';
let ROWS=null;
const load=()=>{if(ROWS)return ROWS;try{ROWS=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{ROWS=[]}if(!Array.isArray(ROWS))ROWS=[];return ROWS};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ROWS))}catch{/* بدون تخزين */}};
const f1=(v,d=1)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
const opts=()=>libGroups().map(g=>`<optgroup label="${esc(g)}">${FEEDLIB.filter(x=>x[1]===g).map(x=>`<option value="${esc(x[0])}">${esc(x[0])}</option>`).join('')}</optgroup>`).join('');
export const calcRows=()=>load();
export function calcView(){
 const R=load(),A=analyze(R),pr=n=>A.rows.find(r=>r.name===n);
 $('#view').innerHTML=`<h2 class="ph">${ic('flask',26)}حاسبة الخلطات</h2>
 <div class="note">اختار المواد من المكتبة واكتب الكمية بالكيلو للدفعة كلها. التحليل بيعتمد قيم المكتبة (متوسطات مرجعية). الأدق تحليل مخبري أو بطاقة المنتج. لا يغني عن أخصائي تغذية.</div>
 <div class="card"><div class="fg"><label class="f"><span>المادة</span><select id="cn" name="calcname"><option value="">— اختر مادة —</option>${opts()}</select></label>
 <label class="f"><span>الكمية (كغ بالدفعة)</span><input id="ck" name="calckg" type="number" inputmode="decimal" min="0" step="any"></label>
 <label class="f"><span>سعر الكغ $ (اختياري)</span><input id="cpr" name="calcprice" type="number" inputmode="decimal" min="0" step="any"></label></div>
 <button class="btn gold" id="cadd" type="button">${ic('plus',18)} إضافة للخلطة</button></div>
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
 document.querySelectorAll('.ce').forEach(i=>i.onchange=()=>{const r=load()[+i.dataset.i];if(r){r[i.dataset.f]=i.value===''?'':num(i.value);save();calcView()}});
 document.querySelectorAll('.cdel').forEach(b=>b.onclick=()=>{load().splice(+b.dataset.i,1);save();calcView()});
 const c=$('#cclr');if(c)c.onclick=()=>{ROWS=[];save();calcView()}}

