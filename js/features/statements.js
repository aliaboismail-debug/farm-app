/* كشوفات الصيدليات والموردين وتسجيل الدفعات */
import {dbAll,dbDel,dbPut} from '../data/db.js';
import {ic} from '../ui/icons.js';
import {FACC,TACC,feedGroups,pharmCalc,pharmGroups,tKind} from '../domain/accounts.js';
import {esc,farmName,fmtD,num,syp,today,usd} from '../domain/format.js';
import {rateOn} from '../domain/rates.js';
import {printDlg} from '../services/share.js';
import {D,S} from '../state.js';
import {setSet} from '../data/db.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {dateBad,fieldHTML,wireDt} from '../ui/fields.js';
import {render} from '../ui/shell.js';
const pm={mode:'last',custom:'',cmp:false};
const plats=()=>Array.isArray(S.payPlats)&&S.payPlats.length?S.payPlats:['شام كاش'];
function recvLine(t,u){const L=[];
 if(t.recvType==='يد'){L.push('تم الاستلام: <b>سُلّمت بيد '+esc(t.recvPayer||'—')+'</b>');L.push('اسم المستلم وتوقيعه: <b>'+esc(t.recvReceiver||'')+'</b> <span class="sgl"></span>')}
 else if(t.recvType==='إلكتروني'){L.push('تم الدفع عن طريق: <b>'+esc(t.recvPlat||'—')+'</b>'+(t.recvRef?' · رقم العملية: <b>'+esc(t.recvRef)+'</b>':''))}
 else return '';
 return '<div class="rcv"><div class="rh">'+fmtD(t.date)+' · '+u+'</div>'+L.map(x=>'<div>'+x+'</div>').join('')+'</div>'}
const pmLabel=R=>R.mode==='day'?'سعر يوم كل حركة':R.mode==='custom'?'سعر محدد وقت الحساب: '+syp(R.vr):'آخر سعر: '+syp(R.vr);
const ST={
 pharm:{title:ic('building',22)+' كشف حساب صيدلية',noun:'الصيدلية',allTxt:'كل الصيدليات',acc:TACC,groups:pharmGroups,empty:'ما في حركات صيدليات بعد',
  who:t=>(t.pharmacy||'').trim()||'(بدون اسم)',kind:t=>tKind(t),
  desc:(t,pay)=>pay?'دفعة':esc(t.name||'')+' '+esc(t.tag||'')+(t.doctor?' <small>(د. '+esc(t.doctor)+')</small>':''),
  pay:s=>openPay(s),open:s=>openPharm(s)},
 feed:{title:ic('wheat',22)+' كشف حساب مورد علف',noun:'المورد',allTxt:'كل الموردين',acc:FACC,groups:feedGroups,empty:'ما في حركات علف بعد',
  who:t=>(t.supplier||'').trim()||'(بدون اسم)',kind:t=>t.kind||'',
  desc:(t,pay)=>pay?esc(t.kind||'دفعة'):esc(t.item||'علف')+(t.kg?' · '+num(t.kg)+' كغ':''),
  pay:s=>openFeedPay(s),open:s=>openFeedStmt(s)}};
