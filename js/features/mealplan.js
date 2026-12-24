/* تبويب «حسب العجل»: نظام تغذية للعجول حسب الوزن + وجبات + تكلفة + تنبؤ كل 14 يوم */
import {calc,calcParams,lbl,plantKind,plantRows,plantCfg,intRows,intBasis,intGuide,regimeDefault,meals,partName,partPrice,costOf,plans,weightAt,activeCalf,isCalf,stages,dmPct,DM_DEFAULT,ROLE_NAMES,STEP_DAYS,SILAGE_FROM} from '../domain/rplan.js';
import {feedItems,feedOf} from '../domain/mixes.js';
import {isSold,lastW,byNo} from '../domain/animals.js';
import {D,S,V} from '../state.js';
import {setSet} from '../data/db.js';
import {syncPlan,stopPlan} from '../services/rplansync.js';
import {addDays,dayDiff,esc,fmtD,num,today,usd} from '../domain/format.js';
import {$,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {openBatch} from './mealbatch.js';
import {nav,render} from '../ui/shell.js';
const f=(v,d=2)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
let PV=null;
const defPlan=()=>{const it=feedItems();return{regime:regimeDefault(),conc:'',items:{straw:it.includes('تبن قمح')?'تبن قمح':'',silage:'',hay:''},system:'straw',meals:3,growth:1,over:{},active:false,start:today()}};
const calves=()=>D.animals.filter(a=>!isSold(a)&&!a.arch&&isCalf(a)).sort(byNo);
export const planOf=tag=>({...defPlan(),...(plans()[tag]?{regime:'norm',...plans()[tag]}:{})});
/* حساب كامل لحيوان وخطة بتاريخ d: بيرجّع {c,ml,cost,...} للعرض (بدون كتابة) */
export function planCalc(a,plan,d){const wa=weightAt(a,d,plan.growth),c=calc(wa.w,calcParams(plan,a,d));if(!c.ok)return{c,wa};const ml=meals(c,plan.meals).map(m=>({...m,usd:costOf(plan,m.parts,d)}));
 const warn=[];if(c.regime==='plant'){const lim=wa.w*0.011;ml.forEach(m=>{const cc=m.parts.filter(x=>x.role!=='straw').reduce((s,x)=>s+x.kg,0);if(cc>lim+1e-9)warn.push({i:m.i,cc,lim})})}
 return{c,wa,ml,dayUSD:costOf(plan,c.parts,d),warn}}
let TB={html:'',bind(){}};
export function planView(tb){
 if(tb)TB=tb;const tabs=TB.html;
 const L=calves(),host=$('#view');host.oninput=null;host.onchange=null;
 if(!PV||(PV.tag&&!L.some(a=>a.tag===PV.tag)))PV={tag:'',plan:null};
 const dl=`<datalist id="mpi">${[...new Set([...feedItems(),...D.mixes.map(m=>m.name)])].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
 const a=PV.tag?activeCalf(PV.tag):null,pl=a?(PV.plan||(PV.plan=planOf(a.tag))):null;
 let h=`<h2 class="ph">${ic('wheat',26)}الوجبات والتكلفة</h2>${tabs}${dl}<div class="card"><label class="f"><span>نظام التسمين (الافتراضي للعجول الجديدة)</span><select name="zreg"><option value="norm" ${regimeDefault()==='norm'?'selected':''}>تسمين عادي (نسب من الوزن حسب المرحلة)</option><option value="int" ${regimeDefault()==='int'?'selected':''}>تسمين مكثف (جدول كميات حسب الوزن)</option></select></label></div><div class="note">نظام تغذية العجول فقط: بتختار العجل، وبيجيب التطبيق آخر وزن ونوعو، وبيحسب الوجبات والتكلفة. البكيرات والبقر مو هون (البقر عندو «التوزيع» بصفحة الأعلاف).</div>
 <div class="card"><button class="btn gold" type="button" id="mbatch">${ic('wheat',18)} تعليف جماعي (عدة حيوانات دفعة وحدة، حسب الفئة)</button></div>
 <div class="card"><label class="f"><span>العجل</span><select name="rtag"><option value="">— اختر —</option>${L.map(x=>`<option ${x.tag===PV.tag?'selected':''}>${esc(x.tag)}</option>`).join('')}</select></label>${L.length?'':'<small>ما في عجول حالية (نوع «عجل») بالمزرعة.</small>'}</div>`;
 if(!a){host.innerHTML=h+'<div id="mpres"></div>';TB.bind();bind(null,null);return}
 const lw=lastW(a),t=today();
 h+=`<div class="card"><h3>إعدادات الخطة</h3><div class="fg">
  <label class="f"><span>الخلطة / العلف المركّز</span><input name="rc" list="mpi" value="${esc(pl.conc)}" autocomplete="off"></label>
  <label class="f"><span>نظام التسمين لهالعجل</span><select name="rr"><option value="norm" ${pl.regime!=='int'?'selected':''}>عادي</option><option value="int" ${pl.regime==='int'?'selected':''}>مكثف</option></select></label>
  ${pl.regime==='int'?'':`<label class="f"><span>نظام التغذية</span><select name="rs"><option value="straw" ${pl.system==='straw'?'selected':''}>التبن فقط (مركّز + تبن)</option><option value="silage" ${pl.system==='silage'?'selected':''}>السيلاج والدريس (من ${SILAGE_FROM} كغ)</option></select></label>`}
  <label class="f"><span>تبن القمح</span><input name="ri_straw" list="mpi" value="${esc(pl.items.straw)}" autocomplete="off"></label>
  ${pl.regime!=='int'&&pl.system==='silage'?`<label class="f"><span>السيلاج</span><input name="ri_silage" list="mpi" value="${esc(pl.items.silage)}" autocomplete="off"></label><label class="f"><span>الدريس</span><input name="ri_hay" list="mpi" value="${esc(pl.items.hay)}" autocomplete="off"></label>`:''}
  <label class="f"><span>عدد الوجبات</span><select name="rm">${[1,2,3,4,5].map(n=>`<option ${n===pl.meals?'selected':''}>${n}</option>`).join('')}</select></label>
  <label class="f"><span>النمو المتوقع (كغ/يوم)</span><input name="rg" type="number" inputmode="decimal" step="any" min="0" value="${esc(pl.growth)}"></label></div>
  <label class="chk"><input type="checkbox" name="rman" ${pl.manual?'checked':''}> تعديل يدوي (نسب وكميات)</label><div id="rmanb"></div></div>
 <div id="mpres"></div>
 <div class="acts"><button class="btn gold" type="button" id="rgo">${ic('save',18)} ${pl.active?'تحديث الخطة':'فعّل الخطة (كتابة سجلات التوزيع)'}</button>${pl.active?`<button class="btn red" type="button" id="rstop">إيقاف الخطة</button>`:''}</div>
 <details class="dsec"><summary><span>${plantKind(pl.conc)?'جدول علف النبات (قابل للتعديل)':pl.regime==='int'?'جدول التسمين المكثف (قابل للتعديل)':'جدول المراحل ونسب الجفاف (قابل للتعديل)'}</span></summary><div id="rstg"></div></details>
 <div class="note">احتياطات: زيادة المركّز تدريجياً خلال 10–14 يوم مو دفعة وحدة · قسّم المركّز على وجبتين أو أكتر · ماء نظيف دايماً · تبن غير ناعم · إذا قلّ الاستهلاك أو ظهر انتفاخ أو إسهال أوقف الزيادة واطلب الطبيب البيطري. الأرقام تقدير أولي بدون تحليل علف.</div>`;
 host.innerHTML=h;TB.bind();bind(a,pl)}
function bind(a,pl){
 const host=$('#view'),V=n=>host.querySelector('[name='+n+']'),res=$('#mpres');
 const mb=$('#mbatch');if(mb)mb.onclick=()=>openBatch(()=>{PV.plan=null;planView()});
 const selT=host.querySelector('[name=rtag]');if(selT)selT.onchange=()=>{PV={tag:selT.value,plan:null};planView()};
 const zr=host.querySelector('[name=zreg]');if(zr)zr.onchange=async()=>{await setSet('rregime',zr.value);if(PV.plan&&!PV.plan.active){PV.plan.regime=zr.value;PV.plan.over={}}planView()};
 if(!a)return;
 const isPl=()=>!!plantKind(pl.conc);
 const man=()=>{const b=$('#rmanb');if(!pl.manual){b.innerHTML='';return}const r=planCalc(a,pl,today());const ov=pl.over||{};
  b.innerHTML=`<div class="fg">${pl.regime==='int'||isPl()?'':`<label class="f"><span>% علف من الوزن (مادة جافة)</span><input name="oi" type="number" step="any" min="0" value="${esc(ov.intake||'')}" placeholder="${r.c&&r.c.ok?f(r.c.stage.dm,2):''}"></label>`}${pl.regime!=='int'&&!isPl()&&pl.system==='straw'?`<label class="f"><span>% المركّز من العلف</span><input name="oc" type="number" step="any" min="0" max="100" value="${esc(ov.conc||'')}" placeholder="${r.c&&r.c.ok?r.c.stage.conc:''}"></label>`:''}
  ${(r.c&&r.c.ok?r.c.parts:[]).map(x=>`<label class="f"><span>كغ طازج: ${lbl(x)}</span><input name="ok_${x.role}" type="number" step="any" min="0" value="${esc((ov.kg||{})[x.role]||'')}" placeholder="${f(x.auto)}"></label>`).join('')}</div><small>اترك الخانة فاضية لتبقى محسوبة تلقائياً. إذا حطيت كمية يدوية بتثبت (ما بتزيد تلقائياً مع الوزن).</small>`};
 const rd=()=>{pl.conc=V('rc').value.trim();pl.regime=V('rr').value==='int'?'int':'norm';pl.system=pl.regime==='int'||!V('rs')?'straw':V('rs').value;pl.items.straw=V('ri_straw').value.trim();if(V('ri_silage'))pl.items.silage=V('ri_silage').value.trim();if(V('ri_hay'))pl.items.hay=V('ri_hay').value.trim();pl.meals=Number(V('rm').value);pl.growth=num(V('rg').value);pl.manual=V('rman').checked;
  if(pl.manual){const o={},oi=V('oi'),oc=V('oc');if(oi&&num(oi.value)>0)o.intake=num(oi.value);if(oc&&num(oc.value)>0)o.conc=num(oc.value);const kg={};['conc','conc2','straw','silage','hay'].forEach(r=>{const e=V('ok_'+r);if(e&&num(e.value)>0)kg[r]=num(e.value)});if(Object.keys(kg).length)o.kg=kg;pl.over=o}else pl.over={}};
 const out=()=>{const t=today(),r=planCalc(a,pl,t),lw=lastW(a);let h='';
  if(!lw)return res.innerHTML='<div class="note red">ما في وزن مسجّل لهالعجل. سجّل وزن بصفحة الأوزان.</div>';
  const staleD=dayDiff(lw.date,t),exp=r.wa.step>0;
  h+=`<div class="card"><h3>${esc(a.tag)}</h3><div class="sum"><div>آخر وزن مسجّل: <b>${f(lw.w,1)} كغ</b> (${fmtD(lw.date)})</div>${exp?`<div>الوزن المتوقع اليوم: <b>${f(r.wa.w,1)} كغ</b> (${r.wa.step} خطوة × ${STEP_DAYS} يوم)</div>`:''}</div></div>`;
  if(!r.c.ok)return res.innerHTML=h+`<div class="note red">${ic('alert',16)} ${esc(r.c.reason)}</div>`;
  const c=r.c,miss=c.parts.filter(x=>!partName(pl,x.role)||!partPrice(pl,x.role,t)).map(x=>lbl(x));
  h+=`<div class="card"><h3>الحساب</h3><div class="sum"><div>${c.regime==='plant'?'نظام علف النبات: من '+c.stage.from+' كغ · العلف اليومي كما يُقدَّم <b>'+f(c.intake,2)+'%</b> من الوزن':(c.regime==='int'?'تسمين مكثف':'المرحلة')+': من '+c.stage.from+' كغ · العلف اليومي <b>'+f(c.intake,2)+'%</b> من الوزن = <b>'+f(c.dmTot,2)+' كغ مادة جافة</b>'+(c.regime==='int'?' · التبن '+f(100-c.stage.conc,1)+'% من المادة الجافة':'')}</div>${c.regime==='int'?(()=>{const g=intGuide(r.wa.w);return`<div>بروتين العليقة الكلية المستهدف: <b>${g.cp}</b> · الطاقة: ${g.me} · الألياف: ${g.fibre}</div>`})():''}<div>العلف الطازج اليومي: <b>${f(c.kg,2)} كغ</b> · تكلفة اليوم: <b>${usd(r.dayUSD)}</b></div></div>${c.note?`<div class="note">${esc(c.note)}</div>`:''}${miss.length?`<div class="note red">${ic('alert',16)} سعر/اسم غير مسجّل لـ: ${miss.join('، ')} (اختر المادة من مكتبة الأعلاف). التكلفة بتحسب بدونها.</div>`:''}
  <div class="tbw"><table class="tb"><thead><tr><th>الوجبة</th><th>المواد (كغ — سعر)</th><th>سعر الوجبة</th></tr></thead><tbody>${r.ml.map(m=>`<tr><td>${['الأولى','الثانية','الثالثة','الرابعة','الخامسة'][m.i]}<br><small>${m.time} · ${f(m.pct,1)}%</small></td><td>${m.parts.map(x=>`${lbl(x)}: <b>${f(x.kg,2)}</b> — ${usd(x.kg*partPrice(pl,x.role,t))}`).join('<br>')}</td><td><b>${usd(m.usd)}</b></td></tr>`).join('')}</tbody></table></div>${(r.warn||[]).map(w=>`<div class="note red">${ic('alert',16)} الوجبة ${['الأولى','الثانية','الثالثة','الرابعة','الخامسة'][w.i]}: المركّز ${f(w.cc,2)} كغ أكبر من الحد المقترح (1.1% من الوزن = ${f(w.lim,2)} كغ). زِد عدد الوجبات.`+'</div>').join('')}</div>`;
  const nextD=addDays(r.wa.stepDate,STEP_DAYS),nr=planCalc(a,pl,nextD),fd=feedOf(a),days=a.buyDate?dayDiff(a.buyDate,isSold(a)?a.saleDate:t):0;
  h+=`<div class="card"><h3>الزيادة القادمة</h3>${nr.c&&nr.c.ok&&!c.parts.some(x=>x.manual)?`<div class="sum"><div>بتاريخ <b>${fmtD(nextD)}</b>: وزن متوقع <b>${f(nr.wa.w,1)} كغ</b> ← علف يومي <b>${f(nr.c.kg,2)} كغ</b> (${nr.c.kg>=c.kg?'+':''}${f(nr.c.kg-c.kg,2)})</div></div><small>إذا دخلت وزن فعلي جديد بصفحة الأوزان بيعتمدو التطبيق وبيبلّش 14 يوم من جديد.</small>`:'<small>ما في زيادة تلقائية (كمية يدوية مثبّتة أو خارج نطاق النظام).</small>'}</div>
  <div class="card"><h3>العداد التراكمي</h3><div class="sum"><div>من دخول المزرعة ${a.buyDate?fmtD(a.buyDate):''} لحد ${isSold(a)?'البيع':'اليوم'} (${days} يوم)</div><div>العلف المستهلك (من سجلات التوزيع): <b>${f(fd.kg,1)} كغ</b> · التكلفة: <b>${usd(fd.usd)}</b></div></div></div>`;
  const lg=D.rations.filter(x=>x.tag===a.tag&&x.auto).sort((x,y)=>(y.date||'').localeCompare(x.date||'')).slice(0,8);
  if(lg.length)h+=`<div class="card"><h3>سجل زيادات العلف</h3>${lg.map(x=>`<div class="it">${fmtD(x.date)} · ${num(x.kgPerDay)>0?'<b>'+f(num(x.kgPerDay),2)+' كغ/يوم</b>':'<b>توقف</b>'}${x.parts?' ('+x.parts.map(p=>esc(p.mix)+' '+p.kg).join(' + ')+')':''}</div>`).join('')}</div>`;
  res.innerHTML=h};
 const stgI=()=>{const t=intRows(),dm=dmPct(),fed=intBasis()==='fed';$('#rstg').innerHTML=`<div class="note">كميات الدليل (الحد الأعلى لكل مرحلة)، كغ للرأس باليوم. بين وزنين بنحسب تدريجياً.</div><label class="f"><span>الكميات بالجدول</span><select name="zb"><option value="dm" ${fed?'':'selected'}>مادة جافة</option><option value="fed" ${fed?'selected':''}>كما تُقدَّم (طازج)</option></select></label><div class="tbw"><table class="tb"><thead><tr><th>من وزن (كغ)</th><th>مركّز كغ</th><th>تبن قمح كغ</th></tr></thead><tbody>${t.map((s,i)=>`<tr><td><input name="zw${i}" type="number" step="any" value="${s.w}" style="width:70px"></td><td><input name="zc${i}" type="number" step="any" value="${s.c}" style="width:70px"></td><td><input name="zs${i}" type="number" step="any" value="${s.s}" style="width:70px"></td></tr>`).join('')}</tbody></table></div><div class="fg">${['conc','straw'].map(r=>`<label class="f"><span>% مادة جافة: ${ROLE_NAMES[r]}</span><input name="sm_${r}" type="number" step="any" value="${dm[r]}"></label>`).join('')}</div><div class="acts"><button class="btn ghost" type="button" id="rsv">حفظ</button><button class="btn ghost" type="button" id="rrs">رجوع للافتراضي</button></div>`;
  $('#rsv').onclick=async()=>{await setSet('rint',t.map((_,i)=>({w:num(V('zw'+i).value),c:num(V('zc'+i).value),s:num(V('zs'+i).value)})));await setSet('rintBasis',V('zb').value);await setSet('rdm',{...dmPct(),...Object.fromEntries(['conc','straw'].map(r=>[r,num(V('sm_'+r).value)||DM_DEFAULT[r]]))});toast('انحفظ');out()};
  $('#rrs').onclick=async()=>{await setSet('rint',null);await setSet('rintBasis',null);toast('رجعت للافتراضي');stgI();out()}};
 const stgP=()=>{const t=plantRows(),cf=plantCfg();$('#rstg').innerHTML=`<div class="note">نظام علف النبات (19% ثم 15–16%): كميات الدليل كما تُقدَّم (طازج) كغ للرأس باليوم، الحد الأعلى لكل مرحلة. بين وزنين بنحسب تدريجياً.</div><div class="tbw"><table class="tb"><thead><tr><th>من وزن (كغ)</th><th>مركّز كغ</th><th>تبن قمح كغ</th></tr></thead><tbody>${t.map((s,i)=>`<tr><td><input name="qw${i}" type="number" step="any" value="${s.w}" style="width:70px"></td><td><input name="qc${i}" type="number" step="any" value="${s.c}" style="width:70px"></td><td><input name="qs${i}" type="number" step="any" value="${s.s}" style="width:70px"></td></tr>`).join('')}</tbody></table></div><div class="fg"><label class="f"><span>وزن الانتقال لعلف 15–16 (كغ)</span><input name="qsw" type="number" step="any" value="${cf.switchW}"></label><label class="f"><span>مدة الخلط (يوم)</span><input name="qmd" type="number" step="any" value="${cf.mixDays}"></label><label class="f"><span>% علف 19 خلال الخلط</span><input name="qmp" type="number" step="any" value="${cf.mixPct}"></label></div><div class="acts"><button class="btn ghost" type="button" id="rsv">حفظ</button><button class="btn ghost" type="button" id="rrs">رجوع للافتراضي</button></div>`;
  $('#rsv').onclick=async()=>{await setSet('rplant',t.map((_,i)=>({w:num(V('qw'+i).value),c:num(V('qc'+i).value),s:num(V('qs'+i).value)})));await setSet('rplantCfg',{switchW:num(V('qsw').value)||300,mixDays:num(V('qmd').value)||14,mixPct:Math.min(100,Math.max(0,num(V('qmp').value)||50))});toast('انحفظ');out()};
  $('#rrs').onclick=async()=>{await setSet('rplant',null);await setSet('rplantCfg',null);toast('رجعت للافتراضي');stgP();out()}};
 const stg=()=>{const sm=host.querySelector('.dsec summary span');if(sm)sm.textContent=isPl()?'جدول علف النبات (قابل للتعديل)':pl.regime==='int'?'جدول التسمين المكثف (قابل للتعديل)':'جدول المراحل ونسب الجفاف (قابل للتعديل)';if(isPl())return stgP();if(pl.regime==='int')return stgI();const t=stages(),dm=dmPct();$('#rstg').innerHTML=`<div class="tbw"><table class="tb"><thead><tr><th>من وزن (كغ)</th><th>% علف جاف من الوزن</th><th>% مركّز (نظام التبن)</th></tr></thead><tbody>${t.map((s,i)=>`<tr><td><input name="sf${i}" type="number" step="any" value="${s.from}" style="width:70px"></td><td><input name="sd${i}" type="number" step="any" value="${s.dm}" style="width:70px"></td><td><input name="sc${i}" type="number" step="any" value="${s.conc}" style="width:70px"></td></tr>`).join('')}</tbody></table></div>
  <div class="fg">${['conc','straw','silage','hay'].map(r=>`<label class="f"><span>% مادة جافة: ${ROLE_NAMES[r]}</span><input name="sm_${r}" type="number" step="any" value="${dm[r]}"></label>`).join('')}</div><div class="acts"><button class="btn ghost" type="button" id="rsv">حفظ</button><button class="btn ghost" type="button" id="rrs">رجوع للافتراضي</button></div>`;
  $('#rsv').onclick=async()=>{await setSet('rstages',t.map((_,i)=>({from:num(V('sf'+i).value),dm:num(V('sd'+i).value),conc:num(V('sc'+i).value)})));await setSet('rdm',Object.fromEntries(['conc','straw','silage','hay'].map(r=>[r,num(V('sm_'+r).value)||DM_DEFAULT[r]])));toast('انحفظ');out()};
  $('#rrs').onclick=async()=>{await setSet('rstages',null);await setSet('rdm',null);toast('رجعت للافتراضي');stg();out()}};
 host.oninput=e=>{const n=e.target.name||'';if(/^(sf|sd|sc|sm_|zw|zc|zs|zb|zreg|q)/.test(n)||n==='rtag')return;rd();out();if(n==='rc')stg()};
 host.onchange=e=>{const n=e.target.name||'';if(n==='rr'){rd();pl.over={};planView()}else if(n==='rs'||n==='rman'){rd();man();out();if(n==='rs')planView()}else if(n==='rm'){rd();out()}};
 $('#rgo').onclick=async()=>{rd();if(!pl.conc)return toast('اختر العلف المركّز (الخلطة)',V('rc'));if(!partPrice(pl,'conc',today()))return toast('سعر «'+pl.conc+'» غير مسجّل: اعتمد الخلطة أو سجّل شراء العلف',V('rc'));
  const lw=lastW(a);if(!lw)return toast('سجّل وزن للعجل أول');const k=calc(weightAt(a,today(),pl.growth).w,calcParams(pl,a,today()));if(!k.ok)return toast(k.reason);
  pl.active=true;pl.start=pl.start||today();pl.tagOf=a.tag;const P={...plans(),[a.tag]:pl};await setSet('rplan',P);const w=await syncPlan(a.tag);toast(w.length?'انفعّلت الخطة وانكتب '+w.length+' سجل توزيع':'انحدّثت الخطة (ما في تغيير بالكميات)');PV.plan=null;planView()};
 if($('#rstop'))$('#rstop').onclick=async()=>{if(!confirm('بوقف خطة التغذية لـ'+a.tag+'؟ (بيكتب سجل توقف اليوم)'))return;await stopPlan(a.tag);toast('انوقفت الخطة');PV.plan=null;planView()};
 man();stg();out()}

/* من بطاقة العجل: افتح خطتو للتعديل */
export function editCalfPlan(tag){PV={tag,plan:null};V.mealsTab='plan';if(V.tab==='meals')render();else nav('meals')}
