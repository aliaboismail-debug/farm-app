/* فاتورة بيع (من سجل بيع): معاينة صورة + مشاركة (واتساب) + حفظ + طباعة */
import {renderSaleInvoice} from '../services/saleinvoice.js';
import {cvBlob,downloadBlob,shareFiles,printDlg} from '../services/share.js';
import {itemsOf,saleNo,saleTotals} from '../domain/sales.js';
import {farmName,fmtD,num} from '../domain/format.js';
import {S} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {byNo} from '../domain/animals.js';
export const payText=s=>s.payType==='credit'?'البيع مؤجل — تاريخ الاستلام المتفق: '+fmtD(s.dueDate)+(s.received?' (تم الاستلام'+(s.receivedDate?' '+fmtD(s.receivedDate):'')+')':''):'البيع نقدي';
export function invoiceData(s){const L=itemsOf(s).sort(byNo),T=saleTotals(s);
 return{farm:farmName(),owner:(S.ownerName||'').trim(),phone:(S.ownerPhone||'').trim(),no:saleNo(s),date:fmtD(s.date),buyer:(s.buyer||'').trim(),payText:payText(s),
  rows:L.map((a,i)=>({n:i+1,tag:String(a.tag),kind:(a.type||'عجل')+(a.breed?' / '+a.breed:''),kg:num(a.saleWeight),syp:num(a.salePriceSYP),usd:num(a.salePriceSYP)&&num(a.saleRate)?num(a.salePriceSYP)/num(a.saleRate):0})),
  tot:T,perKg:num(s.perKg),rate:num(s.rate),note:s.note||''}}
export async function openSaleSheet(s,back){
 const L=itemsOf(s);if(!L.length)return toast('ما في حيوانات بهالبيع');
 dlg().innerHTML=`<div class="dl"><h3>${ic('print',22)} فاتورة بيع</h3><div id="siv" style="text-align:center"><small>عم تتجهّز الفاتورة...</small></div>
 <div class="acts noprint"><button class="btn" id="ivsh">${ic('share',18)} مشاركة</button><button class="btn ghost" id="ivsv">${ic('download',18)} حفظ كصورة</button><button class="btn ghost" id="ivpr">${ic('print',18)} طباعة</button><button class="btn ghost" id="ivcl">رجوع</button></div></div>`;
 showDlg();
 const make=async()=>renderSaleInvoice(invoiceData(s)),fname='invoice-'+saleNo(s)+'.png';
 const cv=await make(),im=new Image();im.src=cv.toDataURL('image/png');im.style.cssText='max-width:100%;border:1px solid #ccc;border-radius:8px';const b=$('#siv',dlg());if(b){b.innerHTML='';b.appendChild(im)}
 $('#ivsh',dlg()).onclick=async()=>{const bl=await cvBlob(await make()),r=await shareFiles([new File([bl],fname,{type:'image/png'})],'فاتورة بيع');if(r==='ok'||r==='cancel')return;downloadBlob(bl,fname);toast('المشاركة المباشرة مو متاحة: انحفظت الصورة، ابعتها من المعرض')};
 $('#ivsv',dlg()).onclick=async()=>{downloadBlob(await cvBlob(await make()),fname);toast('تم حفظ الصورة')};
 $('#ivpr',dlg()).onclick=printDlg;
 $('#ivcl',dlg()).onclick=()=>back?back():dlg().close()}
