'use strict';
/* ===== حماية الأرقام + سجلات سالبة ===== */
document.addEventListener('wheel',()=>{const a=document.activeElement;if(a&&a.tagName==='INPUT'&&a.type==='number')a.blur()},{capture:true,passive:true});
const negRows=k=>D[k].filter(r=>(k==='feed'?num(r.totalUSD):num(r.costUSD))<0);

/* ===== أزرار صعود / نزول ===== */
function fabUpdate(){const f=$('#fab');if(!f)return;const on=tab!=='home'&&!dlg().open;f.style.display=on?'flex':'none';if(!on)return;
 const y=window.scrollY,max=document.documentElement.scrollHeight-window.innerHeight;$('#fup').style.opacity=y>200?1:.35;$('#fdn').style.opacity=y<max-200?1:.35}
function fabInit(){if($('#fab'))return;document.body.insertAdjacentHTML('beforeend','<div id="fab"><button id="fup" aria-label="للأعلى">⬆️</button><button id="fdn" aria-label="للأسفل">⬇️</button></div>');
 const hold=(el,dir)=>{let tm=null,run=false,raf=0,moved=false;
  const step=()=>{if(!run)return;window.scrollBy(0,dir*18);raf=requestAnimationFrame(step)};
  const stop=()=>{clearTimeout(tm);if(run){run=false;cancelAnimationFrame(raf)}};
  el.addEventListener('pointerdown',e=>{e.preventDefault();run=false;moved=false;tm=setTimeout(()=>{run=true;moved=true;step()},350)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>{const wasHold=moved;stop();if(ev==='pointerup'&&!wasHold)window.scrollBy({top:dir*Math.round(window.innerHeight*0.6),behavior:'smooth'})}));
  el.addEventListener('contextmenu',e=>e.preventDefault())};
 hold($('#fup'),-1);hold($('#fdn'),1);
 window.addEventListener('scroll',fabUpdate,{passive:true});window.addEventListener('resize',fabUpdate);dlg().addEventListener('close',fabUpdate);setInterval(fabUpdate,700)}

const farmName=()=>S.farmName||'إدارة مزرعة';
function openAnimal(a){
 const w=weightsOf(a),g=adg(a),tr=D.treatments.filter(t=>t.tag===a.tag),pf=profitBeforeFeed(a);
 dlg().innerHTML=`<div class="dl"><h3>${esc(a.tag)} — ${esc(a.type||'')} ${esc(a.breed||'')}</h3>${a.photo?`<img class="th thl" data-tag="${esc(a.tag)}" src="${a.photo}" alt="">`:''}
 <div class="grid"><div class="card"><div class="n">${w.length?w[w.length-1].w:'—'}</div><div class="l">آخر وزن (كغ)</div></div>
 <div class="card"><div class="n">${g===null?'—':sgn(g)}</div><div class="l">زيادة الوزن اليومية (كغ)</div></div>
 <div class="card gold"><div class="n">${usd(buyUSD(a))}</div><div class="l">سعر الشراء</div></div>
 <div class="card gold"><div class="n">${usd(treatUSDa(a))}</div><div class="l">علاجات (تشمل حصته من «الكل»)</div></div>
 ${isSold(a)?`<div class="card gold"><div class="n">${usd(saleUSD(a))}</div><div class="l">سعر البيع</div></div><div class="card ${pf<0?'red':''}"><div class="n">${usd(pf)}</div><div class="l">الربح قبل العلف</div></div>`:''}</div>
 ${(()=>{const wi=withdrawInfo(a);return wi&&wi.until>today()?'<div class="note red">🔒 فترة سحب «'+esc(wi.name)+'» بتنتهي '+fmtD(wi.until)+' (باقي '+dayDiff(today(),wi.until)+' يوم). لا تبيع الحيوان قبلها.</div>':''})()}
 ${a.notes?'<div class="note">'+esc(a.notes)+'</div>':''}
 <small>الأوزان: ${w.map(x=>fmtD(x.date)+' = '+x.w).join(' ، ')||'لا يوجد'}</small>
 <small>العلاجات: ${tr.map(t=>fmtD(t.date)+' '+esc(t.name)).join(' ، ')||'لا يوجد'}</small>
 <div class="acts"><button class="btn" id="e1">✏️ تعديل</button><button class="btn gold" id="w1">⚖️ وزنة</button><button class="btn ghost" id="q1">🔳 QR</button><button class="btn ghost" id="c1">إغلاق</button></div></div>`;
 $('#c1',dlg()).onclick=()=>dlg().close();$('#q1',dlg()).onclick=()=>openQR(a);$('#e1',dlg()).onclick=()=>openForm('animals',a);
 $('#w1',dlg()).onclick=()=>{openForm('weights');$('form',dlg()).tag.value=a.tag};showDlg()}
