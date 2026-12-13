/* البريمكس: اقتراح (من الشيت) + فحص بريمكسك + مكتبة المكونات مع إضافة مكوّن جديد */
import {suggest,checkPremix,pxLib,customPx,NUTR,LEVELS} from '../domain/premix.js';
import {setSet} from '../data/db.js';
import {esc,num} from '../domain/format.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {selectSearch} from '../ui/selsearch.js';
import {currentNeeds} from './needs.js';
const KEY='farm-px';
let ST=null;
const load=()=>{if(ST)return ST;try{ST=JSON.parse(localStorage.getItem(KEY)||'null')}catch{ST=null}if(!ST||typeof ST!=='object')ST={level:2,pct:5,dose:'',rows:[]};if(!Array.isArray(ST.rows))ST.rows=[];return ST};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch{/* بدون تخزين */}};
const f=(v,d=1)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
const pill=c=>`<span class="pill ${c==='ok'?'cash':c==='bad'?'late':c==='warn'?'soon':'sold'}">${c==='ok'?'✔':c==='bad'?'✖':c==='warn'?'⚠':'•'}</span>`;
export function premixView(){
 const s=load(),{N,A,M,p}=currentNeeds(),lv=s.level,sg=N&&M?suggest(N,A,p.rough,M.conc,lv,s.pct,p.climate==='حار'):null,ck=N?checkPremix(s.rows,s.dose,N.dmi,lv):null;
 const groups=[...new Set(pxLib().map(x=>x[1]))];
 $('#view').innerHTML=`<h2 class="ph">${ic('flask',26)}البريمكس</h2>
 <div class="note">إرشاد عام مبني على الشيت. البريمكس التجاري بيتبع بطاقتو، والمعادن النادرة (سيلينيوم، نحاس، يود، كوبالت) بالزيادة سامّة، فاستعمل منتج مرخص وراجع الطبيب البيطري. الاقتراح بيعتمد على العجل وخلطتك المختارين بصفحتي «احتياج العجل» و«حاسبة الخلطات».</div>
 <div class="card"><div class="fg"><label class="f"><span>نوعية البريمكس</span><select id="pxl" name="pxlevel">${LEVELS.map((l,i)=>`<option value="${i+1}" ${i+1===lv?'selected':''}>${l}</option>`).join('')}</select></label>
 <label class="f"><span>نسبة البريمكس بالخلطة المركزة %</span><input id="pxp" name="pxpct" type="number" inputmode="decimal" step="any" min="0.5" value="${esc(s.pct)}"></label></div>
 <small>وسط: أساسيات · جيد: + خميرة وماص سموم · ممتاز: + أحماض أمينية محمية ومضاد فطور بالحر.</small></div>
 <div class="card"><h3>1) بريمكس مقترح لخلطتك</h3>${sg?`<div class="tbw"><table class="tb"><thead><tr><th>المكوّن</th><th>كغ/طن خلطة</th><th>غ/رأس/يوم</th></tr></thead><tbody>${sg.rows.filter(r=>r.perTon>0).map(r=>`<tr><td><b>${esc(r.name)}</b><br><small>${esc(r.why)}</small></td><td>${f(r.perTon,2)}</td><td>${f(r.gHead,1)}</td></tr>`).join('')}<tr><td><b>المجموع</b></td><td><b>${f(sg.sum,2)}</b></td><td></td></tr></tbody></table></div>
 <p>يعني ${f(sg.sumPct,1)}% من الخلطة المركزة. الكالسيوم بخلطتك ${f(sg.curCa,2)}% (المطلوب ${f(sg.reqCa,2)}%)، والفوسفور ${f(sg.curP,2)}% (المطلوب ${f(sg.reqP,2)}%).</p>
 <h3>تركيب 100 كغ بريمكس جاهز (نسبته ${esc(s.pct)}% من الخلطة)</h3><div class="tbw"><table class="tb"><tbody>${sg.comp.filter(c=>c.per100>0).map(c=>`<tr><td>${esc(c.name)}</td><td>${f(c.per100,2)} كغ</td></tr>`).join('')}<tr><td><b>حامل (نخالة أو شعير مجروش)</b></td><td><b>${f(sg.carrier,2)} كغ</b></td></tr></tbody></table></div>${sg.carrier<0?'<div class="pill late" style="display:block;white-space:normal">المكونات أكتر من 100 كغ: ارفع نسبة البريمكس بالخلطة أو خفف المكونات</div>':''}`:'<p class="empty">اختار عجل بصفحة «احتياج العجل» وضيف مواد الخلطة بصفحة «حاسبة الخلطات» ليظهر الاقتراح.</p>'}</div>
 <div class="card"><h3>2) فحص بريمكسك مقابل احتياج العجل</h3>
 <div class="fg"><label class="f"><span>المكوّن</span><select id="pxn" name="pxname"><option value="">— اختر —</option>${groups.map(g=>`<optgroup label="${esc(g)}">${pxLib().filter(x=>x[1]===g).map(x=>`<option>${esc(x[0])}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <label class="f"><span>كغ بالدفعة</span><input id="pxk" name="pxkg" type="number" inputmode="decimal" step="any" min="0"></label>
 <label class="f"><span>الجرعة غ/رأس/يوم</span><input id="pxd" name="pxdose" type="number" inputmode="decimal" step="any" min="0" value="${esc(s.dose)}"></label></div>
 <button class="btn gold" id="pxa" type="button">${ic('plus',18)} إضافة للبريمكس</button>
 ${s.rows.length?`<div class="tbw"><table class="tb"><tbody>${s.rows.map((r,i)=>`<tr><td>${esc(r.name)}</td><td><input class="pxe" data-i="${i}" name="pxe${i}" type="number" inputmode="decimal" step="any" value="${esc(r.kg)}" style="width:80px"></td><td><button type="button" class="btn ghost pxdel" data-i="${i}">${ic('trash',16)}</button></td></tr>`).join('')}</tbody></table></div>`:''}
 ${ck?`<div class="tbw"><table class="tb"><thead><tr><th>العنصر</th><th>بالرأس/يوم</th><th>لكل كغ مادة جافة</th><th></th></tr></thead><tbody>${ck.out.map(o=>`<tr><td>${esc(o.l)}</td><td>${f(o.perHead,o.macro?2:o.vit?0:2)} ${o.macro?'غ':o.vit?'و.د':'ملغ'}</td><td>${f(o.perDM,o.macro?2:2)} ${o.macro?'%':o.vit?'و.د':'ملغ'}</td><td>${pill(o.st)} <small>${esc(o.msg)}</small></td></tr>`).join('')}</tbody></table></div>${ck.missing.length?`<div class="pill soon" style="display:block;white-space:normal;margin-top:6px">⚠ ما في مصدر لـ: ${esc(ck.missing.join('، '))}</div>`:''}`:(s.rows.length?'<p class="empty">اكتب الجرعة (غ/رأس/يوم) واختار عجل بصفحة «احتياج العجل» لتظهر النتيجة.</p>':'')}
 ${s.rows.length?`<button class="btn ghost" id="pxc" type="button">${ic('trash',18)} مسح البريمكس</button>`:''}</div>
 <div class="card"><h3>3) مكونات البريمكس</h3><button class="btn gold" id="pxnew" type="button">${ic('plus',18)} مكوّن جديد</button>
 ${customPx().length?`<h3 style="margin-top:10px">مكوناتي</h3>${customPx().map((x,i)=>`<div class="row"><div class="main"><b>${esc(x[0])}</b> <small>${esc(x[1])}</small></div><button type="button" class="btn ghost pxed" data-i="${i}">تعديل</button></div>`).join('')}`:''}
 <details style="margin-top:8px"><summary>مكونات المكتبة (${pxLib().length - customPx().length})</summary>${pxLib().slice(0,pxLib().length-customPx().length).map(x=>`<div class="meta"><b>${esc(x[0])}</b> — ${NUTR.filter(n=>x[2][n[0]]).map(n=>n[1]+' '+x[2][n[0]]+n[2]).join('، ')||'بدون عناصر محسوبة'}${x[3]?' · '+esc(x[3]):''}</div>`).join('')}</details></div>`;
 $('#pxl').onchange=e=>{load().level=+e.target.value;save();premixView()};
 $('#pxp').onchange=e=>{const v=num(e.target.value);load().pct=v>0?v:5;save();premixView()};
 $('#pxd').onchange=e=>{load().dose=e.target.value===''?'':num(e.target.value);save();premixView()};
 selectSearch($('#pxn'));
 $('#pxa').onclick=()=>{const n=$('#pxn').value,k=num($('#pxk').value);if(!n||!(k>0))return $('#pxn').focus();const e=load().rows.find(r=>r.name===n);if(e)e.kg=num(e.kg)+k;else load().rows.push({name:n,kg:k});save();premixView()};
 document.querySelectorAll('.pxe').forEach(i=>i.onchange=()=>{const r=load().rows[+i.dataset.i];if(r){r.kg=num(i.value);save();premixView()}});
 document.querySelectorAll('.pxdel').forEach(b=>b.onclick=()=>{load().rows.splice(+b.dataset.i,1);save();premixView()});
 const c=$('#pxc');if(c)c.onclick=()=>{load().rows=[];save();premixView()};
 $('#pxnew').onclick=()=>openPx();document.querySelectorAll('.pxed').forEach(b=>b.onclick=()=>openPx(+b.dataset.i))}
/* إضافة/تعديل/حذف مكوّن بريمكس خاص (محفوظ مع إعدادات التطبيق) */
export function openPx(idx=-1){document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
 const L=customPx(),cur=idx>=0?L[idx]:null,groups=[...new Set(pxLib().map(x=>x[1]))];
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('plus',22)} ${cur?'تعديل مكوّن':'مكوّن بريمكس جديد'}</h3>
 <small>اكتب فقط العناصر اللي بتحتويها المادة (من بطاقة المنتج). الوحدات: المعادن الكبرى والأحماض الأمينية % بالمادة، المعادن النادرة ملغ/كغ، الفيتامينات وحدة دولية/غرام.</small>
 <div class="fg"><label class="f full"><span>الاسم</span><input id="px_n" name="pxn" required value="${esc(cur?cur[0]:'')}"></label>
 <label class="f"><span>المجموعة</span><input id="px_g" name="pxg" list="pxgl" required value="${esc(cur?cur[1]:'مكوناتي')}"><datalist id="pxgl">${groups.map(g=>`<option value="${esc(g)}">`).join('')}</datalist></label>
 ${NUTR.map(([k,l,u])=>`<label class="f"><span>${l} (${u})</span><input id="px_${k}" name="px${k}" type="number" inputmode="decimal" step="any" min="0" value="${esc(cur&&cur[2][k]!==undefined?cur[2][k]:'')}"></label>`).join('')}
 <label class="f full"><span>ملاحظة (مثلاً اسم المنتج)</span><input id="px_note" name="pxnote" value="${esc(cur?cur[3]:'')}"></label></div>
 <div class="acts"><button class="btn gold" id="pxsv" type="button">حفظ</button>${cur?'<button class="btn red" id="pxdl" type="button">حذف</button>':''}<button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 const d=dlg();showDlg();
 const fd=$('#pxdl',d);if(fd)fd.onclick=async()=>{if(!confirm('حذف هالمكوّن؟'))return;const n=L[idx][0];await setSet('premixCustom',L.filter((_,i)=>i!==idx));load().rows=load().rows.filter(r=>r.name!==n);save();d.close();toast('تم الحذف');premixView()};
 $('#pxsv',d).onclick=async()=>{const name=$('#px_n',d).value.trim(),g=$('#px_g',d).value.trim();if(!name||!g)return toast('اكتب الاسم والمجموعة');
  if(pxLib().some(x=>x[0]===name&&!(cur&&cur[0]===name)))return toast('الاسم موجود مسبقاً');
  const m={};for(const [k] of NUTR){const v=$('#px_'+k,d).value;if(v!==''){const n=num(v);if(!(n>=0))return toast('قيمة غير صالحة');if(['ca','p','mg','na','cl','s','k','lys','met'].includes(k)&&n>100)return toast('النسبة المئوية لازم ≤ 100');m[k]=n}}
  const row=[name,g,m,$('#px_note',d).value.trim()],N=L.slice();if(cur){N[idx]=row;load().rows.forEach(r=>{if(r.name===cur[0])r.name=name})}else N.push(row);
  await setSet('premixCustom',N);save();d.close();toast('تم الحفظ');premixView()}}
