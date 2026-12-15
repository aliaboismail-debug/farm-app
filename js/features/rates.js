/* أسعار الصرف وجلب السعر */
import {dbAll,dbPut,setSet} from '../data/db.js';
import {ic} from '../ui/icons.js';
import {esc,fmtD,num,syp,today} from '../domain/format.js';
import {curRate} from '../domain/rates.js';
import {spFetch} from '../services/sptoday.js';
import {D,S} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {render,renderHeader} from '../ui/shell.js';
import {openForm} from './forms.js';
export function openRates(){
 const all=D.rates.slice().sort((a,b)=>b.date.localeCompare(a.date)),l=all.slice(0,15).map((r,i)=>({r,d:all[i+1]?num(r.rate)-num(all[i+1].rate):null}));
 dlg().innerHTML=`<div class="dl"><h3>${ic('dollar',22)} أسعار الصرف</h3><div class="kpis" style="grid-template-columns:1fr 1fr"><div class="kpi"><small>السعر الحالي المعتمد</small><b>${syp(curRate())}</b></div><div class="kpi"><small>عدد الأسعار المسجلة</small><b>${all.length}</b></div></div><small class="lh">بيتعبّى تلقائياً بخانة سعر الصرف حسب تاريخ الشراء والبيع.</small>
 <div class="list">${l.map(({r,d})=>`<div class="row"><div class="ico">${ic('dollar',20)}</div><div class="main"><b>${fmtD(r.date)}</b></div><div class="amt"><b>${syp(r.rate)}</b>${d!==null&&Math.abs(d)>0.0001?`<span class="pill ${d>0?'late':'pay'}">${ic('trend',13)}${d>0?'+':''}${Math.round(d*100)/100}</span>`:''}</div><button class="btn ghost sm ebtn" data-r="${r.id}" aria-label="تعديل">${ic('edit',18)}</button></div>`).join('')||'<p class="empty">ما في أسعار مسجلة. بنستعمل الافتراضي.</p>'}</div>
 <div class="acts stk"><button class="btn" id="rf">${ic('refresh',18)} جلب سعر اليوم</button><button class="btn gold" id="ra">${ic('plus',18)} سعر جديد</button><button class="btn ghost" id="rc">إغلاق</button></div></div>`;
 $('#rf',dlg()).onclick=()=>openFetchRate();$('#rc',dlg()).onclick=()=>dlg().close();$('#ra',dlg()).onclick=()=>openForm('rates');
 dlg().onclick=e=>{const b=e.target.closest('[data-r]');if(b)openForm('rates',D.rates.find(x=>x.id==b.dataset.r))};showDlg()}
export function openFetchRate(){
 dlg().innerHTML=`<form class="dl" autocomplete="off"><h3>${ic('refresh',22)} جلب سعر الدولار</h3>
 <div class="note">المصدر: SPToday (سوق دمشق). الطلبات المجانية 100 بالشهر، فبنخزّن آخر سعر ولا نطلب إلا بالضغط.</div>
 <div class="f"><label>مفتاح SPToday (على جهازك بس)</label><input name="key" type="password" autocomplete="off" value="${esc(S.spKey||'')}" placeholder="الصق المفتاح هون"></div>
 <div id="spo"></div>
 <div class="acts stk"><button class="btn" id="spg" type="submit">${ic('refresh',18)} جلب السعر</button><button class="btn ghost" type="button" id="spc">رجوع</button></div></form>`;
 const f=$('form',dlg()),o=$('#spo',dlg());
 $('#spc',dlg()).onclick=()=>openRates();
 const show=(d,cached)=>{o.innerHTML=`<div class="sum"><div>شراء: <b>${syp(d.buy)}</b></div><div>مبيع: <b>${syp(d.sell)}</b></div><small>${d.at?'تحديث الموقع: '+esc(String(d.at).replace('T',' ').slice(0,16)):''}${d.left!=null&&d.left!==''?' · المتبقي من الطلبات: '+esc(d.left):''}${cached?' · (من الذاكرة)':''}</small></div>
  <div class="f"><label>السعر اللي بدك تعتمده (ل.س مقابل 1$)</label><input name="v" type="number" step="any" autocomplete="off" value="${d.sell}"></div>
  <div class="acts"><button class="btn gold" type="button" id="spa">${ic('check',18)} اعتماد وحفظ</button></div>`;
  $('#spa',dlg()).onclick=async()=>{const v=num(f.v.value);if(!(v>0))return toast('اكتب سعر صحيح');if((v<50||v>1000)&&!confirm('السعر '+v+' يبدو غير منطقي بالليرة الجديدة. متأكد؟'))return;
   let rec=D.rates.find(x=>x.date===today())||{};rec.date=today();rec.rate=v;rec.auto=v===d.sell?1:0;await dbPut('rates',rec);D.rates=await dbAll('rates');await setSet('rate',v);renderHeader();render();toast('تم اعتماد السعر');openRates()}};
 const c=S.spCache;if(c&&Date.now()-c.ts<3*3600e3)show(c,true);
 f.onsubmit=async e=>{e.preventDefault();const k=f.key.value.trim();if(!k)return toast('الصق المفتاح أولاً');const b=$('#spg',dlg());b.disabled=true;b.textContent='جارٍ الجلب…';o.innerHTML='';
  try{const d=await spFetch(k);await setSet('spKey',k);await setSet('spCache',d);show(d,false)}catch(x){o.innerHTML='<div class="note" style="border-color:#c0392b">'+ic('alert',16)+' '+esc(x.message)+'<br>بتقدر تدخل السعر يدوي من «سعر جديد».</div>'}
  b.disabled=false;b.innerHTML=ic('refresh',18)+' جلب السعر'};
 showDlg()}
let spBusy=false;
export async function spAuto(){
 if(spBusy)return;spBusy=true;
 try{if(!S.spKey||S.spAuto===false||!navigator.onLine)return;
  const h=new Date().getHours(),slot=h>=14?2:h>=6?1:0;if(!slot)return;
  const t=today(),key=t+'#'+slot;if(S.spAutoKey===key)return;
  const ex=D.rates.find(x=>x.date===t);
  if(ex&&!ex.auto){await setSet('spAutoKey',key);return}
  if(S.spTry&&Date.now()-S.spTry<20*60e3)return;
  await setSet('spTry',Date.now());
  const d=await spFetch(S.spKey);const v=d.sell;if(!(v>=50&&v<=1000))return;
  D.rates=await dbAll('rates');
  const rec=D.rates.find(x=>x.date===t)||{};if(rec.id&&!rec.auto){await setSet('spAutoKey',key);return}
  rec.date=t;rec.rate=v;rec.auto=1;await dbPut('rates',rec);D.rates=await dbAll('rates');
  await setSet('rate',v);await setSet('spCache',d);await setSet('spAutoKey',key);renderHeader();render();toast('تم تحديث سعر الدولار: '+syp(v))}catch(e){}finally{spBusy=false}}