function openRates(){
 const l=D.rates.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
 dlg().innerHTML=`<div class="dl"><h3>💱 أسعار الصرف</h3><div class="note">السعر الحالي المعتمد: <b>${syp(curRate())}</b>. بيتعبّى تلقائياً بخانة سعر الصرف حسب تاريخ الشراء والبيع.</div>
 <div class="list">${l.map(r=>`<div class="row"><div class="main"><b>${esc(r.date)}</b><small>${syp(r.rate)}</small></div><button class="btn ghost sm" data-r="${r.id}">✏️</button></div>`).join('')||'<p class="empty">ما في أسعار مسجلة. بيتم استعمال السعر الافتراضي من الإعدادات.</p>'}</div>
 <div class="acts stk"><button class="btn" id="rf">🔄 جلب سعر اليوم</button><button class="btn gold" id="ra">➕ سعر جديد</button><button class="btn ghost" id="rc">إغلاق</button></div></div>`;
 $('#rf',dlg()).onclick=()=>openFetchRate();$('#rc',dlg()).onclick=()=>dlg().close();$('#ra',dlg()).onclick=()=>openForm('rates');
 dlg().onclick=e=>{const b=e.target.closest('[data-r]');if(b)openForm('rates',D.rates.find(x=>x.id==b.dataset.r))};showDlg()}

/* ===== جلب سعر الصرف من SPToday ===== */
const SP_URL='https://api-v2.sp-today.com/api/v1/currency/usd?city=damascus';
const spNorm=v=>{v=num(v);return v>1000?v/100:v};
async function spFetch(key){
 let r;try{r=await fetch(SP_URL,{headers:{'X-API-Key':key}})}catch(e){throw new Error('تعذّر الاتصال. تأكد من النت، أو إن الموقع ما سمح للتطبيق بالطلب.')}
 let j=null;try{j=await r.json()}catch(e){}
 if(!r.ok||!j||!j.ok){const c=j&&j.error&&j.error.code;throw new Error(c==='INVALID_API_KEY'||c==='MISSING_API_KEY'?'المفتاح غير صحيح أو ملغي.':c==='QUOTA_EXCEEDED'?'خلصت طلبات هالشهر. دخّل السعر يدوي.':'رد غير متوقع من الموقع ('+r.status+').')}
 const cur=j.data&&j.data.currency,c=cur&&cur.cities&&cur.cities.damascus;if(!c)throw new Error('ما لقيت سعر دمشق بالرد.');
 return{buy:spNorm(c.buy),sell:spNorm(c.sell),at:c.updated_at||cur.updated_at||'',left:r.headers.get('X-RateLimit-Remaining'),ts:Date.now()}}
