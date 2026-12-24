/* تعليف جماعي: اختار النظام وعدد من العجول دفعة وحدة، وكل عجل بيتوزّع علفو حسب وزنو */
import {calc,calcParams,lbl,plantKind,plantNames,weightAt,meals,costOf,partName,partPrice,plans,isCalf,regimeDefault,ROLE_NAMES,SILAGE_FROM} from '../domain/rplan.js';
import {feedItems} from '../domain/mixes.js';
import {isSold,lastW,byNo} from '../domain/animals.js';
import {stopPlan,syncPlan} from '../services/rplansync.js';
import {setSet} from '../data/db.js';
import {D} from '../state.js';
import {esc,num,today,usd} from '../domain/format.js';
import {purposeOf} from '../domain/gain.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const f=(v,d=2)=>(Math.round(v*10**d)/10**d).toLocaleString('en-US',{maximumFractionDigits:d});
const calves=()=>D.animals.filter(a=>!isSold(a)&&!a.arch&&isCalf(a)).sort(byNo);
const CATS=[['عجل تسمين','عجول التسمين'],['بكيرة تسمين','بكيرات التسمين'],['بكيرة تخشين','بكيرات التخشين والتلقيح'],['بقرة حليب','أبقار الحليب'],['ثور','الثيران']];
export function openBatch(done){
 const L=calves(),it=feedItems(),P=plans();
 let cat='';
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('wheat',20)} تعليف جماعي</h3>
 <div class="note">اختار فئة الحيوانات وعدد منها دفعة وحدة، والتطبيق بيحسب لكل حيوان علفو حسب وزنو ومرحلتو، وبيفعّل الخطة لكلهم، وبتنسجل تكلفتو على الحيوان وعلى المزرعة. وبتشوف وجبة كل حيوان ببطاقتو (QR).</div>
 <label class="f"><span>اختر فئة التعليف</span><select name="cat"><option value="">— اختر الفئة —</option>${CATS.map(([k,l])=>`<option value="${k}">${l} (${L.filter(a=>purposeOf(a)===k).length})</option>`).join('')}</select></label>
 <div class="note" id="mbwarn" hidden>نظام الأوزان مبني على نمو العجول (نسب مادة جافة ومركّز حسب الوزن). للأبقار والثيران راجع كمية كل حيوان بالجدول قبل التفعيل، وعدّل جدول المراحل من الإعدادات إذا لزم.</div>
 <datalist id="mbi">${[...new Set([...it,...D.mixes.map(m=>m.name)])].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
 <div class="fg">
 <label class="f"><span>نظام التسمين</span><select name="reg"><option value="norm">عادي (نسب من الوزن حسب المرحلة)</option><option value="int">مكثف (جدول كميات حسب الوزن)</option></select></label>
 <label class="f" id="mbsysw"><span>نظام التغذية</span><select name="sys"><option value="straw">التبن فقط (مركّز + تبن)</option><option value="silage">السيلاج والدريس (من ${SILAGE_FROM} كغ)</option></select></label>
 <label class="f"><span>الخلطة / العلف المركّز</span><input name="conc" list="mbi" autocomplete="off"></label>
 <label class="f"><span>تبن القمح</span><input name="straw" list="mbi" value="${it.includes('تبن قمح')?'تبن قمح':''}" autocomplete="off"></label>
 <label class="f mbsil"><span>السيلاج</span><input name="silage" list="mbi" autocomplete="off"></label>
 <label class="f mbsil"><span>الدريس</span><input name="hay" list="mbi" autocomplete="off"></label>
 <label class="f"><span>عدد الوجبات</span><select name="meals">${[1,2,3,4,5].map(n=>`<option ${n===3?'selected':''}>${n}</option>`).join('')}</select></label>
 <label class="f"><span>النمو المتوقع (كغ/يوم)</span><input name="growth" type="number" inputmode="decimal" step="any" min="0" value="1"></label></div>
 <div id="mbwrap" hidden><label class="lbl">الحيوانات <small id="mbc"></small></label>
 <div class="acts"><button class="btn ghost sm" type="button" id="mball">تحديد الكل</button><button class="btn ghost sm" type="button" id="mbnone">مسح</button></div>
 <div class="fg"><label class="f"><span>من وزن (كغ)</span><input name="wmin" type="number" inputmode="decimal" step="any" min="0"></label><label class="f"><span>إلى وزن (كغ)</span><input name="wmax" type="number" inputmode="decimal" step="any" min="0"></label></div>
 <div class="acts"><button class="btn ghost sm" type="button" id="mbrange">حدّد حسب الوزن</button></div>
 <div id="mbl" class="pickbox"></div></div>
 <div id="mbp"></div>
 <div class="acts"><button class="btn gold" type="button" id="mbgo">${ic('save',18)} فعّل الخطة للحيوانات المحددة</button><button class="btn red" type="button" id="mbstop">إيقاف الخطة للحيوانات المحددة</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 const form=$('form',dlg()),V=n=>form.querySelector('[name='+n+']');
 const chk=()=>[...form.querySelectorAll('.mbs')];
 const paintList=()=>{const C=L.filter(a=>purposeOf(a)===cat);$('#mbwrap',form).hidden=!cat;$('#mbwarn',form).hidden=!(cat==='بقرة حليب'||cat==='ثور');
  $('#mbl',form).innerHTML=C.length?C.map(a=>{const lw=lastW(a);return`<label class="chk pk"><input type="checkbox" class="mbs" value="${esc(a.tag)}"> <b>${esc(a.tag)}</b> <small>${lw?f(lw.w,0)+' كغ':'بدون وزن'}${P[a.tag]&&P[a.tag].active?' · عنده خطة':''}</small></label>`}).join(''):'<small>ما في حيوانات بهالفئة حالياً.</small>'};
 const params=()=>{const reg=V('reg').value==='int'?'int':'norm';return{regime:reg,system:reg==='int'?'straw':V('sys').value,conc:V('conc').value.trim(),items:{straw:V('straw').value.trim(),silage:V('silage').value.trim(),hay:V('hay').value.trim()},meals:Number(V('meals').value),growth:num(V('growth').value),over:{}}};
 const tags=()=>chk().filter(c=>c.checked).map(c=>c.value);
 const rows=()=>{const p=params(),t=today();return tags().map(tag=>{const a=L.find(x=>x.tag===tag);if(!lastW(a))return{tag,bad:'ما في وزن مسجّل'};const wa=weightAt(a,t,p.growth),c=calc(wa.w,calcParams({...p,over:{},start:t},a,t));if(!c.ok)return{tag,w:wa.w,bad:c.reason};return{tag,w:wa.w,c,ml:meals(c,p.meals),usd:costOf(p,c.parts,t)}})};
 const paint=()=>{const p=params();form.querySelectorAll('.mbsil').forEach(e=>e.style.display=p.system==='silage'?'':'none');$('#mbsysw',form).style.display=p.regime==='int'?'none':'';
  const R=rows();$('#mbc',form).textContent=R.length?'(المحدد: '+R.length+')':'';
  if(!R.length){$('#mbp',form).innerHTML='';return}
  $('#mbp',form).innerHTML=`<div class="tbw"><table class="tb"><thead><tr><th>الحيوان</th><th>الوزن</th><th>يومياً (كغ طازج)</th><th>تكلفة اليوم</th></tr></thead><tbody>${R.map(r=>r.bad?`<tr><td>${esc(r.tag)}</td><td colspan="3"><small class="red">${esc(r.bad)} — ما رح ينحسب</small></td></tr>`:`<tr><td>${esc(r.tag)}</td><td>${f(r.w,0)}</td><td>${r.c.parts.map(x=>lbl(x)+' <b>'+f(x.kg)+'</b>').join('<br>')}</td><td>${usd(r.usd)}</td></tr>`).join('')}</tbody></table></div><small>الوجبات بتنحسب حسب عدد الوجبات (${p.meals}). بتشوف تفاصيل كل وجبة ببطاقة العجل.</small>${plantKind(p.conc)&&!plantNames(p.conc)[R.some(r=>r.c&&r.c.parts.some(x=>x.role==='conc2'))?'b':'a']?'<div class="note red">علف النبات '+(R.some(r=>r.c&&r.c.parts.some(x=>x.role==='conc2'))?'15–16%':'19%')+' غير مسجّل بصفحة الأعلاف (شراء). سجّلو أول، وإلا تكلفتو ما بتنحسب.</div>':''}`};
 form.oninput=paint;form.onchange=paint;
 form.cat.onchange=()=>{cat=form.cat.value;paintList();paint()};
 $('#mball',form).onclick=()=>{chk().forEach(c=>c.checked=true);paint()};$('#mbnone',form).onclick=()=>{chk().forEach(c=>c.checked=false);paint()};
 $('#mbrange',form).onclick=()=>{const lo=num(V('wmin').value),hi=num(V('wmax').value)||Infinity;chk().forEach(c=>{const l=lastW(L.find(x=>x.tag===c.value));c.checked=!!l&&l.w>=lo&&l.w<=hi});paint()};
 $('#mbgo',form).onclick=async()=>{const p=params(),t=today(),R=rows().filter(r=>!r.bad);
  if(!cat)return toast('اختر فئة التعليف أول',form.cat);if(!tags().length)return toast('حدّد حيوان واحد على الأقل من القائمة',$('#mbl',form));
  if(!p.conc)return toast('اختر العلف المركّز (الخلطة)',V('conc'));if(!partPrice(p,'conc',t))return toast('سعر «'+p.conc+'» غير مسجّل: اعتمد الخلطة أو سجّل شراء العلف',V('conc'));
  if(!partName(p,'straw'))return toast('اختر تبن القمح',V('straw'));
  if(!R.length)return toast('ما في عجل صالح للحساب: '+(rows().find(r=>r.bad)||{bad:'تحقق من الأوزان'}).bad,$('#mbl',form));
  const skip=tags().length-R.length,manual=R.filter(r=>{const e=P[r.tag];return e&&e.over&&Object.keys(e.over).length}).length,had=R.filter(r=>P[r.tag]&&P[r.tag].active).length;
  if((had||manual)&&!confirm((had?had+' عجل عندو خطة، ':'')+(manual?manual+' فيهم تعديل يدوي. ':'')+'التطبيق بيستبدلها بهالإعدادات. أكمل؟'))return;
  const NP={...plans()};R.forEach(r=>{const old=NP[r.tag]||{};NP[r.tag]={...old,regime:p.regime,system:p.system,conc:p.conc,items:{...p.items},meals:p.meals,growth:p.growth,over:{},manual:false,active:true,start:old.start||t,tagOf:r.tag}});
  await setSet('rplan',NP);let n=0;for(const r of R){try{n+=(await syncPlan(r.tag)).length}catch{/* تجاهل */}}
  toast('انفعّلت الخطة لـ'+R.length+' عجل، وانكتب '+n+' سجل توزيع'+(skip?' ('+skip+' انتخطوا)':''));dlg().close();if(done)done()};
 $('#mbstop',form).onclick=async()=>{const T=tags().filter(x=>P[x]&&P[x].active);
  if(!tags().length)return toast('حدّد العجول اللي بدك توقف خطتها',$('#mbl',form));
  if(!T.length)return toast('العجول المحددة ما عندها خطة فعّالة',$('#mbl',form));
  if(!confirm('إيقاف خطة التغذية لـ'+T.length+' عجل؟ بيتوقف التوزيع التلقائي من اليوم، وتكلفة الأيام اللي فاتت بتضل. وبعدها بتوزّع يدوي متل ما بدك.'))return;
  for(const x of T)await stopPlan(x);
  toast('انوقفت الخطة لـ'+T.length+' عجل');dlg().close();if(done)done()};
 paint();showDlg()}
