/* بطاقة الحيوان */
import {farmGain,fatKind,gainOf,gsgn,isCalfT,purposeOf} from '../domain/gain.js';
import {resizePhoto} from '../services/images.js';
import {buyUSD,isSold,profitBeforeFeed,saleUSD,treatUSDa,weightsOf,withdrawInfo} from '../domain/animals.js';
import {openDeadForm,costOf} from './lifecycle.js';
import {cowMilk} from '../domain/milk.js';
import {feedOf,rationParts} from '../domain/mixes.js';
import {plans,lbl,ROLE_NAMES} from '../domain/rplan.js';
import {planCalc,editCalfPlan} from './mealplan.js';
import {calvingDue,activeIns} from '../domain/breeding.js';
import {ic} from '../ui/icons.js';
import {dayDiff,esc,fmtD,num,sgn,today,usd} from '../domain/format.js';
import {dbAll,dbPut} from '../data/db.js';
import {toast} from '../ui/dom.js';
import {render} from '../ui/shell.js';
import {D} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg} from '../ui/dom.js';
import {openForm} from './forms.js';
import {openQR} from './qr.js';
import {openCertificate} from './certificate.js';
import {birthDateOf,calvingOf,damOf,sireOf} from '../domain/pedigree.js';
import {openSaleInvoice} from './invoice.js';
import {bindCur,curHTML} from './market.js';
const f2=v=>(Math.round(v*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});
export function openAnimal(a){
 const w=weightsOf(a),fk=fatKind(a),gi=fk?gainOf(a):null,fg=fk?farmGain():null,gg=fk?(fk==='calf'?fg.calves:fg.heifers):null,tr=D.treatments.filter(t=>t.tag===a.tag),pf=profitBeforeFeed(a),fd=feedOf(a);
 dlg().innerHTML=`<div class="dl"><h3>${esc(a.tag)} — ${esc(a.type||'')} ${esc(a.breed||'')} <small class="pill cash">${esc(purposeOf(a))}</small></h3>${a.photo?`<img class="th thl" id="ph1i" data-tag="${esc(a.tag)}" src="${a.photo}" alt="">`:'<img id="ph1i" class="thl" alt="" hidden>'}
 <div class="ph2"><label class="btn ghost sm">${ic('camera',16)} ${a.photo?'تغيير بالكاميرا':'تصوير'}<input type="file" accept="image/*" capture="environment" id="ph1c" hidden></label><label class="btn ghost sm">${ic('image',16)} ${a.photo?'تغيير من المعرض':'من المعرض'}<input type="file" accept="image/*" id="ph1g" hidden></label></div><div class="ph2" id="ph1s" hidden><button type="button" class="btn sm" id="ph1y">${ic('save',16)} اعتماد الصورة الجديدة</button><button type="button" class="btn ghost sm" id="ph1n">تراجع</button></div>
 <div class="grid"><div class="card"><div class="n">${w.length?w[w.length-1].w:'—'}</div><div class="l">آخر وزن (كغ)</div></div>
 ${fk?`<div class="card"><div class="n">${gi&&gi.adg!==null?sgn(gi.adg):'—'}</div><div class="l">زيادة الوزن اليومية (كغ) منذ ${gi?fmtD(gi.first.date):'أول وزن'}</div></div>
 <div class="card"><div class="n">${gi&&gi.recent?sgn(gi.recent.adg):'—'}</div><div class="l">آخر فترة (كغ/يوم)${gi&&gi.recent?' · '+gi.recent.days+' يوم':''}</div></div>
 <div class="card"><div class="n">${gi?gsgn(gi.gain):'—'}</div><div class="l">إجمالي زيادة الوزن (كغ)</div></div>`:''}
 <div class="card gold"><div class="n">${usd(buyUSD(a))}</div><div class="l">سعر الشراء</div></div>
 <div class="card gold"><div class="n">${usd(treatUSDa(a))}</div><div class="l">علاجات (تشمل حصته من «الكل»)</div></div>
 ${fd.usd>0?`<div class="card gold"><div class="n">${usd(fd.usd)}</div><div class="l">علف موزّع (${Math.round(fd.kg)} كغ)</div></div>`:''}
 <div class="card ${isSold(a)?'':'gold'}"><div class="n">${usd(buyUSD(a)+treatUSDa(a)+fd.usd)}</div><div class="l">التكلفة الإجمالية (شراء + علاجات + علف)</div></div>
 ${a.dead?`<div class="card red"><div class="n">نافق</div><div class="l">${fmtD(a.saleDate)}${a.deadCause?' — '+esc(a.deadCause):''} · الخسارة ${usd(costOf(a))}</div></div>`:isSold(a)?`${a.saleCond==='ستك'?'<div class="card red"><div class="n">ستك</div><div class="l">انباع مريض / ضعيف بسعر زهيد</div></div>':''}<div class="card gold"><div class="n">${usd(saleUSD(a))}</div><div class="l">سعر البيع</div></div><div class="card ${pf<0?'red':''}"><div class="n">${usd(pf)}</div><div class="l">الربح قبل العلف</div></div>${fd.usd>0?`<div class="card ${pf-fd.usd<0?'red':''}"><div class="n">${usd(pf-fd.usd)}</div><div class="l">الربح بعد العلف الموزّع</div></div>`:''}`:''}</div>
 ${(()=>{const d=damOf(a),s=sireOf(a),bd=birthDateOf(a),c=calvingOf(a);return d||s?'<div class="note">'+ic('cow',16)+' الأم: <b>'+esc(d||'غير مسجّلة')+'</b> · الأب: <b>'+esc(s||'غير مسجّل')+'</b>'+(bd?' · الولادة '+fmtD(bd):'')+(c&&c.calfHealth?' · صحتو وقت الولادة: '+esc(c.calfHealth):'')+'</div>':''})()}
 ${curHTML(a)}
 ${(()=>{const wi=withdrawInfo(a);return wi&&wi.until>today()?'<div class="note red">'+ic('lock',16)+' فترة سحب «'+esc(wi.name)+'» بتنتهي '+fmtD(wi.until)+' (باقي '+dayDiff(today(),wi.until)+' يوم). لا تبيع الحيوان قبلها.</div>':''})()}
 ${fk&&gg&&gg.adg!==null?'<div class="note">متوسط '+(fk==='calf'?'عجول':'بكيرات')+' التسمين بالمزرعة: <b>'+sgn(gg.adg)+'</b> كغ/يوم</div>':''}
 ${(a.purposeLog||[]).length?'<div class="note">تحويل الغرض: '+a.purposeLog.map(l=>fmtD(l.date)+' من «'+esc(l.from)+'» إلى «'+esc(l.to)+'»').join(' · ')+' <small>(التكاليف السابقة بقيت معو)</small></div>':''}
 ${a.notes?'<div class="note">'+esc(a.notes)+'</div>':''}
 ${(()=>{
  const sec=(t,n,body)=>`<details class="dsec"><summary><span>${t}</span><small>${n}</small></summary>${body}</details>`,none='<small>لا يوجد</small>';
  const ins=D.inseminations.filter(i=>i.tag===a.tag).sort((x,y)=>(x.date||'').localeCompare(y.date||'')),cv=D.calvings.filter(c=>c.tag===a.tag),ac=activeIns().filter(i=>i.tag===a.tag);
  const ml=D.milk.filter(m=>m.tag===a.tag).sort((x,y)=>(y.date||'').localeCompare(x.date||'')),rt=D.rations.filter(r=>r.tag===a.tag||r.tag==='الكل').sort((x,y)=>(y.date||'').localeCompare(x.date||''));
  const tl=tr.slice().sort((x,y)=>(y.date||'').localeCompare(x.date||''));
  return sec('الأوزان',w.length,w.length?'<div class="tbw"><table class="tb"><thead><tr><th>التاريخ</th><th>الوزن (كغ)</th></tr></thead><tbody>'+w.slice().reverse().map(x=>'<tr><td>'+fmtD(x.date)+'</td><td>'+x.w+'</td></tr>').join('')+'</tbody></table></div>':none)
  +sec('العلاجات والتطعيمات',tl.length,tl.length?tl.map(t=>'<div class="it">'+fmtD(t.date)+' · <b>'+esc(t.name||'')+'</b>'+(t.costUSD?' · '+usd(t.costUSD):'')+(t.nextDue?' · الجرعة القادمة '+fmtD(t.nextDue):'')+'</div>').join(''):none)
  +((isCalfT(a)&&!ins.length&&!cv.length)||a.type==='ثور'?'':sec('التلقيح والولادات',ins.length+cv.length,(ins.length||cv.length)?ins.map(i=>'<div class="it">تلقيح '+fmtD(i.date)+' ('+esc(i.result||'بانتظار الفحص')+')</div>').join('')+(ac.length?'<div class="note">'+ic('heart',16)+' الولادة المتوقعة: '+fmtD(calvingDue(ac[ac.length-1].date))+'</div>':'')+cv.map(c=>'<div class="it">ولادة '+fmtD(c.date)+(c.calfTag?' ← '+esc(c.calfTag):'')+(c.status==='نافق'?' (نافق)':'')+(c.calfHealth?' · المولود: '+esc(c.calfHealth):'')+(c.damState?' · الأم: '+esc(c.damState):'')+'</div>').join(''):none))
  +(ml.length||cowMilk(a)?sec('الحليب',ml.length,(()=>{const c=cowMilk(a);return (c?'<div class="note">'+ic('drop',16)+' '+Math.round(c.kg)+' كغ حليب = '+usd(c.inc)+(c.hasFeed?' · علف موزّع '+usd(c.feed)+' · <b>الصافي '+usd(c.net)+'</b> · تكلفة علف الكغ '+usd(c.perKg):' · (سجّل توزيع علف لحساب الصافي)')+'</div>':'')+ml.slice(0,30).map(m=>'<div class="it">'+fmtD(m.date)+' · '+m.kg+' كغ</div>').join('')})()):'')
  +(()=>{const pl=plans()[a.tag];if(!pl||!pl.active||isSold(a))return '';const r=planCalc(a,pl,today());if(!r.c.ok)return '';const T=['الأولى','الثانية','الثالثة','الرابعة','الخامسة'];return sec('خطة التغذية',f2(r.c.kg)+' كغ',`<div class="note">وزن ${f2(r.wa.w)} كغ · علف يومي كامل <b>${f2(r.c.kg)} كغ</b> · ${usd(r.dayUSD)}/يوم</div>`+r.ml.map(m=>`<div class="it"><b>الوجبة ${T[m.i]}</b> (${m.time}): ${m.parts.map(x=>lbl(x)+' '+f2(x.kg)+' كغ').join(' + ')} — ${usd(m.usd)}</div>`).join('')+`<button class="btn ghost sm" type="button" id="epl">${ic('edit',16)} تعديل وجبته</button>`)})()
  +sec('العلف الموزّع',rt.length,(fd.usd>0?'<div class="note">'+Math.round(fd.kg)+' كغ بتكلفة <b>'+usd(fd.usd)+'</b> لحد '+(isSold(a)?'البيع':'اليوم')+'</div>':'')+(rt.length?rt.map(r=>'<div class="it">من '+fmtD(r.date)+' · '+(rationParts(r)?rationParts(r).map(x=>esc(x.mix)+' '+x.kg).join(' + '):esc(r.mix||''))+' · '+(num(r.kgPerDay)>0?r.kgPerDay+' كغ/يوم':'توقف')+(r.auto?' (تلقائي)':'')+(r.tag==='الكل'?' (للكل)':'')+'</div>').join(''):none))
  +(a.att&&a.att.length?sec('المرفقات',a.att.length,'<small>'+a.att.length+' مرفق على سجل الحيوان</small>'):'')
 })()}
 <div class="acts"><button class="btn" id="e1">${ic('edit',18)} تعديل</button><button class="btn gold" id="w1">${ic('scale',18)} وزنة</button>${!isSold(a)&&!a.arch?`<button class="btn gold" id="t1">${ic('syringe',18)} علاج</button>`:''}<button class="btn ghost" id="q1">${ic('qr',18)} QR</button><button class="btn gold" id="ct1">${ic('print',18)} شهادة نسب</button>${!isSold(a)&&!a.arch?`<button class="btn ghost" id="dd1">${ic('alert',18)} تسجيل نفوق</button>`:''}${isSold(a)?`${a.dead?'':`<button class="btn gold" id="iv1">${ic('print',18)} فاتورة بيع</button>`}`:''}<button class="btn ghost" id="c1">إغلاق</button></div></div>`;
 $('#c1',dlg()).onclick=()=>dlg().close();if($('#ar1',dlg()))$('#ar1',dlg()).onclick=async()=>{if(a.arch)delete a.arch;else a.arch=1;await dbPut('animals',a);D.animals=await dbAll('animals');dlg().close();toast(a.arch?'انأرشف':'رجع للمزرعة');render()};$('#q1',dlg()).onclick=()=>openQR(a);$('#ct1',dlg()).onclick=()=>openCertificate(a.tag);if($('#dd1',dlg()))$('#dd1',dlg()).onclick=()=>openDeadForm(a.tag);if($('#iv1',dlg()))$('#iv1',dlg()).onclick=()=>openSaleInvoice(a.tag);$('#e1',dlg()).onclick=()=>openForm('animals',a);
 if($('#epl',dlg()))$('#epl',dlg()).onclick=()=>{dlg().close();editCalfPlan(a.tag)};$('#w1',dlg()).onclick=()=>{openForm('weights');$('form',dlg()).tag.value=a.tag};if($('#t1',dlg()))$('#t1',dlg()).onclick=()=>openForm('treatments',undefined,a.tag);
 {let stg=null;const im=$('#ph1i',dlg()),bx=$('#ph1s',dlg()),old=a.photo||'';
  const pick=async fl=>{if(!fl)return;try{stg=await resizePhoto(fl);im.src=stg;im.hidden=false;bx.hidden=false}catch(x){toast('ما قدرت أقرأ الصورة')}};
  $('#ph1c',dlg()).onchange=e=>{pick(e.target.files[0]);e.target.value=''};$('#ph1g',dlg()).onchange=e=>{pick(e.target.files[0]);e.target.value=''};
  $('#ph1n',dlg()).onclick=()=>{stg=null;bx.hidden=true;if(old)im.src=old;else{im.removeAttribute('src');im.hidden=true}};
  $('#ph1y',dlg()).onclick=async()=>{if(!stg)return;const cur=D.animals.find(x=>x.tag===a.tag)||a;cur.photo=stg;await dbPut('animals',cur);D.animals=await dbAll('animals');toast('انحفظت الصورة');render();openAnimal(D.animals.find(x=>x.tag===a.tag)||cur)}}
 bindCur(dlg(),a,n=>openAnimal(n));
 showDlg()}