function openFetchRate(){
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>🔄 جلب سعر الدولار</h3>
 <div class="note">المصدر: SPToday (سوق دمشق). الطلبات المجانية 100 بالشهر، فبنخزّن آخر سعر ولا نطلب إلا بالضغط.</div>
 <div class="f"><label>مفتاح SPToday (بيتخزّن على جهازك بس، ومو داخل النسخة الاحتياطية)</label><input name="key" type="password" autocomplete="off" value="${esc(S.spKey||'')}" placeholder="الصق المفتاح هون"></div>
 <div id="spo"></div>
 <div class="acts stk"><button class="btn" id="spg" type="submit">🔄 جلب السعر</button><button class="btn ghost" type="button" id="spc">رجوع</button></div></form>`;
 const f=$('form',dlg()),o=$('#spo',dlg());
 $('#spc',dlg()).onclick=()=>openRates();
 const show=(d,cached)=>{o.innerHTML=`<div class="sum"><div>شراء: <b>${syp(d.buy)}</b></div><div>مبيع: <b>${syp(d.sell)}</b></div><small>${d.at?'تحديث الموقع: '+esc(String(d.at).replace('T',' ').slice(0,16)):''}${d.left!=null&&d.left!==''?' · المتبقي من الطلبات: '+esc(d.left):''}${cached?' · (من الذاكرة)':''}</small></div>
  <div class="f"><label>السعر اللي بدك تعتمده (ل.س مقابل 1$)</label><input name="v" type="number" step="any" autocomplete="off" value="${d.sell}"></div>
  <div class="acts"><button class="btn gold" type="button" id="spa">✔ اعتماد وحفظ</button></div>`;
  $('#spa',dlg()).onclick=async()=>{const v=num(f.v.value);if(!(v>0))return toast('اكتب سعر صحيح');if((v<50||v>1000)&&!confirm('السعر '+v+' يبدو غير منطقي بالليرة الجديدة. متأكد؟'))return;
   let rec=D.rates.find(x=>x.date===today())||{};rec.date=today();rec.rate=v;rec.auto=v===d.sell?1:0;await dbPut('rates',rec);D.rates=await dbAll('rates');await setSet('rate',v);renderHeader();render();toast('تم اعتماد السعر ✔');openRates()}};
 const c=S.spCache;if(c&&Date.now()-c.ts<3*3600e3)show(c,true);
 f.onsubmit=async e=>{e.preventDefault();const k=f.key.value.trim();if(!k)return toast('الصق المفتاح أولاً');const b=$('#spg',dlg());b.disabled=true;b.textContent='جارٍ الجلب…';o.innerHTML='';
  try{const d=await spFetch(k);await setSet('spKey',k);await setSet('spCache',d);show(d,false)}catch(x){o.innerHTML='<div class="note" style="border-color:#c0392b">⚠️ '+esc(x.message)+'<br>بتقدر تدخل السعر يدوي من «➕ سعر جديد».</div>'}
  b.disabled=false;b.textContent='🔄 جلب السعر'};
 showDlg()}

/* تحديث تلقائي: مرتين باليوم (بعد 6 صباحاً وبعد 2 ظهراً) */
async function spAuto(){
 try{if(!S.spKey||S.spAuto===false||!navigator.onLine)return;
  const h=new Date().getHours(),slot=h>=14?2:h>=6?1:0;if(!slot)return;
  const t=today(),key=t+'#'+slot;if(S.spAutoKey===key)return;
  const ex=D.rates.find(x=>x.date===t);
  if(ex&&!ex.auto){await setSet('spAutoKey',key);return}
  if(S.spTry&&Date.now()-S.spTry<3*3600e3)return;
  await setSet('spTry',Date.now());
  const d=await spFetch(S.spKey);const v=d.sell;if(!(v>=50&&v<=1000))return;
  const rec=D.rates.find(x=>x.date===t)||{};if(rec.id&&!rec.auto){await setSet('spAutoKey',key);return}
  rec.date=t;rec.rate=v;rec.auto=1;await dbPut('rates',rec);D.rates=await dbAll('rates');
  await setSet('rate',v);await setSet('spCache',d);await setSet('spAutoKey',key);renderHeader();render();toast('تم تحديث سعر الدولار: '+syp(v))}catch(e){}}
function openSettings(first){dlg().dataset.first=first?'1':'';
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${first?'👋 أهلاً بك في إدارة مزرعة':'⚙️ الإعدادات'}</h3>
 <div class="f"><label>اسم المزرعة</label><input name="farm" autocomplete="off" value="${esc(S.farmName)}" placeholder="مثلاً: مزرعة الشريدة" ${first?'required':''}></div>
 <div class="f"><label>اسم المالك</label><input name="owner" autocomplete="off" value="${esc(S.ownerName)}"></div>
 <div class="f"><label>سعر الصرف الافتراضي (ل.س مقابل 1$)</label><input name="rate" autocomplete="off" type="number" step="any" value="${esc(S.rate)}"></div>
 ${first?'':`<label class="chk"><input type="checkbox" name="sa" ${S.spAuto===false?'':'checked'}> تحديث سعر الدولار تلقائياً مرتين باليوم: بعد 6 صباحاً وبعد 2 ظهراً (بيحتاج مفتاح SPToday)</label>`}
 <div class="acts"><button class="btn" value="ok">💾 حفظ</button>${first?'':'<button class="btn ghost" value="cancel" formnovalidate>إلغاء</button>'}</div>
 ${first?'':`<hr><div class="acts"><button type="button" class="btn ghost" id="rt">💱 أسعار الصرف</button><button type="button" class="btn ghost" id="hp">ℹ️ مساعدة وتواصل</button><button type="button" class="btn ghost" id="ex">⬇️ نسخة احتياطية</button><button type="button" class="btn ghost" id="xl">📊 تصدير Excel</button><label class="btn ghost" style="margin:0">⬆️ استرجاع<input type="file" id="im" accept=".json" hidden></label></div><small>ملاحظة: بياناتك محفوظة على هالجهاز. خد نسخة احتياطية بشكل دوري.</small>`}
 <small>الإصدار ${APPV} · تطوير: م. علي إسماعيل شريدة</small></form>`;
 const f=$('form',dlg());
 f.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;await setSet('farmName',f.farm.value.trim());await setSet('ownerName',f.owner.value.trim());await setSet('rate',num(f.rate.value)||154.75);if(f.sa)await setSet('spAuto',f.sa.checked);renderHeader();toast('تم الحفظ ✔');render()};
 if(!first){$('#rt',dlg()).onclick=()=>openRates();$('#hp',dlg()).onclick=openHelp;$('#xl',dlg()).onclick=exportXlsx;
  $('#ex',dlg()).onclick=async()=>{const st={...S};delete st.spKey;delete st.spCache;delete st.spTry;delete st.spAutoKey;delete st.spAutoDate;const out={app:'farm',v:1,settings:st};for(const s of STORES)out[s]=await dbAll(s);
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='farm-backup-'+today()+'.json';a.click()};
  $('#im',dlg()).onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const j=JSON.parse(await file.text());if(j.app!=='farm')throw 0;if(!confirm('استرجاع النسخة بيستبدل كل البيانات الحالية. متأكد؟'))return;
    for(const s of STORES){await dbClr(s);for(const o of(j[s]||[]))await dbPut(s,o)}for(const k in(j.settings||{}))await setSet(k,j.settings[k]);UNDO.off=false;await loadAll();dlg().close();toast('تم الاسترجاع ✔');render()}catch(x){toast('الملف غير صالح')}}}
 showDlg()}

/* ===== فترة السحب ===== */
const addDays=(d,n)=>{const t=new Date(d+'T00:00:00');t.setDate(t.getDate()+n);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
function withdrawInfo(a){let best=null,nm='';D.treatments.forEach(t=>{const w=num(t.withdrawDays);if(!(w>0)||tKind(t)==='دفعة على الحساب')return;
 if(!(t.tag===a.tag||(t.tag==='الكل'&&present(a,t.date))))return;const u=addDays(t.date,w);if(!best||u>best){best=u;nm=t.name}});return best?{until:best,name:nm}:null}

