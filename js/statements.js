'use strict';
/* ===== كشوفات الحسابات (صيدليات + موردين علف): دفعات + أساس سعر الدولار + نقدي مقابل دين ===== */
const pm={mode:'last',custom:''};
const TACC={amt:t=>num(t.costUSD),cls:t=>{const k=tKind(t);return k==='دفعة على الحساب'?'pay':k==='شراء دين'?'debt':'cash'}};
const FACC={amt:t=>num(t.totalUSD),cls:t=>{const k=t.kind;return(k==='دفعة'||k==='سلفة')?'pay':k==='شراء دين'?'debt':'cash'}};
function pharmGroups(){const M=pharmData(),m={};Object.keys(M).forEach(n=>m[n]={name:n,rows:M[n].rows,loc:M[n].loc,phone:M[n].phone});return m}
function feedGroups(){const m={};D.feed.forEach(f=>{const s=(f.supplier||'').trim()||'(بدون اسم)';(m[s]=m[s]||{name:s,rows:[]}).rows.push(f)});return m}
function pharmCalc(groups,mode,custom,acc){acc=acc||TACC;
 const last=rateOn(today()),vr=(mode==='custom'&&num(custom)>0)?num(custom):last;
 const mr=d=>mode==='day'?rateOn(d):vr;
 const R={vr,last,mode,cashUSD:0,debtUSD:0,paidUSD:0,paidSYP:0,owedUSD:0,owedSYP:0,buySYP:0,debtSYP:0,wouldCashSYP:0,rowSYP:{},rowRate:{}};
 groups.forEach(rows=>{const debts=[],pays=[];
  rows.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id)).forEach(t=>{const c=acc.cls(t),u=acc.amt(t);
   if(c==='pay'){pays.push(t);return}
   R.rowRate[t.id]=mr(t.date);R.rowSYP[t.id]=u*mr(t.date);R.buySYP+=u*mr(t.date);
   if(c==='cash')R.cashUSD+=u;else{R.debtUSD+=u;debts.push({t,u,rem:u,paid:0})}});
  let extra=0;
  pays.forEach(p=>{const u=acc.amt(p),psyp=num(p.paySYP)>0?num(p.paySYP):u*(num(p.payRate)>0?num(p.payRate):rateOn(p.date)),eff=u>0?psyp/u:0;
   R.paidUSD+=u;R.paidSYP+=psyp;R.rowSYP[p.id]=psyp;R.rowRate[p.id]=eff;
   let a=u;for(const d of debts){if(a<=1e-9)break;const tk=Math.min(a,d.rem);d.rem-=tk;d.paid+=tk*eff;a-=tk}extra+=a});
  debts.forEach(d=>{const un=d.rem*mr(d.t.date);R.debtSYP+=d.paid+un;R.wouldCashSYP+=d.u*rateOn(d.t.date);R.owedUSD+=d.rem;R.owedSYP+=un});
  if(extra>1e-9){R.owedUSD-=extra;R.owedSYP-=extra*vr}});
 R.diffSYP=R.debtSYP-R.wouldCashSYP;R.diffUSD=vr>0?R.diffSYP/vr:0;return R}
const pmLabel=R=>R.mode==='day'?'سعر يوم كل حركة':R.mode==='custom'?'سعر محدد وقت الحساب: '+syp(R.vr):'آخر سعر: '+syp(R.vr);
const ST={
 pharm:{title:'🏥 كشف حساب صيدلية',noun:'الصيدلية',allTxt:'كل الصيدليات',acc:TACC,groups:pharmGroups,empty:'ما في حركات صيدليات بعد',
  who:t=>(t.pharmacy||'').trim()||'(بدون اسم)',kind:t=>tKind(t),
  desc:(t,pay)=>pay?'دفعة':esc(t.name||'')+' '+esc(t.tag||'')+(t.doctor?' <small>(د. '+esc(t.doctor)+')</small>':''),
  pay:s=>openPay(s),open:s=>openPharm(s)},
 feed:{title:'🌾 كشف حساب مورد علف',noun:'المورد',allTxt:'كل الموردين',acc:FACC,groups:feedGroups,empty:'ما في حركات علف بعد',
  who:t=>(t.supplier||'').trim()||'(بدون اسم)',kind:t=>t.kind||'',
  desc:(t,pay)=>pay?esc(t.kind||'دفعة'):esc(t.item||'علف')+(t.kg?' · '+num(t.kg)+' كغ':''),
  pay:s=>openFeedPay(s),open:s=>openFeedStmt(s)}};
