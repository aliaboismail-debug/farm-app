/* نماذج الإضافة والتعديل والتعديل الجماعي */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {ic} from '../ui/icons.js';
import {tKind} from '../domain/accounts.js';
import {animalHistory,bornLetter,byNo,isSold,lastLetter,lastW,nextLetter,nextNo,noOf,noTaken,parseNo,suggestTag,withdrawInfo} from '../domain/animals.js';
import {purposeOf,purposeFor} from '../domain/gain.js';
import {ENT,FARM_SRC} from '../domain/entities.js';
import {addDays,esc,fmtD,num,syp,today,usd} from '../domain/format.js';
import {curRate,rateInfo,rateOn} from '../domain/rates.js';
import {modeOf,periodOf,MONEY_KINDS} from '../domain/workers.js';
import {resizePhoto} from '../services/images.js';
import {D,S,V,sel} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {dateBad,fieldHTML,wireDt} from '../ui/fields.js';
import {render} from '../ui/shell.js';
import {openPhoto} from './photos.js';
import {ATT,attachHTML,wireAttach} from '../ui/attach.js';
import {estWeight,FORMULA_TOL} from '../domain/formula.js';
import {openMix} from './mixes.js';
import {availableOn,stockSummary,treatDeductId} from '../domain/stock.js';
import {feedItems,feedPrice,rationPrice,stockEstimate} from '../domain/mixes.js';
import {openQR} from './qr.js';
import {wireCalving} from './calving.js';
import {derivedOf,syncCalf} from '../domain/birth.js';
import {openFeedPay,openPay} from './statements.js';
import {feeHTML,feeNote,openDocRow,saveFeeRows,setTreatmentForm,toSYP} from './doctors.js';
import {docByName,rateAt,sypOf,usdAt} from '../domain/doctors.js';
export function openBulk(k){
 const E=ENT[k],ids=[...sel];if(!ids.length)return;
 const FL=E.fields.filter(f=>f.t!=='multi'&&f.k!=='docFee'&&f.k!=='stockBefore'&&!(k==='animals'&&(f.k==='tag'||f.k==='no'))&&!(k==='treatments'&&['src','stkItem','qty'].includes(f.k))&&!(k==='stock'&&['cartons','perCarton','packSize'].includes(f.k))&&f.t!=='sire').map(f=>{const g={...f,req:0};if(k==='treatments'&&f.k==='kind')g.o=f.o.filter(x=>x!=='دفعة على الحساب');if(k==='treatments'&&f.k==='remindDays')g.l='نبّهني بعد كم يوم؟ (اتركها فاضية = ما بتتغير). مثال: 2 للالتهاب، 90 للدمية';if(k==='treatments'&&f.k==='nextDue')g.l='أو حدّد تاريخ التنبيه (اتركه فاضي = ما بيتغير)';return g});
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${ic('edit',22)} تعديل جماعي (${ids.length} ${esc(E.one)})</h3><div class="note">عبّي بس الخانات اللي بدك تغيّرها، وبتنطبق على كل المحدد. <b>الخانات الفاضية ما بتتغير.</b></div><div class="f2">${FL.map(f=>fieldHTML(f,'',k)).join('')}</div>${k==='treatments'?'<label class="chk" style="margin-top:10px"><input type="checkbox" id="roff"> '+ic('belloff',18)+' إلغاء التنبيه للعلاجات المحددة (بدون حذف السجل)</label>':''}
 <div class="acts stk"><button class="btn" type="submit">${ic('save',18)} تطبيق على ${ids.length}</button><button class="btn ghost" type="button" id="bc">إلغاء</button></div></form>`;
 const f=$('form',dlg());wireDt(f);$('#bc',dlg()).onclick=()=>dlg().close();
 f.onsubmit=async e=>{e.preventDefault();
  const bd=dateBad(f,FL);if(bd)return toast('تاريخ غير صالح: '+bd);
  const ch={};FL.forEach(g=>{let v=(f[g.k].value||'').trim();if(v==='')return;if(g.t==='number')v=parseFloat(v);ch[g.k]=v});
  const roff=k==='treatments'&&$('#roff',dlg()).checked;
  if(roff&&(ch.nextDue||ch.remindDays))return toast('ما فيك تلغي التنبيه وتحدد موعد جديد بنفس الوقت');
  if(!Object.keys(ch).length&&!roff)return toast('ما غيّرت أي خانة');
  const recs=ids.map(id=>({...D[k].find(x=>String(x.id)===id),...ch,...(roff?{remindOff:today()}:{})}));
  if(k==='treatments'&&ch.remindDays!==undefined&&!ch.nextDue&&num(ch.remindDays)>0)recs.forEach(r=>{if(r.date){r.nextDue=addDays(r.date,Math.round(num(r.remindDays)));delete r.remindOff}});
  if(k==='treatments'&&ch.nextDue)recs.forEach(r=>{delete r.remindOff});
  if(k==='treatments'&&ch.costUSD!==undefined)recs.forEach(r=>{delete r.costCur;delete r.costSYP});
  let bad=0;
  if(k==='treatments')recs.forEach(r=>{const kd=tKind(r);if(kd==='دفعة على الحساب'){if(!r.pharmacy)bad++}else if(!r.tag||!r.name||(kd==='شراء دين'&&!r.pharmacy&&!r.drAcc))bad++;if(r.drAcc&&ch.costUSD!==undefined)r.syp=Math.round(toSYP(r.costUSD,'USD',r.date)*100)/100});
  if(k==='weights')recs.forEach(r=>{const a=D.animals.find(x=>x.tag===r.tag);if(a&&a.buyDate&&r.date<a.buyDate)bad++});
  if(k==='animals')recs.forEach(r=>{if(r.saleDate&&r.buyDate&&r.saleDate<r.buyDate)bad++});
  if(bad)return toast(bad+' سجل ما بيصير صالح بعد التعديل (ناقصه اسم الصيدلية أو الدواء، أو تاريخ غير منطقي). ما انطبق شي');
  if(!confirm('تعديل '+recs.length+' سجل؟'))return;
  for(const r of recs)await dbPut(k,r);
  D[k]=await dbAll(k);sel.clear();V.selMode=false;dlg().close();toast('تم تعديل '+recs.length);render()}
 showDlg()}
const fullNote=b=>{const w=document.createElement('div');w.className='f full';w.appendChild(b);return w};
export function openForm(k,item,pre){
 if(k==='mixes')return openMix(item);
 if(k==='feed'&&item&&(item.kind==='دفعة'||item.kind==='سلفة'))return openFeedPay(item.supplier,item);
 if(k==='treatments'&&item&&item.drAcc&&(item.fee||tKind(item)==='دفعة على الحساب'))return openDocRow(item);
 if(k==='treatments'&&item&&tKind(item)==='دفعة على الحساب')return openPay(item.pharmacy,item);
 const E=ENT[k];let o=item||{};
 /* خانات النسب الفاضية بتتعبى من سجل الولادة للعرض، وما بتنحفظ إذا ما تغيّرت */
 const AU={};if(k==='animals'&&item){const d=derivedOf(item);o={...item};for(const p in d)if(!item[p]&&d[p])o[p]=AU[p]=d[p]}
 const nd=(!item&&k==='animals')?(()=>{const t=today(),ri=rateInfo(t);return {buyDate:t,buyRate:ri?ri.rate:(num(S.rate)||'')}})():{};const FL=E.fields.filter(f=>f.k!=='docFee');
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${item?'تعديل':'إضافة'} ${E.one}</h3>${k==='animals'?`<div class="phb"><img id="phv" class="phv" alt=""><div class="phc"><label class="btn sm">${ic('camera',16)} تصوير<input type="file" accept="image/*" capture="environment" id="phc" hidden></label><label class="btn ghost sm">${ic('image',16)} من المعرض<input type="file" accept="image/*" id="phg" hidden></label><button type="button" class="btn ghost sm" id="phd">${ic('trash',16)} حذف الصورة</button><button type="button" class="btn ghost sm" id="phu">${ic('undo',16)} الصورة السابقة</button></div><div id="phs" class="phs" hidden><img id="phsi" alt=""><div class="phc"><button type="button" class="btn sm" id="pha">${ic('check',16)} اعتماد</button><button type="button" class="btn ghost sm" id="phr">${ic('refresh',16)} إعادة التصوير</button><button type="button" class="btn ghost sm" id="phx">إلغاء</button></div></div></div>`:''}<div class="f2">${FL.map(f=>fieldHTML(f,item?(f.k==='no'&&(o.no===undefined)?noOf(o):o[f.k]):(f.k==='no'&&k==='animals'?nextNo():(f.d?f.d():(nd[f.k]!==undefined?nd[f.k]:''))),k)).join('')}</div>${ATT[k]?attachHTML(ATT[k]):''}
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} حفظ</button><button class="btn ghost" value="cancel" formnovalidate>إلغاء</button>${item?'<button class="btn red" type="button" id="del" style="margin-inline-start:auto">'+ic('trash',18)+' حذف</button>':''}</div></form>`;
 const form=$('form',dlg());
 let MT=null;
 if(k==='rations'&&!item){const sf=form.tag.closest('.f');form.tag.required=false;const tg=D.animals.filter(a=>!isSold(a)&&!a.arch).sort(byNo).map(a=>a.tag);
  const bx=document.createElement('div');bx.className='f mt';bx.innerHTML='<label>الحيوانات (اختر واحد أو أكتر أو «الكل»)</label><label class="chk"><input type="checkbox" value="الكل"> <b>الكل (كل الحيوانات)</b></label><div class="mtl">'+tg.map(t=>'<label class="chk"><input type="checkbox" value="'+esc(t)+'"> '+esc(t)+'</label>').join('')+'</div><div class="acts"><button type="button" class="btn ghost sm" id="mta">تحديد كل الحالية</button><button type="button" class="btn ghost sm" id="mtn">إلغاء</button></div>';
  sf.hidden=true;sf.after(bx);const all=bx.querySelector('input[value="الكل"]'),ins=()=>[...bx.querySelectorAll('.mtl input')];
  all.onchange=()=>{if(all.checked)ins().forEach(i=>{i.checked=false})};bx.querySelector('.mtl').onchange=()=>{if(ins().some(i=>i.checked))all.checked=false};
  $('#mta',bx).onclick=()=>{all.checked=false;ins().forEach(i=>{i.checked=true})};$('#mtn',bx).onclick=()=>{all.checked=false;ins().forEach(i=>{i.checked=false})};
  MT=()=>all.checked?['الكل']:ins().filter(i=>i.checked).map(i=>i.value)}
 let phCur=(item&&item.photo)||'',phOrig=phCur,phStage=null;
 if(k==='animals'){const pv=$('#phv',form),ps=$('#phs',form),psi=$('#phsi',form);
  const show=()=>{pv.src=phCur||'icons/icon-96.png';pv.style.opacity=phCur?1:.35;$('#phd',form).hidden=!phCur;$('#phu',form).hidden=phCur===phOrig};show();
  const pick=async f=>{if(!f)return;try{phStage=await resizePhoto(f);psi.src=phStage;ps.hidden=false}catch(x){toast('ما قدرت أقرأ الصورة')}};
  $('#phc',form).onchange=e=>{pick(e.target.files[0]);e.target.value=''};$('#phg',form).onchange=e=>{pick(e.target.files[0]);e.target.value=''};
  $('#pha',form).onclick=()=>{phCur=phStage;phStage=null;ps.hidden=true;show()};
  $('#phr',form).onclick=()=>{phStage=null;ps.hidden=true;$('#phc',form).click()};
  $('#phx',form).onclick=()=>{phStage=null;ps.hidden=true};
  $('#phd',form).onclick=()=>{phCur='';show()};$('#phu',form).onclick=()=>{phCur=phOrig;show()};
  pv.onclick=()=>{if(phCur){const t=D.animals.find(a=>a.photo===phCur);if(t)openPhoto(t)}}}
 if(k==='animals'){const pu=form.purpose,ty=form.type;let touched=!!item;
  if(item&&!o.purpose)pu.value=purposeOf(o);
  pu.addEventListener('change',()=>{touched=true});
  ty.addEventListener('change',()=>{if(!touched)pu.value=purposeFor(ty.value)})}
 if((k==='animals'||k==='calvings')){for(const [n,ok] of [['dam',a=>/بقر|بكير/.test(a.type||'')],['geneticDam',a=>/بقر|بكير/.test(a.type||'')],['sire',a=>/ثور|عجل/.test(a.type||'')]]){const i=form[n];if(!i)continue;i.setAttribute('list','dlp_'+n);const dl=document.createElement('datalist');dl.id='dlp_'+n;dl.innerHTML=D.animals.filter(ok).sort(byNo).map(a=>'<option value="'+esc(a.tag)+'">').join('');i.after(dl)}}
 for(const p in AU){const i=form[p];if(!i)continue;const h=document.createElement('small');h.className='rh';h.textContent='من سجل الولادة';i.closest('.f').appendChild(h)}
 const CV=k==='calvings'?wireCalving(form,item):null;
 if(k==='inseminations'){const vis=()=>{const nat=form.method.value==='فحل (طبيعي)';form.sireTag.closest('.f').hidden=!nat;form.semen.closest('.f').hidden=nat&&!o.semen};form.method.addEventListener('change',vis);vis()}
 if(k==='treatments'){const c=form.costUSD,cf=c.closest('.f');cf.querySelector('label').firstChild.textContent='المبلغ *';
  const w=document.createElement('div');w.className='f';w.innerHTML='<label>عملة المبلغ</label><select name="costCur"><option value="SYP">ل.س</option><option value="USD">$</option></select>';cf.after(w);
  if(item){const s=num(o.costSYP),u=num(o.costUSD),ok=o.costCur==='SYP'&&s>0&&Math.abs(s/rateAt(o.date)-u)<=u*0.01+0.01;form.costCur.value=ok?'SYP':'USD';if(ok)c.value=o.costSYP}
  form.costCur.addEventListener('change',()=>c.dispatchEvent(new Event('input')))}
 let TMX=null;
 if(k==='treatments'&&!item){const sf=form.tag.closest('.f'),cur=D.animals.filter(a=>!isSold(a)&&!a.arch).sort(byNo);
  const G=[['all','المزرعة كاملة',()=>true],['c','عجول التسمين',a=>purposeOf(a)==='عجل تسمين'],['h','بكيرات التسمين',a=>purposeOf(a)==='بكيرة تسمين'],['g','بكيرات التخشين والتلقيح',a=>purposeOf(a)==='بكيرة تخشين'],['m','أبقار الحليب',a=>purposeOf(a)==='بقرة حليب'],['o','ثيران وغيرها',a=>!['عجل تسمين','بكيرة تسمين','بكيرة تخشين','بقرة حليب'].includes(purposeOf(a))]];
  const bx=document.createElement('div');bx.className='f mt full';
  bx.innerHTML='<label>الحيوانات اللي أخدت الدوا: علّم القسم كله، أو اضغط «عرض الرؤوس» لتختار رأس أو أكتر</label><div class="mtg2">'+G.map(([id,t,fn])=>{const m=cur.filter(fn);if(id==='o'&&!m.length)return '';return '<div class="mgr"><div class="mgh"><label class="chk"><input type="checkbox" data-g="'+id+'"'+(m.length?'':' disabled')+'> <b>'+t+'</b> ('+m.length+')</label>'+(id!=='all'&&m.length?'<button type="button" class="btn ghost sm mgt" data-t="'+id+'">عرض الرؤوس ▾</button>':'')+'</div>'+(id!=='all'?'<div class="mtl" data-l="'+id+'" hidden>'+m.map(a=>'<label class="chk"><input type="checkbox" class="mi" value="'+esc(a.tag)+'"> '+esc(a.tag)+'</label>').join('')+'</div>':'')+'</div>'}).join('')+'</div><div class="seg" id="tpm"><button type="button" data-m="total" class="on">سعر إجمالي (بينقسم على الرؤوس)</button><button type="button" data-m="head">سعر الرأس الواحد</button></div><div class="note" id="tpn"></div>';
  sf.hidden=true;sf.after(bx);let mode='total';
  const mi=()=>[...bx.querySelectorAll('.mi')],sel0=()=>mi().filter(i=>i.checked).map(i=>i.value),pn=bx.querySelector('#tpn');
  const upn=()=>{const s=sel0().length,c=num(form.costUSD.value),usd=v=>form.costCur.value==='SYP'?syp(Math.round(v)):'$'+(Math.round(v*100)/100);pn.innerHTML=!s?'ما اخترت أي حيوان بعد':(c>0?(mode==='total'?s+' رأس · حصة الرأس <b>'+usd(c/s)+'</b> (الإجمالي '+usd(c)+')':s+' رأس × <b>'+usd(c)+'</b> = الإجمالي <b>'+usd(c*s)+'</b>'):s+' رأس مختارة. اكتب المبلغ.')};
  const syncG=()=>G.forEach(([id,t,fn])=>{const cb=bx.querySelector('[data-g="'+id+'"]');if(!cb)return;const m=cur.filter(fn);cb.checked=m.length>0&&m.every(a=>mi().find(i=>i.value===a.tag).checked)});
  bx.querySelectorAll('[data-g]').forEach(cb=>cb.onchange=()=>{const fn=G.find(g=>g[0]===cb.dataset.g)[2];cur.filter(fn).forEach(a=>{mi().find(i=>i.value===a.tag).checked=cb.checked});syncG();upn()});
  bx.querySelectorAll('.mgt').forEach(b=>b.onclick=()=>{const l=bx.querySelector('[data-l="'+b.dataset.t+'"]');l.hidden=!l.hidden;b.textContent=l.hidden?'عرض الرؤوس ▾':'إخفاء الرؤوس ▴'});
  bx.addEventListener('change',e=>{if(e.target.classList.contains('mi')){syncG();upn()}});
  bx.querySelectorAll('#tpm button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;bx.querySelectorAll('#tpm button').forEach(x=>x.classList.toggle('on',x===b));upn()});
  form.costUSD.addEventListener('input',upn);
  if(pre){const c=mi().find(i=>i.value===pre);if(c){c.checked=true;const l=c.closest('.mtl');if(l){l.hidden=false;const bt=bx.querySelector('.mgt[data-t="'+l.dataset.l+'"]');if(bt)bt.textContent='إخفاء الرؤوس ▴'}syncG()}}
  upn();
  TMX={sel:sel0,mode:()=>mode}}
 let DR=null;
 if(k==='treatments'){const box=document.createElement('div');box.className='f full';
  box.innerHTML='<label class="chk"><input type="checkbox" name="drOwn"> <b>الطبيب دفع حق الدوا من جيبو</b> (مستحقات طبيب، ما بتنحسب على الصيدلية)</label>'+(item?'':'<div class="f2" id="drfee">'+feeHTML('أجرة الدكتور (اختياري)')+'</div><div class="note" id="drn"></div>');
  form.doctor.closest('.f').after(box);const own=form.drOwn;own.checked=!!(item&&item.drAcc);
  const heads=()=>TMX?TMX.sel().length:1,emp=()=>{const d=docByName(form.doctor.value);return !!d&&d.dtype==='موظف'};
  const up=()=>{const farm=form.src.value===FARM_SRC,pay=form.kind.value==='دفعة على الحساب';
   own.closest('label').hidden=farm||pay;const o=own.checked&&!farm&&!pay;
   ['kind','pharmacy','pharmLoc','pharmPhone'].forEach(n=>{form[n].closest('.f').hidden=farm||(o&&n==='kind')});
   if(item)return;const hide=emp()||pay;$('#drfee',box).hidden=hide;const h=hide?'':feeNote(form,heads());$('#drn',box).hidden=!h&&!emp();$('#drn',box).innerHTML=emp()?'طبيب موظف: ما إلو أجرة زيارة (راتبو بالعمال).':h};
  if(!item){let auto='';form.doctor.addEventListener('change',()=>{const d=docByName(form.doctor.value),v=d&&d.dtype==='خارجي'&&num(d.fee)>0?String(d.fee):'';if(!form.drFee.value||form.drFee.value===auto){form.drFee.value=v;auto=v;form.drCur.value='SYP'}up()});
   ['drFee','drCur','drBasis'].forEach(n=>{form[n].addEventListener('input',up);form[n].addEventListener('change',up)})}
  form.addEventListener('change',up);DR={up,emp};}
 wireDt(form);
 const att=[...((item&&item.att)||[])];if(ATT[k])wireAttach(form,att,ATT[k]);
 if(k==='treatments'){const PER=[[/طباق/,90],[/دمي/,90],[/رباعي/,90],[/فيتامين/,30]];const nm=form.name,rd=form.remindDays;if(!item)nm.addEventListener('change',()=>{if(rd.value)return;const m=PER.find(p=>p[0].test(nm.value));if(m){rd.value=m[1];toast('اقترحت تنبيه بعد '+m[1]+' يوم (تقدر تعدّله أو تمسحه)')}});
  const ph=form.pharmacy;const fill=()=>{const r=D.treatments.filter(t=>(t.pharmacy||'').trim()===ph.value.trim()).pop();if(r){if(!form.pharmLoc.value)form.pharmLoc.value=r.pharmLoc||'';if(!form.pharmPhone.value)form.pharmPhone.value=r.pharmPhone||''}};ph.addEventListener('change',fill);ph.addEventListener('blur',fill)}

 if(k==='treatments'){const fw=n=>form[n].closest('.f'),box=document.createElement('div');box.className='note';fw('qty').after(fullNote(box));
  const r2=x=>Math.round(x*100)/100,heads=()=>TMX?Math.max(TMX.sel().length,1):1;
  const up=()=>{const farm=form.src.value===FARM_SRC;['stkItem','qty'].forEach(n=>{fw(n).hidden=!farm});['kind','costUSD','costCur','pharmacy','pharmLoc','pharmPhone'].forEach(n=>{fw(n).hidden=farm});form.costUSD.required=!farm;box.hidden=!farm;if(DR)DR.up();if(!farm)return;
   const it=form.stkItem.value,q=num(form.qty.value),sm=it?stockSummary().find(x=>x.item===it):null;
   if(!it){box.innerHTML='اختر الدوا من مخزون المزرعة. إذا القائمة فاضية سجّل «وارد» أول من تبويب «مخزون».';return}
   const av=availableOn(it,form.date.value||today(),item?treatDeductId(item):undefined),need=q*heads(),after=av-need,u=sm?esc(sm.unit||''):'';
   let h='المتوفر بالمخزون: <b>'+r2(av)+' '+u+'</b>'+(sm&&sm.packSize>0?' (≈ '+r2(av/sm.packSize)+' عبوة × '+sm.packSize+')':'');
   if(q>0){h+=' · المطلوب: <b>'+r2(need)+' '+u+'</b>'+(heads()>1?' ('+heads()+' رأس × '+r2(q)+')':'')+' · الباقي: <b>'+r2(after)+'</b>';
    if(sm&&sm.avg>0)h+='<br>كلفة الرأس الواحد (من متوسط سعر الشراء): <b>'+usd(q*sm.avg)+'</b>';else h+='<br>ما في سعر شراء مسجّل لهالدوا بالمخزون، فالكلفة صفر. سجّل مبلغ بالوارد.';
    if(after<-1e-9)h+='<br><b style="color:#c0392b">⚠️ الكمية ما بتكفي: الرصيد بيصير سالب. بتقدر تحفظ، بس زوّد الصيدلية بوارد جديد.</b>'}
   box.innerHTML=h};
  form.src.onchange=up;form.stkItem.onchange=()=>{if(!form.name.value&&form.stkItem.value){form.name.value=form.stkItem.value;form.name.dispatchEvent(new Event('change'))}up()};
  form.qty.addEventListener('input',up);form.date.addEventListener('change',up);form.addEventListener('change',e=>{if(e.target.classList&&(e.target.classList.contains('mi')||e.target.dataset.g!==undefined))up()});up()}
 if(k==='wlog'){const lab=form.amount.closest('.f').querySelector('label,span,small');const vis=()=>{const kd=form.kind.value;form.frac.closest('.f').hidden=kd!=='يوم جزئي';const am=kd==='تأخير'||MONEY_KINDS.includes(kd);form.amount.closest('.f').hidden=!am;
   const t=kd==='تأخير'?'ساعات التأخير (1 = خصم 10% · 2 = 20% · 3 = 35% · 4+ = 50% من أجر اليوم)':kd==='تعديل الراتب'?'الراتب الجديد (ل.س) — من هذا التاريخ':'المبلغ (ل.س)';if(lab)lab.firstChild.textContent=t};form.kind.onchange=vis;vis()}
 if(k==='rations'){const box=document.createElement('div');box.className='note';form.price.closest('.f').after(fullNote(box));const up=()=>{const it=form.mix.value,d=form.date.value||today(),man=num(form.price.value),f=it?feedPrice(it,d):null,kg=num(form.kgPerDay.value);const pk=man>0?man:it?rationPrice({mix:it},d):0;box.innerHTML=it?(pk>0?'سعر الكغ <b>'+usd(pk)+'</b> '+(man>0?'(يدوي)':f?'(آخر تسجيل '+fmtD(f.date)+(f.supplier?' — '+esc(f.supplier):'')+')':'(من خلطة قديمة)')+(kg>0?' · كلفة الرأس باليوم <b>'+usd(pk*kg)+'</b>':''):'ما في سعر لهالمادة — سجّل شراءها بتبويب خلطات أو اكتب سعر يدوي'):'اختر العلف وبتشوف سعر الكغ هون'};form.mix.onchange=form.date.onchange=form.price.oninput=form.kgPerDay.oninput=up;up()}
 if(k==='stock'){const vis=()=>{const kd=form.kind.value,fw=n=>form[n].closest('.f')||form.querySelector('.dt[data-k='+n+']').closest('.f');
   fw('costUSD').hidden=fw('expiry').hidden=fw('cartons').hidden=fw('perCarton').hidden=fw('packSize').hidden=kd!=='وارد';const pkn=form.querySelector('#pkn');if(pkn)pkn.hidden=kd!=='وارد';fw('tag').hidden=kd!=='صرف';fw('supplier').hidden=kd!=='وارد'};
  const fill=()=>{const sm=stockSummary().find(x=>x.item===form.item.value.trim());if(sm){if(!form.unit.value)form.unit.value=sm.unit;if(!form.min.value&&sm.min)form.min.value=sm.min}};
  form.kind.onchange=vis;form.item.onchange=fill;vis();
  const pb=document.createElement('div');pb.className='note';pb.id='pkn';form.packSize.closest('.f').after(fullNote(pb));pb.hidden=form.kind.value!=='وارد';
  const calc=()=>{const c=num(form.cartons.value)||1,pc=num(form.perCarton.value),ps=num(form.packSize.value),u=esc(form.unit.value||'');
   if(ps>0&&/^\s*عبو/.test(form.unit.value||'')){pb.innerHTML='<b style="color:#c0392b">⚠️ الوحدة «عبوة» وسعة العبوة '+ps+': غيّر الوحدة لـ «مل» (أو «غ») وإلا الكمية بتظهر 500 عبوة بدل 500 مل.</b>';return}
   if(pc>0&&ps>0){const tot=Math.round(c*pc*ps*1e4)/1e4;form.qty.value=tot;pb.innerHTML='= '+c*pc+' عبوة × '+ps+' '+u+' = <b>'+tot+' '+u+'</b>'}
   else pb.innerHTML='عبّي عدد العبوات وسعة العبوة لتنحسب الكمية الإجمالية لحالها (أو اكتبها يدوي).'};
  ['cartons','perCarton','packSize','unit'].forEach(n=>form[n].addEventListener('input',calc));if(item&&num(form.perCarton.value)>0)calc();else calc()}
 if(k==='eqlog'){const sv=()=>{form.status.closest('.f').hidden=form.kind.value!=='عطل'};form.kind.onchange=sv;sv()}
 if(k==='animals'&&form.breed){const bn=form.breedNew;form.breed.onchange=()=>{bn.hidden=form.breed.value!=='__new';if(!bn.hidden)bn.focus()}}
 if(k==='workers'){if(item&&!item.offMode)form.offMode.value=modeOf(item);if(item&&!item.payPeriod)form.payPeriod.value=periodOf(item);
  const sync=src=>{if(src==='off'&&form.offMode.value==='مياومة')form.payPeriod.value='يومي';if(src==='per'&&form.payPeriod.value!=='يومي'&&form.offMode.value==='مياومة')form.offMode.value='مع عطلة'};
  const box=document.createElement('div');box.className='note';box.id='wsal';form.salary.closest('.f').after(fullNote(box));
  const up=()=>{const sal=num(form.salary.value),r=curRate()||1,md=form.offMode.value,dm=new Date(+today().slice(0,4),+today().slice(5,7),0).getDate(),workdaysIn=n=>{const y=+today().slice(0,4),m=+today().slice(5,7);let c=0;for(let i=1;i<=n;i++)if(new Date(y,m-1,i).getDay()!==5)c++;return c};
   if(!(sal>0)){box.textContent='اكتب الراتب وبتشوف قيمته بالدولار هون';return}
   const per=form.payPeriod.value,off=md==='بدون عطلة',rd=per==='يومي'?sal:per==='أسبوعي'?sal/(off?7:6):sal/(md==='مع عطلة'?workdaysIn(dm):dm),mon=per==='يومي'?rd*(off?30:workdaysIn(dm)):per==='أسبوعي'?rd*(off?30:workdaysIn(dm)):sal;let h='';
   if(per==='يومي')h='أجر اليوم '+Math.round(sal).toLocaleString('en-US')+' ل.س ≈ '+usd(sal/r)+' · الشهر (حسب أيام الدوام) ≈ '+usd(mon/r);
   else if(per==='أسبوعي')h='الراتب الأسبوعي ≈ <b>'+usd(sal/r)+'</b> (بسعر اليوم '+r+') · أجر اليوم ≈ '+Math.round(rd).toLocaleString('en-US')+' ل.س (الأسبوع ÷ '+(off?7:6)+(off?' لأنو كل الأيام دوام':' لأنو الجمعة عطلة')+')';
   else h='الراتب الشهري ≈ <b>'+usd(sal/r)+'</b> (بسعر اليوم '+r+') · أجر اليوم ≈ '+Math.round(rd).toLocaleString('en-US')+' ل.س';
   if(sal>=500000&&r<1000)h+='<br>⚠️ المبلغ كبير بالنسبة لسعر الصرف ('+r+' ل.س للدولار، ليرة جديدة). إذا قصدك بالليرة القديمة اكتب المبلغ ÷ 100 ('+Math.round(sal/100).toLocaleString('en-US')+')';
   box.innerHTML=h};form.salary.oninput=up;form.offMode.onchange=()=>{sync('off');up()};form.payPeriod.onchange=()=>{sync('per');up()};up()}
 if(k==='weights'){const box=document.createElement('div');box.className='note';box.id='estw';form.chest.closest('.f').parentNode.insertBefore(box,form.len.closest('.f').nextSibling);
  const up=()=>{const ew=estWeight(form.chest.value,form.len.value);box.innerHTML=ew?`الوزن بالمعادلة: <b>${ew} كغ</b> (±${FORMULA_TOL} كغ)${num(form.weight.value)>0?' — بيننحفظ وزن الميزان':''}`:'اكتب محيط الصدر والطول بالسنتيمتر وبتشوف الوزن التقديري هون';};form.chest.oninput=form.len.oninput=form.weight.oninput=up;up()}
 if(k==='milk'){const box=document.createElement('div');box.className='note';form.priceSYP.closest('.f').after(fullNote(box));const up=()=>{const d=form.date.value||today(),r=rateOn(d)||curRate()||1,p=num(form.priceSYP.value),kg=num(form.kg.value);if(!(p>0)){box.textContent='اكتب سعر الكغ بالليرة السورية (الجديدة، نفس مقياس جدول الأسعار) وبتشوف قيمته بالدولار';return}let h='سعر الكغ ≈ <b>'+usd(p/r)+'</b> (بسعر صرف '+r+')'+(kg>0?' · الإجمالي '+syp(p*kg)+' ≈ <b>'+usd(p*kg/r)+'</b>':'');if(p/r>3)h+='<br>⚠️ السعر عالي كتير ('+usd(p/r)+' للكغ). إذا قصدك بالليرة القديمة اكتب '+Math.round(p/100).toLocaleString('en-US')+' (÷100)';box.innerHTML=h};form.priceSYP.oninput=form.kg.oninput=form.date.onchange=up;up()}
 if(k==='feed'){const sb=form.stockBefore,box=document.createElement('div');box.className='note';sb.closest('.f').after(box);
  const bagKg=num(S.bagKg)>0?num(S.bagKg):50;let dirty=!!(item&&item.stockBefore!==undefined&&item.stockBefore!=='');
  const buy=()=>form.kind.value==='شراء نقدي'||form.kind.value==='شراء دين';
  const info=()=>{const it=form.item.value.trim(),dt=form.date.value,kg=num(form.kg.value),tot=num(form.totalUSD.value);
   sb.closest('.f').hidden=!buy();box.hidden=!buy();if(!buy())return;
   const est=it&&dt?stockEstimate(it,dt,item&&item.id):0,pf=it&&dt?feedPrice(it,addDays(dt,-1)):null;
   if(!dirty&&!item&&est>0&&!sb.value)sb.value=est;
   const s0=num(sb.value),own=kg>0&&tot>0?tot/kg:0;let h='المقترح من سجلات الشراء والتوزيع: <b>'+est+' كغ</b> · <label style="display:inline">أو عدد الأكياس ('+bagKg+' كغ): <input type="number" min="0" step="any" id="bgs" style="width:70px" inputmode="decimal" autocomplete="off"></label>';
   if(own>0){const prev=pf?pf.perKg:0,w=prev>0&&s0>0?(s0*prev+kg*own)/(s0+kg):own;h+='<br>سعر هالشراء: <b>'+own.toFixed(4)+'$/كغ</b>'+(prev>0&&s0>0?' · سعر الرصيد القديم: '+prev.toFixed(4)+' · <b>سعر الكغ بالمستودع بعد الشراء (متوسط مرجّح): '+w.toFixed(4)+'$</b>':' · السعر المعتمد: <b>'+w.toFixed(4)+'$/كغ</b>')}
   box.innerHTML=h;const bg=box.querySelector('#bgs');if(bg)bg.oninput=()=>{dirty=true;sb.value=Math.round(num(bg.value)*bagKg*10)/10;info2()}};
  const info2=()=>{const it=form.item.value.trim(),dt=form.date.value,kg=num(form.kg.value),tot=num(form.totalUSD.value);if(!buy())return;const own=kg>0&&tot>0?tot/kg:0,pf=it&&dt?feedPrice(it,addDays(dt,-1)):null,s0=num(sb.value);if(!(own>0))return;const prev=pf?pf.perKg:0,w=prev>0&&s0>0?(s0*prev+kg*own)/(s0+kg):own;const el=box.querySelector('.wl');const t='<br>سعر هالشراء: <b>'+own.toFixed(4)+'$/كغ</b>'+(prev>0&&s0>0?' · سعر الرصيد القديم: '+prev.toFixed(4)+' · <b>سعر الكغ بالمستودع بعد الشراء (متوسط مرجّح): '+w.toFixed(4)+'$</b>':' · السعر المعتمد: <b>'+w.toFixed(4)+'$/كغ</b>');const base=box.innerHTML.split('<br>')[0];box.innerHTML=base+t;const bg=box.querySelector('#bgs');if(bg)bg.oninput=()=>{dirty=true;sb.value=Math.round(num(bg.value)*bagKg*10)/10;info2()}};
  sb.addEventListener('input',()=>{dirty=true;info2()});['item','kg','totalUSD'].forEach(n=>form[n].addEventListener('input',info));form.kind.addEventListener('change',info);form.date.addEventListener('change',info);info()}
 if(k==='milk'&&!item){const l=D.milk.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id).pop();if(l){if(!form.priceSYP.value)form.priceSYP.value=l.priceSYP||'';if(!form.buyer.value)form.buyer.value=l.buyer||''}}
 if(k==='calvings'&&!item&&form.calfTag&&!form.calfTag.value)form.calfTag.value=suggestTag(bornLetter());
 if(k==='animals'){form.tag.addEventListener('input',()=>{const n=parseNo(form.tag.value);if(n===null){if(!item)form.no.value=nextNo()}else if(!noTaken(n,o.id))form.no.value=n;else if(!item)form.no.value=nextNo()});
  if(!item){const hb=document.createElement('small');hb.className='rh';form.tag.closest('.f').appendChild(hb);const cur=lastLetter()||nextLetter(),nl=nextLetter(),setT=L=>{form.tag.value=suggestTag(L);form.no.value=parseNo(form.tag.value)};
   hb.innerHTML='الوسم مقترح تلقائياً (حرف الدفعة + ترتيبو بالدفعة + رقمو بالمزرعة). <button type="button" class="btn ghost sm" data-l="'+cur+'">نفس الدفعة ('+cur+')</button>'+(nl!==cur?' <button type="button" class="btn ghost sm" data-l="'+nl+'">دفعة جديدة ('+nl+')</button>':'')+' — أو اكتب الوسم اللي جاي مع الحيوان.';
   hb.querySelectorAll('button').forEach(b=>b.onclick=()=>setT(b.dataset.l));setT(cur)}const bd=form.buyDate,br=form.buyRate,sd=form.saleDate,sr=form.saleRate;
  const hint=(inp,dateEl,priceName)=>{const box=document.createElement('small');box.className='rh';inp.closest('.f').appendChild(box);
   const upd=()=>{const ri=dateEl.value?rateInfo(dateEl.value):null,pr=num(form[priceName].value),rt=num(inp.value);let h='';
    if(dateEl.value&&!ri&&!inp.value)h='<span style="color:#c0392b">'+ic('alert',16)+' ما في سعر قبل هالتاريخ. اكتبو يدوياً.</span> ';
    else if(ri&&ri.gap>7&&!inp.value)h='<span style="color:#c0392b">'+ic('alert',16)+' أقرب سعر مسجّل بتاريخ '+fmtD(ri.date)+' (قبل '+ri.gap+' يوم). تأكد من الرقم.</span> ';
    else if(ri&&!inp.value)h='السعر المقترح من الجدول: '+ri.rate+' ('+fmtD(ri.date)+') ';
    if(pr>0&&rt>0)h+='<b>= '+usd(pr/rt)+'</b> (ثابت)';box.innerHTML=h};
   inp.addEventListener('input',upd);form[priceName].addEventListener('input',upd);dateEl.addEventListener('change',upd);return upd};
  let rateDirty=!!item;br.addEventListener('input',()=>{rateDirty=true});const u1=hint(br,bd,'buyPriceSYP'),u2=hint(sr,sd,'salePriceSYP');
  bd.onchange=()=>{const ri=bd.value?rateInfo(bd.value):null;if((!br.value||!rateDirty)&&ri&&ri.gap<=7)br.value=ri.rate;u1()};sd.onchange=()=>{const ri=sd.value?rateInfo(sd.value):null;if(!sr.value&&ri&&ri.gap<=7)sr.value=ri.rate;u2()};u1();u2()}
 form.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;
  for(const f of FL.filter(x=>x.t==='date')){const w=form.querySelector('.dt[data-k="'+f.k+'"]');const anyv=[...w.querySelectorAll('input,select')].some(x=>x.value);
   if(!form[f.k].value&&(f.req||anyv)){e.preventDefault();return toast('تاريخ غير صالح — اكتب اليوم والشهر والسنة: '+f.l)}}
  const n={...o};FL.forEach(f=>{let v=form[f.k].value.trim();if(f.t==='number'&&v!=='')v=parseFloat(v);if(f.t==='multi')v=v?v.split('|'):[];n[f.k]=v});
  if(k==='expenses'){if(!(num(n.amount)>0)){e.preventDefault();return toast('اكتب المبلغ')}
   const ri=rateInfo(n.date),rt=n.cur==='$'?1:(ri&&ri.gap<=30?ri.rate:num(S.rate));if(!(rt>0)){e.preventDefault();return toast('ما في سعر صرف مسجّل — سجّل سعر الصرف أول')}
   n.usd=Math.round(num(n.amount)/rt*1e4)/1e4;n.rate=n.cur==='$'?'':rt}
  if(k==='feed'){if(n.kind==='شراء نقدي'||n.kind==='شراء دين'){if(n.stockBefore===''||n.stockBefore===undefined||isNaN(n.stockBefore))n.stockBefore=stockEstimate(n.item,n.date,o.id)}else delete n.stockBefore}
  for(const p in AU)if(n[p]===AU[p])delete n[p];
  let XC=[];
  if(CV){XC=CV.extra();const t=[n.calfTag,...XC.map(x=>x.calfTag)].filter(Boolean).map(x=>x.toLowerCase());
   if(new Set(t).size!==t.length){e.preventDefault();return toast('وسوم المواليد لازم تكون مختلفة')}
   const used=XC.find(x=>x.calfTag&&D.animals.some(a=>a.tag.toLowerCase()===x.calfTag.toLowerCase()));if(used){e.preventDefault();return toast('الوسم «'+used.calfTag+'» مستخدم لحيوان ثاني')}}
  let TM=null;
  if(k==='treatments'&&n.src!==FARM_SRC){n.stkItem='';n.qty=''}
  if(k==='treatments'&&n.src===FARM_SRC){n.kind=FARM_SRC;
   if(!n.stkItem){e.preventDefault();return toast('اختر الدوا من مخزون المزرعة')}
   if(!(num(n.qty)>0)){e.preventDefault();return toast('اكتب الكمية المعطاة للرأس الواحد')}
   const sl=TMX?TMX.sel():(n.tag?[n.tag]:[]);if(!sl.length){e.preventDefault();return toast('اختر حيوان واحد على الأقل')}
   const sm=stockSummary().find(x=>x.item===n.stkItem),need=num(n.qty)*(TMX?sl.length:1),av=availableOn(n.stkItem,n.date,item?treatDeductId(item):undefined),r2=x=>Math.round(x*100)/100;
   if(need>av+1e-9&&!confirm('المطلوب ('+r2(need)+') أكبر من المتوفر ('+r2(av)+') من «'+n.stkItem+'». الرصيد بيصير سالب وبيطلع تنبيه أحمر لحد ما تسجّل وارد. تكمل؟')){e.preventDefault();return}
   n.name=n.name||n.stkItem;n.pharmacy=n.pharmLoc=n.pharmPhone='';n.costUSD=Math.round(num(n.qty)*(sm?sm.avg:0)*1e4)/1e4;
   if(TMX){n.tag=sl[0];TM=sl}}
  else if(k==='treatments'&&TMX&&(n.kind||'شراء دين')!=='دفعة على الحساب'){const sl=TMX.sel();if(!sl.length){e.preventDefault();return toast('اختر حيوان واحد على الأقل (أو مجموعة)')}
   if(!(num(n.costUSD)>0)){e.preventDefault();return toast('اكتب المبلغ')}
   n.costUSD=Math.round((TMX.mode()==='total'?num(n.costUSD)/sl.length:num(n.costUSD))*1e4)/1e4;n.tag=sl[0];TM=sl}
  if(MT){const sl=MT();if(!sl.length){e.preventDefault();return toast('اختر حيوان واحد على الأقل أو «الكل»')}n.tag=sl[0]}
  if(k==='animals'){if(phStage&&!confirm('في صورة جديدة ما اعتمدتها. تحفظ الحيوان بدونها؟')){e.preventDefault();return}if(phCur)n.photo=phCur;else delete n.photo}
  if(k==='animals'){if(!n.tag){e.preventDefault();return toast('اكتب رقم الحيوان')}if(!n.purpose){e.preventDefault();return toast('اختر الغرض من الحيوان (عجل تسمين، بكيرة تسمين، بكيرة تخشين، بقرة حليب)')}if(n.no===''||n.no===undefined){const pn=parseNo(n.tag);n.no=pn!==null?pn:nextNo()}
   {const dt=D.animals.find(x=>x.id!==o.id&&String(x.tag).trim().toLowerCase()===String(n.tag).trim().toLowerCase());if(dt){e.preventDefault();return toast('الوسم «'+n.tag+'» مستخدم لحيوان ثاني — اكتب وسم مختلف')}
    const dn=noTaken(n.no,o.id);if(dn){const nx=nextNo();form.no.value=nx;e.preventDefault();return toast('رقم المزرعة '+n.no+' مستخدم للحيوان «'+dn.tag+'». حطيت الرقم المتاح '+nx+' — راجع واحفظ')}}
   if(n.buyDate&&n.buyDate>today()&&!confirm('تاريخ الشراء بالمستقبل ('+fmtD(n.buyDate)+'). متأكد؟')){e.preventDefault();return}
   if(n.saleDate&&n.buyDate&&n.saleDate<n.buyDate){e.preventDefault();return toast('تاريخ البيع أقدم من تاريخ الشراء — راجع اليوم والشهر')}
   if(n.saleDate){const wi=withdrawInfo(n);if(wi&&wi.until>n.saleDate&&!confirm('فترة سحب «'+wi.name+'» بتنتهي '+fmtD(wi.until)+'، وتاريخ البيع '+fmtD(n.saleDate)+' قبلها. أكمل؟')){e.preventDefault();return}}}
  if(k==='weights'){const a=D.animals.find(x=>x.tag===n.tag);
   if(!(num(n.weight)>0)){const ew=estWeight(n.chest,n.len);if(!ew){e.preventDefault();return toast('اكتب الوزن بالميزان، أو محيط الصدر وطول الحيوان للمعادلة')}n.weight=ew;n.est=1}else n.est=0;
   if(a&&a.buyDate&&n.date<a.buyDate){e.preventDefault();return toast('تاريخ الوزنة ('+fmtD(n.date)+') أقدم من تاريخ شراء الحيوان ('+fmtD(a.buyDate)+') — راجع اليوم والشهر')}
   if(n.date>today()&&!confirm('تاريخ الوزنة بالمستقبل. متأكد؟')){e.preventDefault();return}}
  if(k==='animals'&&n.breed==='__new'){n.breed=(form.breedNew.value||'').trim().replace(/\s+/g,' ');if(!n.breed){e.preventDefault();return toast('اكتب اسم السلالة الجديدة أو اختر من القائمة')}}
  if(k==='equip'){if(!n.name){e.preventDefault();return toast('اكتب اسم المعدّة')}if(!n.cat){e.preventDefault();return toast('اختر التصنيف')}
   if(D.equip.some(x=>x.name===n.name&&x.id!==o.id)){e.preventDefault();return toast('في معدّة بنفس الاسم — فرّق بينهم (مثلاً أضف رقم)')}
   if(item&&o.name!==n.name)for(const r of D.eqlog.filter(x=>x.equip===o.name)){r.equip=n.name;await dbPut('eqlog',r)}}
  if(k==='eqlog'){if(!n.equip){e.preventDefault();return toast('اختر المعدّة (سجّلها من «معدات» أول)')}if(n.kind!=='عطل')n.status=''}
  if(k==='workers'){if(!n.name){e.preventDefault();return toast('اكتب اسم العامل')}
   if(D.workers.some(x=>x.name===n.name&&x.id!==o.id)){e.preventDefault();return toast('في عامل بنفس الاسم — فرّق بينهم (مثلاً أضف حرف)')}
   if(!(num(n.salary)>0)){e.preventDefault();return toast('اكتب الراتب')}
   if(item&&o.name!==n.name)for(const r of D.wlog.filter(x=>x.worker===o.name)){r.worker=n.name;await dbPut('wlog',r)}}
  if(k==='wlog'){if(!n.worker){e.preventDefault();return toast('اختر العامل')}
   if(n.kind==='عطلة'){}else if(n.worker==='الكل'){e.preventDefault();return toast('«الكل» للعطلة بس — اختر عامل')}
   else if(!D.workers.some(x=>x.name===n.worker)){e.preventDefault();return toast('العامل غير موجود')}
   const wk=D.workers.find(x=>x.name===n.worker);if(wk&&n.date<wk.startDate&&n.kind!=='دفعة'){e.preventDefault();return toast('التاريخ أقدم من تاريخ بدء العامل ('+fmtD(wk.startDate)+')')}
   if(n.kind==='تأخير'||MONEY_KINDS.includes(n.kind)){if(!(num(n.amount)>0)){e.preventDefault();return toast(n.kind==='تأخير'?'اكتب ساعات التأخير':'اكتب المبلغ')}n.frac=''}
   else{n.amount='';if(n.kind==='يوم جزئي'){if(n.frac===''||n.frac===undefined){e.preventDefault();return toast('اختر الجزء اللي اشتغلو')}}else n.frac=''}}
  if(k==='stock'&&n.kind==='وارد'&&num(n.packSize)>0&&/^\s*عبو/.test(n.unit||'')){e.preventDefault();return toast('الوحدة الأساسية لازم تكون «مل» أو «غ» (مو «عبوة») لما تكتب سعة العبوة')}
  if(k==='stock'){if(n.kind==='وارد'&&num(n.perCarton)>0&&num(n.packSize)>0)n.qty=Math.round((num(n.cartons)||1)*num(n.perCarton)*num(n.packSize)*1e4)/1e4;if(n.kind!=='وارد'){n.cartons=n.perCarton=n.packSize=''}}
  if(k==='stock'){const q=num(n.qty);if(n.kind==='جرد (تسوية)'?!(q>=0):!(q>0)){e.preventDefault();return toast(n.kind==='جرد (تسوية)'?'اكتب الكمية الفعلية الموجودة':'اكتب كمية أكبر من صفر')}
   if(n.kind!=='وارد'){n.costUSD='';n.expiry=''}if(n.kind!=='صرف')n.tag='';if(n.kind!=='وارد')n.supplier=n.supplier||'';
   if(n.kind==='صرف'||n.kind==='تلف / منتهي'){const av=availableOn(n.item,n.date,o.id);if(q>av+1e-9){e.preventDefault();return toast('المتوفر من «'+n.item+'» بهالتاريخ: '+(Math.round(av*100)/100)+' فقط. سجّل الوارد أو اعمل جرد أول')}}
   if(n.kind==='وارد'&&n.expiry&&n.date&&n.expiry<n.date){e.preventDefault();return toast('تاريخ الانتهاء قبل تاريخ الوارد؟')}}
  if(k==='rations'){if(!feedItems().length&&!D.mixes.length){e.preventDefault();return toast('سجّل شراء علف أول (تبويب خلطات) مع الكمية والمبلغ')}if(n.price!==''&&!(num(n.price)>0)){e.preventDefault();return toast('السعر اليدوي لازم يكون أكبر من صفر أو اتركو فاضي')}}
  if((k==='inseminations'||k==='calvings')&&!n.tag){e.preventDefault();return toast('اختر الحيوان')}
  if(k==='calvings'){const mo=D.animals.find(x=>x.tag===n.tag);if(mo&&mo.buyDate&&n.date<mo.buyDate){e.preventDefault();return toast('تاريخ الولادة أقدم من تاريخ شراء الأم — راجع اليوم والشهر')}}
  if(k==='treatments'){if(n.src!==FARM_SRC&&form.costCur.value==='SYP'){
    if(!(rateOn(n.date)||curRate()||num(S.rate))){e.preventDefault();return toast('ما في سعر صرف مسجّل — سجّل سعر الصرف أول')}
    const raw=Math.round(num(n.costUSD)*100)/100,same=item&&o.costCur==='SYP'&&raw===o.costSYP&&n.date===o.date;
    n.costCur='SYP';n.costSYP=raw;n.costUSD=same?o.costUSD:usdAt(raw,n.date);
    if(n.kind==='دفعة على الحساب'){n.paySYP=raw;n.payRate=rateAt(n.date)}}
   else{delete n.costCur;delete n.costSYP}}
  if(k==='inseminations'){if(n.method!=='فحل (طبيعي)')n.sireTag='';else if(n.sireTag&&!o.semen)n.semen=''}
  let fee=null;
  if(k==='treatments'){const own=form.drOwn.checked&&n.src!==FARM_SRC&&n.kind!=='دفعة على الحساب',dn=String(n.doctor||'').trim(),doc=docByName(dn);
   const fv=!item&&!DR.emp()&&n.kind!=='دفعة على الحساب'?num(form.drFee.value):0;
   if((own||fv>0)&&!dn){e.preventDefault();return toast('اكتب اسم الطبيب بخانة «بيد»',form.doctor)}
   if((own||fv>0)&&!doc&&!confirm('«'+dn+'» مو مسجّل بصفحة الأطباء. تضيفو كطبيب خارجي وتفتحلو حساب؟')){e.preventDefault();return}
   const keep=item&&o.drAcc&&own;
   if(own){n.drAcc=keep&&dn===o.doctor?o.drAcc:dn;n.kind='شراء دين';n.syp=n.costCur==='SYP'?n.costSYP:keep&&num(n.costUSD)===num(o.costUSD)?sypOf(o):Math.round(toSYP(n.costUSD,'USD',n.date)*100)/100}else{delete n.drAcc;delete n.syp}
   if(fv>0)fee={doctor:dn,date:n.date,amountSYP:toSYP(fv,form.drCur.value,n.date),basis:form.drBasis.value,pay:form.drPay.value};
   if((own||fee)&&!doc)fee=Object.assign(fee||{},{newDoc:dn})}
  if(k==='treatments'){const kd=n.kind||'شراء دين';n.kind=kd;
   if(kd==='دفعة على الحساب'){if(!n.pharmacy){e.preventDefault();return toast('اكتب اسم الصيدلية للدفعة')}}
   else{if(n.remindDays!==''&&n.remindDays!==undefined&&num(n.remindDays)>0&&!n.nextDue&&n.date)n.nextDue=addDays(n.date,Math.round(num(n.remindDays)));
    if(!n.tag){e.preventDefault();return toast('اختر الحيوان (أو «الكل»)')}if(!n.name){e.preventDefault();return toast('اكتب اسم اللقاح / الدواء')}
    if(kd==='شراء دين'&&!n.pharmacy&&!n.drAcc){e.preventDefault();return toast('الدين لازم يكون معه اسم الصيدلية')}}}
  if(k==='animals'){const wasP=item?purposeOf(o):'',isF=p=>p==='عجل تسمين'||p==='بكيرة تسمين';
   if(item&&wasP!==n.purpose)n.purposeLog=[...(o.purposeLog||[]),{date:today(),from:wasP,to:n.purpose}];
   if(isF(n.purpose)&&!n.fatStart&&(!item||wasP!==n.purpose)){n.fatStart=item?today():(n.buyDate||today());const lw=item?lastW(n):null;if(lw&&!num(n.fatWeight))n.fatWeight=lw.w}}
  if(k==='animals'){if(!item&&D.animals.some(a=>a.tag===n.tag)){e.preventDefault();return toast('الرقم موجود من قبل')}
   if(item&&n.tag!==o.tag){for(const s of ['weights','treatments','inseminations','calvings','milk','rations'])for(const r of D[s].filter(x=>x.tag===o.tag)){r.tag=n.tag;await dbPut(s,r)}
    for(const r of D.inseminations.filter(x=>x.sireTag===o.tag)){r.sireTag=n.tag;await dbPut('inseminations',r)}
    /* روابط النسب بتلحق الوسم الجديد */
    for(const r of D.calvings){let ch=0;for(const p of ['calfTag','sire','geneticDam'])if(r[p]===o.tag){r[p]=n.tag;ch=1}if(ch)await dbPut('calvings',r)}
    for(const r of D.animals.filter(x=>x.id!==o.id)){let ch=0;for(const p of ['dam','sire'])if(r[p]===o.tag){r[p]=n.tag;ch=1}if(ch)await dbPut('animals',r)}
    D.calvings=await dbAll('calvings')}
   if(n.buyDate&&!num(n.buyRate)){const ri=rateInfo(n.buyDate);if(!ri||ri.gap>7){e.preventDefault();return toast('اكتب سعر الصرف يوم الشراء (ما في سعر مسجّل قريب من هالتاريخ)')}n.buyRate=ri.rate}
   if(n.saleDate&&!num(n.saleRate)){const ri=rateInfo(n.saleDate);if(!ri||ri.gap>7){e.preventDefault();return toast('اكتب سعر الصرف يوم البيع (ما في سعر مسجّل قريب من هالتاريخ)')}n.saleRate=ri.rate}}
  if(k==='treatments'&&o.remindOff&&n.nextDue!==o.nextDue)delete n.remindOff;
  if(ATT[k]){if(att.length)n.att=att;else delete n.att}
  if(k==='rates')n.auto=0;if(k==='treatments')delete n.docFee;
  {const id=await dbPut(k,n);if(n.id===undefined&&k==='calvings')n.id=id}
  if(MT){for(const t of MT().slice(1))await dbPut(k,{...n,tag:t})}
  if(TM)for(const t of TM.slice(1))await dbPut(k,{...n,tag:t});
  if(fee){if(fee.newDoc){await dbPut('doctors',{name:fee.newDoc,phone:'',dtype:'خارجي',fee:'',notes:''});D.doctors=await dbAll('doctors')}
   if(fee.amountSYP>0)await saveFeeRows({...fee,tags:TM&&TM.length?TM:[n.tag],name:'أجرة الدكتور'})}
  let calfMsg='';
  if(k==='calvings'){const recs=[n];
   for(const x of XC){const r={...n,...x};delete r.id;r.id=await dbPut(k,r);recs.push(r)}
   D.calvings=await dbAll(k);let live=0,still=0,later=0;
   for(const r of recs){const d=await syncCalf(r,!item);if(d==='added')live++;else if(d==='dead')still++;else if(d==='later')later++}
   calfMsg=(live?' وانضاف '+live+' مولود كحيوان جديد':'')+(still?' · '+still+' نافق راح عالوفيات':'')+(later?' · سجّل النفوق من بطاقة الحيوان بتاريخو':'')}
  D[k]=await dbAll(k);if(k==='animals'){D.weights=await dbAll('weights');D.treatments=await dbAll('treatments')}toast('تم الحفظ'+calfMsg+(TM&&TM.length>1?' لـ '+TM.length+' رأس':''));render();if(k==='animals'&&!item){const na=D.animals.find(x=>x.tag===n.tag);if(na)setTimeout(()=>openQR(na,true),450)}};
 const del=$('#del',dlg());if(del)del.onclick=async()=>{if(k==='animals'){const h=animalHistory(o);if(h.total){alert('ما بينحذف «'+o.tag+'»: إلو سجل ('+h.parts.join('، ')+').\nحذفو بيمسح تكاليفو من حسابات المزرعة وبيرجّع أدويتو للمخزون.\nإذا مباع فهو بالأرشيف أصلاً، وإذا نافق سجّل نفوق.');return}}if(k==='equip'){for(const r of D.eqlog.filter(x=>x.equip===o.name))await dbDel('eqlog',r.id);D.eqlog=await dbAll('eqlog')}if(k==='workers')for(const r of D.wlog.filter(x=>x.worker===o.name))await dbDel('wlog',r.id);await dbDel(k,o.id);D.wlog=await dbAll('wlog');D[k]=await dbAll(k);dlg().close();toast('تم الحذف');render()};
 showDlg()}
setTreatmentForm(t=>openForm('treatments',t));

