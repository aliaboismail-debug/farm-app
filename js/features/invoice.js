/* فاتورة بيع حيوان (أو عدة حيوانات لنفس المشتري بنفس اليوم): طباعة / PDF، والتكلفة والربح اختياري (للمالك فقط) */
import {buyUSD,isSold,lastW,profitBeforeFeed,saleUSD,treatUSDa} from '../domain/animals.js';
import {esc,farmName,fmtD,num,syp,usd} from '../domain/format.js';
import {printDlg} from '../services/share.js';
import {D,S} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {openSaleSheet} from './saleinv.js';
const opt={group:true,profit:false,note:''};
const nm=s=>String(s||'').trim();
export function saleGroup(a,group=true){const sold=D.animals.filter(isSold);return group?sold.filter(x=>nm(x.buyer)===nm(a.buyer)&&x.saleDate===a.saleDate):[a]}
export function openSaleInvoice(tag){
 const a=D.animals.find(x=>x.tag===tag);if(!a||!isSold(a)){toast('هاد الحيوان مو مباع');return}
 {const sl=a.saleId&&(D.sales||[]).find(x=>x.id===a.saleId);if(sl)return openSaleSheet(sl)}
 const L=saleGroup(a,opt.group).sort((x,y)=>String(x.tag).localeCompare(String(y.tag),'en',{numeric:true})),many=saleGroup(a,true).length>1;
 const sypT=L.reduce((s,x)=>s+num(x.salePriceSYP),0),usdT=L.reduce((s,x)=>s+saleUSD(x),0),missing=L.filter(x=>!(num(x.salePriceSYP)>0));
 const kgT=L.reduce((s,x)=>s+num(x.saleWeight),0),buyT=L.reduce((s,x)=>s+buyUSD(x),0),trT=L.reduce((s,x)=>s+treatUSDa(x),0),pfT=L.reduce((s,x)=>s+(profitBeforeFeed(x)||0),0);
 const no='ف-'+a.saleDate.replace(/-/g,'')+'-'+String(a.tag).replace(/\s+/g,'');
 {const ae=document.activeElement;if(ae&&ae.blur&&dlg().contains(ae))ae.blur()}
 dlg().innerHTML=`<div class="dl" id="stm"><h3>${ic('print',22)} فاتورة بيع</h3>
 ${many?`<label class="chk noprint"><input type="checkbox" id="ivg" ${opt.group?'checked':''}> شمل كل الحيوانات المباعة لـ «${esc(nm(a.buyer)||'نفس المشتري')}» بنفس اليوم (${saleGroup(a,true).length})</label>`:''}
 <label class="chk noprint"><input type="checkbox" id="ivp" ${opt.profit?'checked':''}> طباعة التكلفة والربح بالفاتورة (للمالك فقط — الأفضل تركها بدون)</label>
 <div class="f noprint"><label>ملاحظة بالفاتورة (اختياري)</label><input id="ivn" autocomplete="off" value="${esc(opt.note)}"></div>
 <div class="pt"><b>${esc(farmName())}</b>${S.ownerName?'<br>المالك: '+esc(S.ownerName):''}<br>فاتورة بيع رقم: <b>${esc(no)}</b><br>التاريخ: <b>${fmtD(a.saleDate)}</b><br>المشتري: <b>${esc(nm(a.buyer)||'—')}</b></div>
 ${missing.length?`<div class="note red noprint">${ic('alert',16)} ما في سعر بيع مسجّل لـ ${missing.map(x=>esc(x.tag)).join('، ')}. عدّل الحيوان وسجّل سعر البيع.</div>`:''}
 <div class="tbw"><table class="tb"><tr><th>#</th><th>الوسم</th><th>النوع / السلالة</th><th>الوزن كغ</th><th>السعر ل.س</th><th>سعر الصرف</th><th>$</th></tr>
 ${L.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.tag)}</td><td>${esc(x.type||'')}${x.breed?' / '+esc(x.breed):''}</td><td>${num(x.saleWeight)?num(x.saleWeight):(lastW(x)?'≈'+lastW(x).w:'—')}</td><td>${num(x.salePriceSYP)?num(x.salePriceSYP).toLocaleString('en-US',{maximumFractionDigits:2}):'—'}</td><td>${num(x.saleRate)||'—'}</td><td>${num(x.salePriceSYP)&&num(x.saleRate)?saleUSD(x).toFixed(2):'—'}</td></tr>`).join('')}
 <tr><th colspan="3">الإجمالي (${L.length})</th><th>${kgT||''}</th><th>${sypT.toLocaleString('en-US',{maximumFractionDigits:2})}</th><th></th><th>${usdT.toFixed(2)}</th></tr></table></div>
 <div class="sum"><div class="due">المبلغ الإجمالي: ${syp(sypT)} ≈ ${usd(usdT)}</div></div>
 ${opt.note?`<p>${esc(opt.note)}</p>`:''}
 <div class="pt" style="display:flex;justify-content:space-between;margin-top:26px"><span>توقيع البائع: ____________</span><span>توقيع المشتري: ____________</span></div>
 <div class="cmp ${opt.profit?'':'noprint'}"><b>للمالك: التكلفة والربح</b><br>سعر الشراء: <b>${usd(buyT)}</b> · علاج وتلقيح: <b>${usd(trT)}</b> · الربح قبل العلف: <b>${usd(pfT)}</b></div>
 <div class="acts noprint"><button class="btn" id="ivpr">${ic('print',18)} طباعة / PDF</button><button class="btn ghost" id="ivc">إغلاق</button></div></div>`;
 const rr=()=>openSaleInvoice(tag);
 const g=$('#ivg',dlg());if(g)g.onchange=e=>{opt.group=e.target.checked;rr()};
 $('#ivp',dlg()).onchange=e=>{opt.profit=e.target.checked;rr()};
 $('#ivn',dlg()).onchange=e=>{opt.note=e.target.value.trim();rr()};
 $('#ivpr',dlg()).onclick=printDlg;$('#ivc',dlg()).onclick=()=>dlg().close();
 showDlg()}