function openPharm(sel){openStmt('pharm',sel)}
function openFeedStmt(sel){openStmt('feed',sel)}
function openStmt(key,sel){
 const cf=ST[key],G=cf.groups(),names=Object.keys(G).sort();if(!names.length){toast(cf.empty);return}
 sel=(sel==='*'||(sel&&G[sel]))?sel:names[0];const all=sel==='*';
 const groups=all?names.map(n=>G[n].rows):[G[sel].rows];
 const rows=[].concat(...groups).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id-b.id));
 const R=pharmCalc(groups,pm.mode,pm.custom,cf.acc),p=all?null:G[sel];
 const owedTxt=R.owedUSD>0.005?'المتبقي عليّ: '+usd(R.owedUSD)+' ≈ '+syp(R.owedSYP):R.owedUSD<-0.005?'لي عنده: '+usd(-R.owedUSD):'الحساب مسدد ✔';
 dlg().innerHTML=`<div class="dl" id="stm"><h3>${cf.title}</h3>
 <div class="f noprint"><label>اختر ${cf.noun}</label><select id="psel"><option value="*" ${all?'selected':''}>— ${cf.allTxt} —</option>${names.map(n=>`<option ${n===sel?'selected':''}>${esc(n)}</option>`).join('')}</select></div>
 <div class="f noprint"><label>أساس سعر الدولار بالحساب</label><select id="pmode"><option value="day" ${pm.mode==='day'?'selected':''}>سعر يوم كل حركة</option><option value="last" ${pm.mode==='last'?'selected':''}>آخر سعر (${syp(R.last)})</option><option value="custom" ${pm.mode==='custom'?'selected':''}>سعر أحدده (وقت الحساب)</option></select>
 <input id="pcus" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" placeholder="اكتب السعر ل.س مقابل 1$" value="${esc(pm.custom)}" style="margin-top:6px;${pm.mode==='custom'?'':'display:none'}"></div>
 <div class="pt"><b>${esc(farmName())}</b><br>${all?'<b>'+cf.allTxt+'</b>':cf.noun+': <b>'+esc(p.name)+'</b> '+(p.loc?'· '+esc(p.loc):'')+' '+(p.phone?'· ☎ '+esc(p.phone):'')}<br><small>تاريخ الكشف: ${fmtD(today())} · أساس السعر: ${esc(pmLabel(R))}</small></div>
 ${rows.some(t=>cf.acc.amt(t)<0)?'<div class="note red">⚠️ في سجلات بمبلغ سالب بهالكشف، فالأرقام غير دقيقة. صحّحها من القائمة (زر «عرض السالبة»).</div>':''}
 <div class="tbw"><table class="tb"><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th>$</th><th>السعر</th><th>ل.س</th></tr>
 ${rows.map(t=>{const pay=cf.acc.cls(t)==='pay';return `<tr><td>${fmtD(t.date)}</td><td>${cf.desc(t,pay)}${all?' <small>('+esc(cf.who(t))+')</small>':''}</td><td>${esc(cf.kind(t).replace('شراء ','').replace(' على الحساب',''))}</td><td>${cf.acc.amt(t).toFixed(2)}</td><td>${num(R.rowRate[t.id]).toLocaleString('en-US',{maximumFractionDigits:2})}</td><td>${Math.round(num(R.rowSYP[t.id])).toLocaleString('en-US')}</td></tr>`}).join('')}</table></div>
 <div class="sum"><div>إجمالي التكلفة (نقد + دين): <b>${usd(R.cashUSD+R.debtUSD)}</b> ≈ ${syp(R.buySYP)}</div><div>مدفوع نقداً: <b>${usd(R.cashUSD)}</b></div><div>مشتريات دين: <b>${usd(R.debtUSD)}</b></div><div>دفعات على الحساب: <b>${usd(R.paidUSD)}</b> (دفعت فعلياً ${syp(R.paidSYP)})</div>
 <div class="due">${owedTxt}</div></div>
 ${R.debtUSD>0?`<div class="cmp"><b>مقارنة: نقدي مقابل دين</b><br>لو دفعت الدين نقداً يوم كل شراء: <b>${syp(R.wouldCashSYP)}</b><br>كدين فعلياً (المسدد بسعر يوم الدفع + المتبقي بسعر الحساب): <b>${syp(R.debtSYP)}</b><br><b>${R.diffSYP>0.5?'الدين كلّفني زيادة':R.diffSYP<-0.5?'الدين وفّر عليّ':'ما في فرق'}: ${syp(Math.abs(R.diffSYP))} ≈ ${usd(Math.abs(R.diffUSD))}</b></div>`:''}
 <div class="acts noprint"><button class="btn gold" id="ppay">💵 تسجيل دفعة</button><button class="btn" id="pp">🖨 طباعة</button><button class="btn ghost" id="pc">إغلاق</button></div></div>`;
 $('#psel',dlg()).onchange=e=>cf.open(e.target.value);$('#pc',dlg()).onclick=()=>dlg().close();
 $('#pmode',dlg()).onchange=e=>{pm.mode=e.target.value;if(pm.mode==='custom'&&!pm.custom)pm.custom=String(R.last);cf.open(sel)};
 $('#pcus',dlg()).onchange=e=>{pm.custom=e.target.value;cf.open(sel)};
 $('#ppay',dlg()).onclick=()=>cf.pay(all?'':sel);
 $('#pp',dlg()).onclick=printDlg;
 showDlg()}