export function openPharm(sel){openStmt('pharm',sel)}
export function openFeedStmt(sel){openStmt('feed',sel)}
function openStmt(key,sel){
 const cf=ST[key],G=cf.groups(),names=Object.keys(G).sort();if(!names.length){toast(cf.empty);return}
 sel=(sel==='*'||(sel&&G[sel]))?sel:names[0];const all=sel==='*';
 const groups=all?names.map(n=>G[n].rows):[G[sel].rows];
 const rows=[].concat(...groups).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id));
 const R=pharmCalc(groups,pm.mode,pm.custom,cf.acc),p=all?null:G[sel];
 const owedTxt=R.owedUSD>0.005?'المتبقي عليّ: '+usd(R.owedUSD)+' ≈ '+syp(R.owedSYP):R.owedUSD<-0.005?'لي عنده: '+usd(-R.owedUSD):'الحساب مسدد';
 {const ae=document.activeElement;if(ae&&ae.blur&&dlg().contains(ae))ae.blur()}
 dlg().innerHTML=`<div class="dl" id="stm"><h3>${cf.title}</h3>
 <div class="f noprint"><label>اختر ${cf.noun}</label><select id="psel"><option value="*" ${all?'selected':''}>— ${cf.allTxt} —</option>${names.map(n=>`<option ${n===sel?'selected':''}>${esc(n)}</option>`).join('')}</select></div>
 <div class="f noprint"><label>أساس سعر الدولار بالحساب</label><select id="pmode"><option value="day" ${pm.mode==='day'?'selected':''}>سعر يوم كل حركة</option><option value="last" ${pm.mode==='last'?'selected':''}>آخر سعر (${syp(R.last)})</option><option value="custom" ${pm.mode==='custom'?'selected':''}>سعر أحدده (وقت الحساب)</option></select>
 <input id="pcus" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" placeholder="اكتب السعر ل.س مقابل 1$" value="${esc(pm.custom)}" style="margin-top:6px;${pm.mode==='custom'?'':'display:none'}"></div>
 <div class="pt"><b>${esc(farmName())}</b><br>${all?'<b>'+cf.allTxt+'</b>':cf.noun+': <b>'+esc(p.name)+'</b> '+(p.loc?'· '+esc(p.loc):'')+' '+(p.phone?'· '+ic('phone',13)+' '+esc(p.phone):'')}<br><small>تاريخ الكشف: ${fmtD(today())} · أساس السعر: ${esc(pmLabel(R))}</small></div>
 ${rows.some(t=>cf.acc.amt(t)<0)?'<div class="note red">'+ic('alert',16)+' في سجلات بمبلغ سالب بهالكشف، فالأرقام غير دقيقة. صحّحها من القائمة (زر «عرض السالبة»).</div>':''}
 <div class="tbw"><table class="tb"><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th>$</th><th>السعر</th><th>ل.س</th></tr>
 ${rows.map(t=>{const pay=cf.acc.cls(t)==='pay';return `<tr><td>${fmtD(t.date)}</td><td>${cf.desc(t,pay)}${all?' <small>('+esc(cf.who(t))+')</small>':''}</td><td>${esc(cf.kind(t).replace('شراء ','').replace(' على الحساب',''))}</td><td>${cf.acc.amt(t).toFixed(2)}</td><td>${num(R.rowRate[t.id]).toLocaleString('en-US',{maximumFractionDigits:2})}</td><td>${num(R.rowSYP[t.id]).toLocaleString('en-US',{maximumFractionDigits:2})}</td></tr>`}).join('')}</table></div>
 ${(()=>{const h=rows.filter(t=>cf.acc.cls(t)==='pay').map(t=>recvLine(t,usd(Math.abs(cf.acc.amt(t))))).join('');return h?'<div class="rcvb"><b>تم الاستلام</b>'+h+'</div>':''})()}
 <div class="sum"><div>إجمالي التكلفة (نقد + دين): <b>${usd(R.cashUSD+R.debtUSD)}</b> ≈ ${syp(R.buySYP)}</div><div>مدفوع نقداً: <b>${usd(R.cashUSD)}</b></div><div>مشتريات دين: <b>${usd(R.debtUSD)}</b></div><div>دفعات على الحساب: <b>${usd(R.paidUSD)}</b> (دفعت فعلياً ${syp(R.paidSYP)})</div>
 <div class="due">${owedTxt}</div></div>
 ${R.debtUSD>0?`<label class="chk noprint"><input type="checkbox" id="pcmp" ${pm.cmp?'checked':''}> طباعة مقارنة نقدي/دين بالكشف (للمالك فقط — بدونها لما تعطي الكشف للمورد أو الصيدلية)</label><div class="cmp ${pm.cmp?'':'noprint'}" id="cmpbox"><b>مقارنة: نقدي مقابل دين</b><br>لو دفعت الدين نقداً يوم كل شراء: <b>${syp(R.wouldCashSYP)}</b><br>كدين فعلياً (المسدد بسعر يوم الدفع + المتبقي بسعر الحساب): <b>${syp(R.debtSYP)}</b><br><b>${R.diffSYP>0.5?'الدين كلّفني زيادة':R.diffSYP<-0.5?'الدين وفّر عليّ':'ما في فرق'}: ${syp(Math.abs(R.diffSYP))} ≈ ${usd(Math.abs(R.diffUSD))}</b></div>`:''}
 <div class="acts noprint"><button class="btn gold" id="ppay">${ic('wallet',18)} تسجيل دفعة</button><button class="btn" id="pp">${ic('print',18)} طباعة</button><button class="btn ghost" id="pc">إغلاق</button></div></div>`;
 $('#psel',dlg()).onchange=e=>cf.open(e.target.value);$('#pc',dlg()).onclick=()=>dlg().close();
 $('#pmode',dlg()).onchange=e=>{pm.mode=e.target.value;if(pm.mode==='custom'&&!pm.custom)pm.custom=String(R.last);cf.open(sel)};
 $('#pcus',dlg()).onchange=e=>{pm.custom=e.target.value;cf.open(sel)};
 if($('#pcmp',dlg()))$('#pcmp',dlg()).onchange=e=>{pm.cmp=e.target.checked;$('#cmpbox',dlg()).classList.toggle('noprint',!pm.cmp)};
 $('#ppay',dlg()).onclick=()=>cf.pay(all?'':sel);
 $('#pp',dlg()).onclick=printDlg;
 showDlg()}
