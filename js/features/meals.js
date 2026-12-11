/* حاسبة الوجبات والتكلفة: مركّز + مالئات، عدد الوجبات 1–5، كمية وتكلفة كل وجبة واليوم والفترة */
import {planMeals,periodCost,SPLITS,TIMES,MEAL_NAMES} from '../domain/meals.js';
import {feedItems,itemPrice} from '../domain/mixes.js';
import {isSold} from '../domain/animals.js';
import {D,S} from '../state.js';
import {setSet,dbPut,dbAll} from '../data/db.js';
import {dayDiff,esc,num,today,usd} from '../domain/format.js';
import {$,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {planView} from './mealplan.js';
import {V} from '../state.js';
const ROUGH=['تبن قمح','سيلاج','دريس','تبن شعير','قصب'];
const f=(v,d=2)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
let P=null;
function load(){if(P)return P;const s=S.mealplan;P=s&&typeof s==='object'?s:{};P.conc=P.conc||{name:'',kg:'',price:''};P.rough=Array.isArray(P.rough)?P.rough:[{name:'تبن قمح',kg:'',price:''}];P.meals=P.meals||3;P.splits=P.splits||{};P.times=P.times||{};P.heads=P.heads||1;P.days=P.days||30;P.tag=P.tag||'';return P}
const save=()=>setSet('mealplan',P);
const items=()=>[{...P.conc,kind:'conc'},...P.rough.map(r=>({...r,kind:'rough'}))].filter(x=>String(x.name||'').trim()||num(x.kg)>0).map(x=>({...x,name:String(x.name||'').trim()||(x.kind==='conc'?'مركّز':'مالئ')}));
const auto=n=>{const p=n?itemPrice(n,today()):0;return p?Math.round(p*10000)/10000:''};
function freeView(tabs){
 const p=load(),sp=p.splits[p.meals]||SPLITS[p.meals],tm=p.times[p.meals]||TIMES[p.meals];
 const dl=`<datalist id="mfi">${[...new Set([...feedItems(),...D.mixes.map(m=>m.name),...ROUGH])].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
 const cur=D.animals.filter(a=>!isSold(a));
 $('#view').innerHTML=`<h2 class="ph">${ic('wheat',26)}الوجبات والتكلفة</h2>${tabs}${dl}
 <div class="note">اكتب كمية العلف للرأس باليوم وسعر الكغ، وبيقسمها التطبيق على الوجبات وبيحسب تكلفة الوجبة واليوم والفترة. سعر المادة بيجي لحاله من آخر تسجيل بصفحة الأعلاف (وبتقدر تعدّلو).</div>
 <div class="card"><h3>المركّز</h3><div class="fg"><label class="f"><span>الاسم</span><input name="mcn" list="mfi" value="${esc(p.conc.name)}" autocomplete="off"></label><label class="f"><span>كغ للرأس باليوم</span><input name="mck" type="number" inputmode="decimal" step="any" min="0" value="${esc(p.conc.kg)}"></label><label class="f"><span>سعر الكغ ($)</span><input name="mcp" type="number" inputmode="decimal" step="any" min="0" value="${esc(p.conc.price)}"></label></div></div>
 <div class="card"><h3>المالئات (تبن، سيلاج...)</h3>${p.rough.map((r,i)=>`<div class="fg" data-r="${i}"><label class="f"><span>الاسم</span><input name="mrn${i}" list="mfi" value="${esc(r.name)}" autocomplete="off"></label><label class="f"><span>كغ للرأس باليوم</span><input name="mrk${i}" type="number" inputmode="decimal" step="any" min="0" value="${esc(r.kg)}"></label><label class="f"><span>سعر الكغ ($)</span><input name="mrp${i}" type="number" inputmode="decimal" step="any" min="0" value="${esc(r.price)}"></label>${p.rough.length>1?`<button type="button" class="btn ghost sm" data-rx="${i}">${ic('trash',16)}</button>`:''}</div>`).join('')}
 <button type="button" class="btn ghost" id="mra">${ic('plus',18)} إضافة مادة مالئة</button></div>
 <div class="card"><h3>عدد الوجبات</h3><label class="f"><span>وجبات باليوم</span><select name="mn" id="mn">${[1,2,3,4,5].map(n=>`<option ${n===p.meals?'selected':''}>${n}</option>`).join('')}</select></label>
 <div class="tbw"><table class="tb"><thead><tr><th>الوجبة</th><th>النسبة %</th><th>الوقت</th></tr></thead><tbody>${sp.map((s,i)=>`<tr><td>${MEAL_NAMES[i]}</td><td><input name="msp${i}" type="number" inputmode="decimal" step="any" min="0" value="${s}" style="width:70px"></td><td><input name="mtm${i}" type="time" value="${tm[i]}"></td></tr>`).join('')}</tbody></table></div>
 <small>النسب والأوقات اقتراح متعارف عليه (مثلاً 3 وجبات 40/30/30)، وتقدر تغيّرها. قدّم المالئ قبل المركّز بكل وجبة.</small></div>
 <div class="card"><h3>الفترة</h3><div class="fg"><label class="f"><span>حيوان (اختياري)</span><select name="mt" id="mt"><option value="">— بدون —</option>${cur.map(a=>`<option ${a.tag===p.tag?'selected':''}>${esc(a.tag)}</option>`).join('')}</select></label><label class="f"><span>عدد الرؤوس</span><input name="mh" type="number" inputmode="numeric" min="1" value="${esc(p.heads)}"></label><label class="f"><span>عدد الأيام</span><input name="md" type="number" inputmode="numeric" min="0" value="${esc(p.days)}"></label></div>
 <small id="mdn"></small></div>
 <div id="mres"></div>
 <div class="acts"><button class="btn gold" id="mreg" type="button">${ic('save',18)} سجّلها كتوزيع علف للحيوان المختار (أو للكل)</button></div>`;
 const res=()=>{const pl=planMeals(items(),p.meals,sp.map(num),tm),pc=periodCost(pl,p.days,p.heads);
  $('#mres').innerHTML=`<div class="card"><h3>الوجبات</h3><div class="tbw"><table class="tb"><thead><tr><th>الوجبة</th><th>الوقت</th><th>التفاصيل (كغ للرأس)</th><th>التكلفة</th></tr></thead><tbody>${pl.rows.map(r=>`<tr><td>${MEAL_NAMES[r.i]} (${f(r.pct,1)}%)</td><td>${esc(r.time)}</td><td>${r.parts.map(x=>esc(x.name)+': <b>'+f(x.kg)+'</b>').join('<br>')}</td><td>${usd(r.usd)}</td></tr>`).join('')}</tbody></table></div>
  ${pl.warn.map(w=>`<div class="note red">${ic('alert',16)} ${esc(w)}</div>`).join('')}
  <div class="sum"><div>العلف اليومي للرأس: <b>${f(pl.dayKg)} كغ</b></div><div>تكلفة اليوم للرأس: <b>${usd(pl.dayUSD)}</b></div><div>تكلفة ${f(pc.days,0)} يوم لـ ${f(pc.heads,0)} رأس: <b>${usd(pc.usd)}</b> (${f(pc.kg,1)} كغ)</div></div>
  ${pc.items.length?`<div class="tbw"><table class="tb"><thead><tr><th>المادة</th><th>الكمية (كغ)</th><th>التكلفة</th></tr></thead><tbody>${pc.items.map(x=>`<tr><td>${esc(x.name)}</td><td>${f(x.kg,1)}</td><td>${usd(x.usd)}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`};
 const dayInfo=()=>{const a=D.animals.find(x=>x.tag===p.tag);const m=$('#mdn');if(!a||!a.buyDate){m.textContent='';return}const to=isSold(a)?a.saleDate:today();m.innerHTML='من الشراء '+a.buyDate+' لحد '+(isSold(a)?'البيع ':'اليوم ')+to+' = <b>'+dayDiff(a.buyDate,to)+' يوم</b> <button type="button" class="btn ghost sm" id="mdu">استخدمها</button>';$('#mdu').onclick=()=>{p.days=dayDiff(a.buyDate,to);p.heads=1;document.querySelector('[name=md]').value=p.days;document.querySelector('[name=mh]').value=1;save();res()}};
 const V=n=>document.querySelector('[name='+n+']');
 const rd=()=>{p.conc={name:V('mcn').value,kg:V('mck').value,price:V('mcp').value};p.rough=p.rough.map((_,i)=>({name:V('mrn'+i).value,kg:V('mrk'+i).value,price:V('mrp'+i).value}));p.heads=V('mh').value;p.days=V('md').value;
  p.splits[p.meals]=sp.map((_,i)=>num(V('msp'+i).value));p.times[p.meals]=tm.map((_,i)=>V('mtm'+i).value||TIMES[p.meals][i]);sp.splice(0,sp.length,...p.splits[p.meals]);tm.splice(0,tm.length,...p.times[p.meals]);save();res()};
 $('#view').oninput=e=>{const n=e.target.name||'';if(n==='mn'||n==='mt')return;rd()};
 $('#view').onchange=e=>{const n=e.target.name||'';
  if(n==='mcn'){const a=auto(e.target.value);if(a!==''){V('mcp').value=a}rd();return}
  if(/^mrn\d+$/.test(n)){const a=auto(e.target.value);if(a!==''){V('mrp'+n.slice(3)).value=a}rd();return}
  if(n==='mn'){rd();p.meals=Number(e.target.value);save();mealsView();return}
  if(n==='mt'){p.tag=e.target.value;save();dayInfo();return}};
 $('#mra').onclick=()=>{rd();p.rough.push({name:'',kg:'',price:''});save();mealsView()};
 document.querySelectorAll('[data-rx]').forEach(b=>b.onclick=()=>{rd();p.rough.splice(Number(b.dataset.rx),1);save();mealsView()});
 $('#mreg').onclick=async()=>{rd();const it=items().filter(x=>num(x.kg)>0);if(!it.length)return toast('اكتب كمية علف أول');const tag=p.tag||'الكل';
  if(!confirm('بسجّل '+it.length+' مادة كسجل توزيع واحد ل'+(p.tag?'«'+p.tag+'»':'كل الحيوانات')+' من اليوم؟'))return;
  const parts=it.map(x=>{const lib=itemPrice(x.name,today())>0;return{mix:x.name,kg:num(x.kg),...(lib?{}:(num(x.price)>0?{price:num(x.price)}:{}))}});
  await dbPut('rations',{date:today(),tag,mix:parts[0].mix,kgPerDay:Math.round(parts.reduce((s,x)=>s+x.kg,0)*100)/100,parts});
  D.rations=await dbAll('rations');toast('تم تسجيل التوزيع (صفحة الأعلاف ← توزيع)')};
 dayInfo();res()}

const tabsHtml=()=>`<div class="seg">${[['plan','حسب العجل'],['free','حاسبة حرة']].map(([k,l])=>`<button type="button" data-mt="${k}" class="${(V.mealsTab||'plan')===k?'on':''}">${l}</button>`).join('')}</div>`;
const bindTabs=()=>document.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{V.mealsTab=b.dataset.mt;mealsView()});
export function mealsView(){const tabs=tabsHtml(),t=V.mealsTab||'plan';
 if(t==='free'){freeView(tabs);bindTabs()}else planView({html:tabs,bind:bindTabs})}