/* ===== تسجيل دفعة (صيدلية أو مورد علف) ===== */
function openPay(ph,item){openPayX('pharm',ph,item)}
function openFeedPay(s,item){openPayX('feed',s,item)}
function openPayX(key,ph,item){
 const cf=ST[key],G=cf.groups(),names=Object.keys(G).filter(n=>n!=='(بدون اسم)').sort();
 const isF=key==='feed',AK=isF?'totalUSD':'costUSD',WK=isF?'supplier':'pharmacy',store=isF?'feed':'treatments';
 const o=item||{date:today(),[WK]:ph||'',[AK]:'',payRate:'',paySYP:'',kind:'دفعة'};
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>💵 ${item?'تعديل دفعة':'تسجيل دفعة'} ${isF?'لمورد علف':'لصيدلية'}</h3>
 <div class="note" id="powed"></div>
 <div class="f2">${fieldHTML({k:'date',l:'تاريخ الدفعة',t:'date',req:1},o.date,store)}
 <div class="f"><label>${cf.noun} *</label><input name="who" list="dl_pn" autocomplete="off" value="${esc(o[WK])}" required><datalist id="dl_pn">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
 ${isF?`<div class="f"><label>نوع الدفعة</label><select name="pkind"><option ${o.kind!=='سلفة'?'selected':''}>دفعة</option><option ${o.kind==='سلفة'?'selected':''}>سلفة</option></select></div>`:''}
 <div class="f"><label>المبلغ المسدّد ($) *</label><input name="usdv" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o[AK])}"></div>
 <div class="f"><label>سعر الصرف يوم الدفع (ل.س مقابل 1$)</label><input name="payRate" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o.payRate)}"></div>
 <div class="f"><label>المبلغ المدفوع بالليرة (بيتحسب لحاله، وبتقدر تكتبه)</label><input name="paySYP" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${esc(o.paySYP)}"></div>
 <div class="f"><label>ملاحظات</label><textarea name="notes" rows="2" autocomplete="off">${esc(o.notes||'')}</textarea></div></div>
 <div class="acts stk"><button class="btn" type="submit">💾 حفظ الدفعة</button><button class="btn ghost" type="button" id="pcn">إلغاء</button>${item?'<button class="btn red" type="button" id="pdel" style="margin-inline-start:auto">🗑 حذف</button>':''}</div></form>`;
 const f=$('form',dlg());wireDt(f);
 const r2=v=>Math.round(v*100)/100;let touched=!!(o.payRate);
 const owed=()=>{const g=G[f.who.value.trim()];if(!g)return null;return pharmCalc([g.rows.filter(x=>!item||x.id!==item.id)],'last','',cf.acc).owedUSD};
 const syncSYP=()=>{const u=num(f.usdv.value),r=num(f.payRate.value);if(u>0&&r>0)f.paySYP.value=r2(u*r)};
 const info=()=>{const v=owed(),b=$('#powed',dlg());b.innerHTML=v===null?'اكتب أو اختر الاسم':(v>0.005?'المتبقي عليك: <b>'+usd(v)+'</b> <button type="button" class="btn sm" id="pfull">تسديد كامل المتبقي</button>':v<-0.005?'عندك رصيد زائد: '+usd(-v):'الحساب مسدد ✔');
  const pf=$('#pfull',dlg());if(pf)pf.onclick=()=>{f.usdv.value=r2(v);syncSYP()}};
 if(!f.payRate.value&&f.date.value)f.payRate.value=rateOn(f.date.value);
 f.date.addEventListener('change',()=>{if(!touched&&f.date.value){f.payRate.value=rateOn(f.date.value);syncSYP()}});
 f.usdv.addEventListener('input',syncSYP);
 f.payRate.addEventListener('input',()=>{touched=true;syncSYP()});
 f.paySYP.addEventListener('input',()=>{const s=num(f.paySYP.value),r=num(f.payRate.value);if(s>0&&r>0)f.usdv.value=r2(s/r)});
 f.who.addEventListener('input',info);f.who.addEventListener('change',info);info();
 $('#pcn',dlg()).onclick=()=>item?cf.open(item[WK]):dlg().close();
 const pd=$('#pdel',dlg());if(pd)pd.onclick=async()=>{if(!confirm('حذف هالدفعة؟'))return;await dbDel(store,item.id);D[store]=await dbAll(store);toast('تم الحذف');render();cf.open(item[WK])};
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
  await dbPut(store,n);D[store]=await dbAll(store);toast('تم تسجيل الدفعة ✔');render();cf.open(who)};
 showDlg()}

