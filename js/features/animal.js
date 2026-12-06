/* بطاقة الحيوان */
import {adg,buyUSD,isSold,profitBeforeFeed,saleUSD,treatUSDa,weightsOf,withdrawInfo} from '../domain/animals.js';
import {cowMilk} from '../domain/milk.js';
import {feedOf} from '../domain/mixes.js';
import {calvingDue,activeIns} from '../domain/breeding.js';
import {ic} from '../ui/icons.js';
import {dayDiff,esc,fmtD,sgn,today,usd} from '../domain/format.js';
import {D} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg} from '../ui/dom.js';
import {openForm} from './forms.js';
import {openQR} from './qr.js';
import {openSaleInvoice} from './invoice.js';
export function openAnimal(a){
 const w=weightsOf(a),g=adg(a),tr=D.treatments.filter(t=>t.tag===a.tag),pf=profitBeforeFeed(a),fd=feedOf(a);
 dlg().innerHTML=`<div class="dl"><h3>${esc(a.tag)} — ${esc(a.type||'')} ${esc(a.breed||'')}</h3>${a.photo?`<img class="th thl" data-tag="${esc(a.tag)}" src="${a.photo}" alt="">`:''}
 <div class="grid"><div class="card"><div class="n">${w.length?w[w.length-1].w:'—'}</div><div class="l">آخر وزن (كغ)</div></div>
 <div class="card"><div class="n">${g===null?'—':sgn(g)}</div><div class="l">زيادة الوزن اليومية (كغ)</div></div>
 <div class="card gold"><div class="n">${usd(buyUSD(a))}</div><div class="l">سعر الشراء</div></div>
 <div class="card gold"><div class="n">${usd(treatUSDa(a))}</div><div class="l">علاجات (تشمل حصته من «الكل»)</div></div>
 ${fd.usd>0?`<div class="card gold"><div class="n">${usd(fd.usd)}</div><div class="l">علف موزّع (${Math.round(fd.kg)} كغ)</div></div>`:''}
 ${isSold(a)?`<div class="card gold"><div class="n">${usd(saleUSD(a))}</div><div class="l">سعر البيع</div></div><div class="card ${pf<0?'red':''}"><div class="n">${usd(pf)}</div><div class="l">الربح قبل العلف</div></div>${fd.usd>0?`<div class="card ${pf-fd.usd<0?'red':''}"><div class="n">${usd(pf-fd.usd)}</div><div class="l">الربح بعد العلف الموزّع</div></div>`:''}`:''}</div>
 ${(()=>{const wi=withdrawInfo(a);return wi&&wi.until>today()?'<div class="note red">'+ic('lock',16)+' فترة سحب «'+esc(wi.name)+'» بتنتهي '+fmtD(wi.until)+' (باقي '+dayDiff(today(),wi.until)+' يوم). لا تبيع الحيوان قبلها.</div>':''})()}
 ${a.notes?'<div class="note">'+esc(a.notes)+'</div>':''}
 <small>الأوزان: ${w.map(x=>fmtD(x.date)+' = '+x.w).join(' ، ')||'لا يوجد'}</small>
 ${(()=>{const ins=D.inseminations.filter(i=>i.tag===a.tag).sort((x,y)=>x.date.localeCompare(y.date)),cv=D.calvings.filter(c=>c.tag===a.tag),ac=activeIns().filter(i=>i.tag===a.tag);return (ins.length||cv.length)?'<small>التلقيح: '+(ins.map(i=>fmtD(i.date)+' ('+esc(i.result||'بانتظار الفحص')+')').join(' ، ')||'لا يوجد')+'</small>'+(ac.length?'<div class="note">'+ic('heart',16)+' الولادة المتوقعة: '+fmtD(calvingDue(ac[ac.length-1].date))+'</div>':'')+(cv.length?'<small>الولادات: '+cv.map(c=>fmtD(c.date)+(c.calfTag?' ← '+esc(c.calfTag):'')).join(' ، ')+'</small>':''):''})()}
 ${(()=>{const c=cowMilk(a);return c?'<div class="note">'+ic('drop',16)+' <b>الحليب والعلف:</b> '+Math.round(c.kg)+' كغ حليب = '+usd(c.inc)+(c.hasFeed?' · علف موزّع '+usd(c.feed)+' · <b>الصافي '+usd(c.net)+'</b> · تكلفة علف الكغ '+usd(c.perKg):' · (سجّل توزيع علف لهالبقرة لحساب الصافي)')+'</div>':''})()}
 <small>العلاجات: ${tr.map(t=>fmtD(t.date)+' '+esc(t.name)).join(' ، ')||'لا يوجد'}</small>
 <div class="acts"><button class="btn" id="e1">${ic('edit',18)} تعديل</button><button class="btn gold" id="w1">${ic('scale',18)} وزنة</button><button class="btn ghost" id="q1">${ic('qr',18)} QR</button>${isSold(a)?`<button class="btn gold" id="iv1">${ic('print',18)} فاتورة بيع</button>`:''}<button class="btn ghost" id="c1">إغلاق</button></div></div>`;
 $('#c1',dlg()).onclick=()=>dlg().close();$('#q1',dlg()).onclick=()=>openQR(a);if($('#iv1',dlg()))$('#iv1',dlg()).onclick=()=>openSaleInvoice(a.tag);$('#e1',dlg()).onclick=()=>openForm('animals',a);
 $('#w1',dlg()).onclick=()=>{openForm('weights');$('form',dlg()).tag.value=a.tag};showDlg()}
