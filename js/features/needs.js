/* احتياج العجل: اختار عجل (أو اكتب سلالة ووزن) وبيطلع احتياجو اليومي ووجبتو، وتقييم وجبتك من حاسبة الخلطات */
import {BREED_NAMES,CLIMATES,matchBreed,meal,needs} from '../domain/needs.js';
import {analyze,libGroups} from '../domain/mixcalc.js';
import {FEEDLIB} from '../domain/feedlib.js';
import {isSold,lastW} from '../domain/animals.js';
import {esc,num} from '../domain/format.js';
import {D} from '../state.js';
import {$} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {calcRows} from './calc.js';
const KEY='farm-needs-in';
let P=null;
const load=()=>{if(P)return P;try{P=JSON.parse(localStorage.getItem(KEY)||'null')}catch{P=null}if(!P||typeof P!=='object')P={tag:'',breed:'هولشتاين / فريزيان',weight:'',gain:'',head:1,climate:'معتدل',rough:'تبن قمح',conc:'',rgh:''};return P};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch{/* بدون تخزين */}};
const f=(v,d=1)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
const row=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`;
const pills=L=>L.map(([c,t])=>`<div class="pill ${c==='ok'?'cash':c==='bad'?'late':'soon'}" style="display:block;margin:4px 0;white-space:normal">${c==='ok'?'✔':c==='bad'?'✖':'⚠'} ${esc(t)}</div>`).join('');
export function needsView(){
 const p=load(),An=D.animals.filter(a=>!isSold(a)),sel=An.find(a=>a.tag===p.tag);
 const w=sel?(lastW(sel)||{}).w:p.weight,br=sel?(matchBreed(sel.breed)||p.breed):p.breed;
 const N=needs({breed:br,weight:w,gain:p.gain,head:p.head,climate:p.climate});
 const A=analyze(calcRows()),M=N?meal(N,A,p.rough,p.conc,p.rgh):null;
 const rg=[...libGroups().filter(g=>g==='خشن جاف'||g==='أخضر وسيلاج')];
 $('#view').innerHTML=`<h2 class="ph">${ic('scale',26)}احتياج العجل</h2>
 <div class="note">الاحتياج محسوب بمعادلات NASEM/NRC لأبقار اللحم (نفس شيت المزرعة). أرقام إرشادية بتتغير حسب السلالة والعلف، وبتقدر تعدّل الزيادة المطلوبة.</div>
 <div class="card"><div class="fg">
 <label class="f"><span>العجل</span><select id="nt" name="needtag"><option value="">— يدوي —</option>${An.map(a=>`<option value="${esc(a.tag)}" ${a.tag===p.tag?'selected':''}>${esc(a.tag)}${(lastW(a)||{}).w?' ('+(lastW(a)).w+' كغ)':''}</option>`).join('')}</select></label>
 <label class="f"><span>السلالة</span><select id="nb" name="needbreed" ${sel&&matchBreed(sel.breed)?'disabled':''}>${BREED_NAMES.map(b=>`<option ${b===br?'selected':''}>${esc(b)}</option>`).join('')}</select></label>
 <label class="f"><span>الوزن (كغ)</span><input id="nw" name="needw" type="number" inputmode="decimal" step="any" value="${esc(w||'')}" ${sel&&w?'disabled':''}></label>
 <label class="f"><span>عدد الرؤوس</span><input id="nh" name="needh" type="number" inputmode="numeric" min="1" value="${esc(p.head)}"></label>
 <label class="f"><span>هدف الزيادة كغ/يوم (اختياري)</span><input id="ng" name="needg" type="number" inputmode="decimal" step="any" value="${esc(p.gain)}"></label>
 <label class="f"><span>الجو</span><select id="nc" name="needc">${CLIMATES.map(c=>`<option ${c===p.climate?'selected':''}>${c}</option>`).join('')}</select></label></div></div>
 ${N?`<div class="card"><h3>الاحتياج اليومي لرأس (${esc(N.stage)})</h3><div class="tbw"><table class="tb"><tbody>
 ${row('وزن البقرة البالغة للسلالة',f(N.adult,0)+' كغ')}${row('الزيادة المعتمدة',f(N.gain,2)+' كغ/يوم')}
 ${row('المادة الجافة',f(N.dmi,2)+' كغ ('+f(N.dmiPct,1)+'% من الوزن)')}${row('الطاقة TDN',f(N.tdn,1)+'% من المادة الجافة')}
 ${row('ME / NEm / NEg',f(N.me,2)+' / '+f(N.nem,2)+' / '+f(N.neg,2)+' م.ك/كغ')}${row('البروتين الخام',f(N.cpg,0)+' غ ('+f(N.cp,1)+'% من المادة الجافة)')}
 ${row('RDP / RUP',f(N.rdp,0)+' / '+f(N.rup,0)+' غ')}${row('كالسيوم / فوسفور',f(N.ca,2)+'% / '+f(N.ph,2)+'%')}
 ${row('ألياف NDF',N.ndfMin+'% إلى '+N.ndfMax+'%')}${row('المركز من المادة الجافة',f(N.conc*100,0)+'% (المعتاد بالمرحلة '+f(N.concRange[0]*100,0)+'% إلى '+f(N.concRange[1]*100,0)+'%)')}
 ${row('ماء الشرب',f(N.water,1)+' لتر/يوم')}</tbody></table></div></div>
 <div class="card"><h3>تقسيم الوجبة (كما هي، قبل التجفيف)</h3><div class="tbw"><table class="tb"><tbody>
 ${row('مركز',f(N.concKg,2)+' كغ')}${row('خشن جاف (تبن/دريس)',f(N.roughKg,2)+' كغ')}${row('أو بدل الخشن: أخضر',f(N.greenKg,1)+' كغ')}
 ${row('شوندر علفي (أقصى حد)',f(N.beetKg,1)+' كغ')}${row('بطاطا (أقصى حد)',f(N.potatoKg,1)+' كغ')}</tbody></table></div>
 <h3 style="margin-top:10px">الإضافات (لرأس باليوم)</h3><div class="tbw"><table class="tb"><tbody>
 ${row('خميرة',esc(N.yeastTxt))}${row('مولاس',f(N.molasses[0],1)+' إلى '+f(N.molasses[1],1)+' كغ')}${row('ملح',f(N.salt,0)+' غ')}
 ${row('بيكربونات',N.bicarb===null?'غير لازم':f(N.bicarb,0)+' غ')}${row('مخلوط معادن وفيتامينات',f(N.premix,0)+' غ')}</tbody></table></div>
 ${N.head>1?`<h3 style="margin-top:10px">للمجموعة (${N.head} رأس)</h3><div class="tbw"><table class="tb"><tbody>${row('مركز لليوم',f(N.group.conc,1)+' كغ')}${row('خشن لليوم',f(N.group.rough,1)+' كغ')}${row('ماء لليوم',f(N.group.water,0)+' لتر')}${row('مركز للشهر',f(N.group.concMonth,0)+' كغ')}${row('خشن للشهر',f(N.group.roughMonth,0)+' كغ')}</tbody></table></div>`:''}</div>
 <div class="card"><h3>إرشادات المرحلة</h3><p>${esc(N.tips)}</p><p><b>السلامة:</b> ${esc(N.safety)}</p></div>
 <div class="card"><h3>تقييم وجبتك (من حاسبة الخلطات)</h3>
 ${A.rows.length?`<div class="fg"><label class="f"><span>الخشن</span><select id="nr" name="needrough">${rg.map(g=>`<optgroup label="${esc(g)}">${FEEDLIB.filter(x=>x[1]===g).map(x=>`<option ${x[0]===p.rough?'selected':''}>${esc(x[0])}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <label class="f"><span>كغ مركز/يوم (فاضي = محسوب: ${f(M?M.concCalc:0,2)})</span><input id="nk1" name="needk1" type="number" inputmode="decimal" step="any" value="${esc(p.conc)}"></label>
 <label class="f"><span>كغ خشن/يوم (فاضي = محسوب: ${f(M?M.roughCalc:0,2)})</span><input id="nk2" name="needk2" type="number" inputmode="decimal" step="any" value="${esc(p.rgh)}"></label></div>
 ${M?`<div class="tbw"><table class="tb"><tbody>${row('النسبة مركز : خشن',f(M.ratio*100,0)+'% : '+f((1-M.ratio)*100,0)+'%')}${row('المادة الجافة',f(M.dm,2)+' كغ (المطلوب '+f(N.dmi,2)+')')}${row('البروتين',f(M.cp,1)+'% ('+f(M.cpg,0)+' غ، المطلوب '+f(N.cpg,0)+' غ)')}${row('الطاقة TDN',f(M.tdn,1)+'% (المطلوب '+f(N.tdn,1)+'%)')}${row('NDF',f(M.ndf,1)+'%')}${row('كالسيوم / فوسفور',f(M.ca,2)+'% / '+f(M.p,2)+'%')}${row('الزيادة اليومية المتوقعة',f(M.adg,2)+' كغ (الهدف '+f(N.gain,2)+')')}</tbody></table></div>${pills(M.status)}`:''}`:'<p class="empty">ما في خلطة بحاسبة الخلطات. ضيف مواد الخلطة هناك وبيظهر التقييم هون.</p>'}</div>`:'<p class="empty">اختار عجل أو اكتب الوزن.</p>'}`;
 const ch=(id,fn)=>{const e=$(id);if(e)e.onchange=()=>{fn(e.value);save();needsView()}};
 ch('#nt',v=>{p.tag=v;if(v)p.weight=''});ch('#nb',v=>{p.breed=v});ch('#nw',v=>{p.weight=v});ch('#nh',v=>{p.head=Math.max(1,num(v)||1)});ch('#ng',v=>{p.gain=v===''?'':num(v)});ch('#nc',v=>{p.climate=v});ch('#nr',v=>{p.rough=v});ch('#nk1',v=>{p.conc=v===''?'':num(v)});ch('#nk2',v=>{p.rgh=v===''?'':num(v)})}