export function openPay(ph,item){openPayX('pharm',ph,item)}
export function openFeedPay(s,item){openPayX('feed',s,item)}
function openPayX(key,ph,item){
 const cf=ST[key],G=cf.groups(),names=Object.keys(G).filter(n=>n!=='(بدون اسم)').sort();
 const isF=key==='feed',AK=isF?'totalUSD':'costUSD',WK=isF?'supplier':'pharmacy',store=isF?'feed':'treatments';
 const o=item||{date:today(),[WK]:ph||'',[AK]:'',payRate:'',paySYP:'',kind:'دفعة'};
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${ic('wallet',22)} ${item?'تعديل دفعة':'تسجيل دفعة'} ${isF?'لمورد علف':'لصيدلية'}</h3>
 <div class="note" id="powed"></div>
 <div class="f2">${fieldHTML({k:'date',l:'تاريخ الدفعة',t:'date',req:1},o.date,store)}
 <div class="f"><label>${cf.noun} *</label><input name="who" list="dl_pn" autocomplete="off" value="${esc(o[WK])}" required><datalist id="dl_pn">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
 ${isF?`<div class="f"><label>نوع الدفعة</label><select name="pkind"><option ${o.kind!=='سلفة'?'selected':''}>دفعة</option><option ${o.kind==='سلفة'?'selected':''}>سلفة</option></select></div>`:''}
 <div class="f"><label>المبلغ المسدّد ($) *</label><input name="usdv" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o[AK])}"></div>
 <div class="f"><label>سعر الصرف يوم الدفع (ل.س مقابل 1$)</label><input name="payRate" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o.payRate)}"></div>
 <div class="f"><label>المبلغ بالليرة (بيتحسب لحاله)</label><input name="paySYP" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o.paySYP)}"></div>
 <div class="f"><label>طريقة الاستلام</label><select name="rtype"><option value="" ${!o.recvType?'selected':''}>— بدون —</option><option value="يد" ${o.recvType==='يد'?'selected':''}>تسليم باليد</option><option value="إلكتروني" ${o.recvType==='إلكتروني'?'selected':''}>دفع إلكتروني</option></select></div>
 <div class="f rh1" ${o.recvType==='يد'?'':'hidden'}><label>سُلّمت بيد (اسم اللي دفع)</label><input name="rpayer" autocomplete="off" value="${esc(o.recvPayer||'')}"></div>
 <div class="f rh1" ${o.recvType==='يد'?'':'hidden'}><label>اسم المستلم (ممكن يكون غير ${cf.noun})</label><input name="rrecv" autocomplete="off" value="${esc(o.recvReceiver||'')}"></div>
 <div class="f rh2" ${o.recvType==='إلكتروني'?'':'hidden'}><label>تم الدفع عن طريق (المنصة)</label><select name="rplat">${(()=>{const L=plats().slice();if(o.recvPlat&&!L.includes(o.recvPlat))L.push(o.recvPlat);return L.map(x=>`<option ${x===o.recvPlat?'selected':''}>${esc(x)}</option>`).join('')})()}<option value="__new">+ منصة أخرى…</option></select><input name="rplatn" autocomplete="off" placeholder="اسم المنصة الجديدة" hidden style="margin-top:6px"></div>
 <div class="f rh2" ${o.recvType==='إلكتروني'?'':'hidden'}><label>رقم العملية / الرمز (إن وجد)</label><input name="rref" autocomplete="off" value="${esc(o.recvRef||'')}"></div>
 <div class="f"><label>ملاحظات</label><textarea name="notes" rows="2" autocomplete="off">${esc(o.notes||'')}</textarea></div></div>
 <div class="acts stk"><button class="btn" type="submit">${ic('save',18)} حفظ الدفعة</button><button class="btn ghost" type="button" id="pcn">إلغاء</button>${item?'<button class="btn red" type="button" id="pdel" style="margin-inline-start:auto">'+ic('trash',18)+' حذف</button>':''}</div></form>`;
 const f=$('form',dlg());wireDt(f);
 {const sync=()=>{const t=f.rtype.value;f.querySelectorAll('.rh1').forEach(e=>e.hidden=t!=='يد');f.querySelectorAll('.rh2').forEach(e=>e.hidden=t!=='إلكتروني');f.rplatn.hidden=!(t==='إلكتروني'&&f.rplat.value==='__new')};
  f.rtype.addEventListener('change',sync);f.rplat.addEventListener('change',sync);sync()}
 const r2=v=>Math.round(v*100)/100;let touched=!!(o.payRate);
 const owed=()=>{const g=G[f.who.value.trim()];if(!g)return null;return pharmCalc([g.rows.filter(x=>!item||x.id!==item.id)],'last','',cf.acc).owedUSD};
 const syncSYP=()=>{const u=num(f.usdv.value),r=num(f.payRate.value);if(u>0&&r>0)f.paySYP.value=r2(u*r)};
 const info=()=>{const v=owed(),b=$('#powed',dlg());b.innerHTML=v===null?'اكتب أو اختر الاسم':(v>0.005?'المتبقي عليك: <b>'+usd(v)+'</b> <button type="button" class="btn sm" id="pfull">تسديد كامل المتبقي</button>':v<-0.005?'عندك رصيد زائد: '+usd(-v):'الحساب مسدد');
  const pf=$('#pfull',dlg());if(pf)pf.onclick=()=>{f.usdv.value=r2(v);syncSYP()}};
 if(!f.payRate.value&&f.date.value)f.payRate.value=rateOn(f.date.value);
 f.date.addEventListener('change',()=>{if(!touched&&f.date.value){f.payRate.value=rateOn(f.date.value);syncSYP()}});
 f.usdv.addEventListener('input',syncSYP);
 f.payRate.addEventListener('input',()=>{touched=true;syncSYP()});
 f.paySYP.addEventListener('input',()=>{const s=num(f.paySYP.value),r=num(f.payRate.value);if(s>0&&r>0)f.usdv.value=r2(s/r)});
 f.who.addEventListener('input',info);f.who.addEventListener('change',info);info();
 $('#pcn',dlg()).onclick=()=>item?cf.open(item[WK]):dlg().close();
 const pd=$('#pdel',dlg());if(pd)pd.onclick=async()=>{await dbDel(store,item.id);D[store]=await dbAll(store);toast('تم الحذف');render();cf.open(item[WK])};
 f.onsubmit=async e=>{e.preventDefault();
  if(dateBad(f,[{k:'date',l:'تاريخ الدفعة',t:'date',req:1}]))return toast('تاريخ غير صالح');
  const who=f.who.value.trim(),u=num(f.usdv.value);if(!who)return toast('اكتب الاسم');if(!(u>0))return toast('اكتب المبلغ المسدّد بالدولار (أكبر من صفر)');
  if(num(f.payRate.value)<0||num(f.paySYP.value)<0)return toast('ما بيصير تكتب رقم سالب');
  if(!G[who]&&!confirm('«'+who+'» ما إله حركات سابقة. متأكد من الاسم؟'))return;
  const ov=owed();if(!(isF&&f.pkind.value==='سلفة')&&ov!==null&&u>ov+0.005&&!confirm('المبلغ ('+usd(u)+') أكبر من المتبقي ('+usd(Math.max(ov,0))+'). متأكد؟'))return;
  if(f.date.value>today()&&!confirm('تاريخ الدفعة بالمستقبل. متأكد؟'))return;
  const rate=num(f.payRate.value)||rateOn(f.date.value),syps=num(f.paySYP.value)||r2(u*rate);
  const n={...o,date:f.date.value,[WK]:who,[AK]:u,payRate:rate,paySYP:syps,notes:f.notes.value.trim()};
  if(isF)n.kind=f.pkind.value;else{n.kind='دفعة على الحساب';n.tag='';n.name='';const g=G[who];n.pharmLoc=o.pharmLoc||(g&&g.loc)||'';n.pharmPhone=o.pharmPhone||(g&&g.phone)||''}
  {const t=f.rtype.value;n.recvType=t;n.recvPayer=t==='يد'?f.rpayer.value.trim():'';n.recvReceiver=t==='يد'?f.rrecv.value.trim():'';n.recvRef=t==='إلكتروني'?f.rref.value.trim():'';
   let pl=t==='إلكتروني'?f.rplat.value:'';
   if(pl==='__new'){pl=f.rplatn.value.trim();if(!pl)return toast('اكتب اسم المنصة');if(!plats().includes(pl))await setSet('payPlats',[...plats(),pl])}
   n.recvPlat=pl;
   if(t==='يد'&&!n.recvPayer)return toast('اكتب اسم اللي سلّم المبلغ بيده')}
  await dbPut(store,n);D[store]=await dbAll(store);toast('تم تسجيل الدفعة');render();cf.open(who)};
 showDlg()}
