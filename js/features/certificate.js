/* نافذة شهادة الميلاد والنسب: عرض ومشاركة وحفظ وطباعة */
import {birthDateOf,byTag,calvingOf,certNo,damOf,freemartin,milk305,parityOf,sexOf,tree,twinsOf} from '../domain/pedigree.js';
import {noOf} from '../domain/animals.js';
import {farmName,fmtD,num,today} from '../domain/format.js';
import {penName} from '../domain/pens.js';
import {preloadPhotos} from '../services/images.js';
import {renderCertificate} from '../services/certificate.js';
import {qrFor} from '../services/qr-cards.js';
import {cvBlob,downloadBlob,printDlg,shareFiles} from '../services/share.js';
import {S} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
const NA='غير مسجّل';
export function certData(a){
 const c=calvingOf(a),bd=birthDateOf(a),has=v=>v!==undefined&&v!==null&&v!=='';
 const idRows=[['رقم القرط / الوسم',a.tag],['رقم الحيوان بالمزرعة',noOf(a)??NA],['الجنس',sexOf(a)||NA],['تاريخ الولادة',bd?fmtD(bd):NA],['السلالة',(a.breed||NA)+(c&&num(c.purity)>0?' ('+num(c.purity)+'%)':'')],['اللون والعلامات',a.color||(c&&c.color)||NA]];
 /* خانات الولادة الفاضية ما بتظهر */
 const birthRows=c?[['البطن (المسجّل بالمزرعة)',parityOf(c)||''],['نوع الولادة',c.birthType||(twinsOf(c).length?'توأم':'')],['سهولة الولادة',c.ease],['وزن الولادة',num(c.calfWeight)>0?c.calfWeight+' كغ':''],['وقت الولادة',c.birthTime],['تاريخ تركيب القرط',c.tagDate?fmtD(c.tagDate):''],['السرسوب',[num(c.colostrumL)>0?c.colostrumL+' لتر':'',c.colostrumTime?'الساعة '+c.colostrumTime:''].filter(Boolean).join(' · ')],['الأم الحاضنة',c.geneticDam&&c.geneticDam!==c.tag?c.tag:'']].filter(r=>has(r[1])):[];
 const dam=damOf(a),m=dam?milk305(dam):null;
 return{farm:farmName(),owner:S.ownerName||'',phone:S.ownerPhone||'',no:certNo(a),date:fmtD(today()),photo:a.photo||'',idRows,birthRows,
  warn:c&&freemartin(c)&&sexOf(a)==='أنثى'?'تنبيه Freemartin: أنثى من توأم مع ذكر، وغالباً ما بتحمل. لازم فحص بيطري.':'',
  tree:tree(a.tag),nodeText:n=>n.tag?[n.tag,n.animal?[n.animal.type,n.animal.breed].filter(Boolean).join(' · '):'']:[NA,''],
  pen:a.pen?penName(a.pen):'',damMilk:m?'حليب الأم '+dam+' المسجّل '+(m.done?'بأول 305 يوم':'من الولادة لهلأ')+': '+Math.round(m.kg).toLocaleString('en-US')+' كغ ('+m.n+' تسجيل)':''}}
export async function openCertificate(tag){
 const a=byTag(tag);if(!a)return toast('ما لقيت الحيوان «'+tag+'» بالتطبيق');
 await preloadPhotos([a]);const o=certData(a);o.qr=qrFor(a,300);
 const cv=await renderCertificate(o),name='certificate-'+o.no+'.png';
 dlg().innerHTML=`<div class="dl" id="certd"><h3 class="noprint">${ic('print',22)} شهادة ${a.tag.replace(/</g,'')}</h3><img class="certimg" alt="شهادة ميلاد ونسب" style="width:100%;border:1px solid #ccc;border-radius:8px">
 <small class="noprint">المعلومات الناقصة بتضيفها من «تعديل» على الحيوان أو على سجل الولادة.</small>
 <div class="acts stk"><button class="btn" id="cts">${ic('share',18)} مشاركة</button><button class="btn gold" id="ctd">${ic('download',18)} حفظ صورة</button><button class="btn ghost" id="ctp">${ic('print',18)} طباعة</button><button class="btn ghost" id="ctc">إغلاق</button></div></div>`;
 $('.certimg',dlg()).src=cv.toDataURL('image/png');
 const save=async()=>{downloadBlob(await cvBlob(cv),name);toast('انحفظت الشهادة بمجلد التنزيلات')};
 $('#ctd',dlg()).onclick=save;$('#ctp',dlg()).onclick=printDlg;$('#ctc',dlg()).onclick=()=>dlg().close();
 $('#cts',dlg()).onclick=async()=>{const b=await cvBlob(cv),r=await shareFiles([new File([b],name,{type:'image/png'})],'شهادة نسب '+a.tag);if(r===false)await save()};
 showDlg()}
