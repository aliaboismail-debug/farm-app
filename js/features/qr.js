/* باركود الحيوانات: عرض، ورقة طباعة، مسح */
import {dbAll,dbPut,req,tx} from '../data/db.js';
import {ic} from '../ui/icons.js';
import {byNo,isSold,noOf} from '../domain/animals.js';
import {esc,stamp,today} from '../domain/format.js';
import {preloadPhotos} from '../services/images.js';
import {qrBlob,qrFor,qrName,zipQR} from '../services/qr-cards.js';
import {downloadBlob,printDlg,shareFiles} from '../services/share.js';
import {D} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {openAnimal} from './animal.js';
export async function openQR(a,fresh){
 await preloadPhotos([a]);const c=qrFor(a,720);
 dlg().innerHTML=`<div class="dl" id="qrd"><h3>${ic('qr',22)} باركود ${esc(a.tag)}</h3>${fresh?'<div class="note">انحفظ الحيوان. هاد باركوده.</div>':''}
 <img class="qrimg" alt="QR" src="${c.toDataURL('image/png')}">
 <small class="noprint">الباركود فيه الرقم بس. المعلومات بتطلع لما تمسحو من التطبيق. ${a.photo?'':'أضف صورة الحيوان من «تعديل» وبتظهر بنص الباركود. '}</small>
 <div class="acts stk"><button class="btn" id="qs">${ic('share',18)} مشاركة</button><button class="btn gold" id="qd">${ic('download',18)} حفظ صورة</button><button class="btn ghost" id="qp">${ic('print',18)} طباعة</button><button class="btn ghost" id="qc">إغلاق</button></div></div>`;
 $('#qc',dlg()).onclick=()=>dlg().close();$('#qp',dlg()).onclick=printDlg;
 $('#qd',dlg()).onclick=async e=>{const b=e.currentTarget;if(b.disabled)return;b.disabled=true;setTimeout(()=>{b.disabled=false},2000);downloadBlob(await qrBlob(a),qrName(a));toast('انحفظت صورة الباركود «'+qrName(a)+'» بمجلد التنزيلات')};
 $('#qs',dlg()).onclick=async()=>{const b=await qrBlob(a);const f=new File([b],qrName(a),{type:'image/png'});const r=await shareFiles([f],'باركود '+a.tag);if(r===false){downloadBlob(b,qrName(a));toast('المشاركة غير متاحة هون، انحفظت الصورة')}};
 showDlg()}
export async function openQRSheet(){
 const st=openQRSheet.st||(openQRSheet.st={f:'in',sel:null});
 const list=D.animals.filter(a=>!a.arch&&(st.f==='all'||(st.f==='sold'?isSold(a):!isSold(a)))).sort(byNo);
 await preloadPhotos(list);
 if(!st.sel)st.sel=new Set(list.filter(a=>!a.qrPrinted).map(a=>a.tag));
 const vis=new Set(list.map(a=>a.tag));st.sel=new Set([...st.sel].filter(t=>vis.has(t)));
 dlg().innerHTML=`<div class="dl" id="qrd"><h3>${ic('qr',22)} باركودات الحيوانات (${list.length})</h3>
 <div class="seg noprint">${[['in','الحالية'],['sold','المباعة'],['all','الكل']].map(([v,l])=>`<button type="button" data-f="${v}" class="${st.f===v?'on':''}">${l}</button>`).join('')}</div>
 <div class="selbar noprint" style="position:static"><b id="qn"></b><button type="button" class="btn sm" id="qa">${ic('select',16)} الكل</button><button type="button" class="btn sm gold" id="qu">غير المطبوعة</button><button type="button" class="btn ghost sm" id="qx">إلغاء التحديد</button></div>
 <small class="noprint">اضغط على الباركود لتحديده. بعد الطباعة أو المشاركة بيتعلّم «مطبوع» (وبتقدر ترجّعه بزر «إزالة علامة مطبوع» أو بزر «تراجع»).</small>
 <div class="qrg">${list.map(a=>`<div class="qrc ${st.sel.has(a.tag)?'on':''}" data-tag="${esc(a.tag)}"><img alt="${esc(a.tag)}" src="${qrFor(a,420).toDataURL('image/png')}"><span class="pb">${a.qrPrinted?ic('check',13)+' مطبوع':'جديد'}</span></div>`).join('')||'<p class="empty">ما في حيوانات بهالقسم</p>'}</div>
 <div class="acts stk"><button class="btn" id="qp">${ic('print',18)} طباعة المحدد</button><button class="btn gold" id="qsa">${ic('share',18)} مشاركة المحدد</button><button class="btn ghost" id="qzp">${ic('zip',18)} ZIP</button><button class="btn ghost" id="qun">${ic('undo',18)} إزالة علامة مطبوع</button><button class="btn ghost" id="qc">إغلاق</button></div></div>`;
 const d=dlg(),selList=()=>list.filter(a=>st.sel.has(a.tag)),cnt=()=>{$('#qn',d).textContent='المحدد: '+st.sel.size+' من '+list.length;$('#qp',d).innerHTML=ic('print',18)+' طباعة ('+st.sel.size+')';$('#qsa',d).innerHTML=ic('share',18)+' مشاركة ('+st.sel.size+')'};
 const paint=()=>{d.querySelectorAll('.qrc').forEach(c=>c.classList.toggle('on',st.sel.has(c.dataset.tag)));cnt()};cnt();
 d.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{st.f=b.dataset.f;st.sel=null;openQRSheet()});
 d.querySelectorAll('.qrc').forEach(c=>c.onclick=()=>{const t=c.dataset.tag;st.sel.has(t)?st.sel.delete(t):st.sel.add(t);paint()});
 $('#qa',d).onclick=()=>{list.forEach(a=>st.sel.add(a.tag));paint()};
 $('#qu',d).onclick=()=>{st.sel=new Set(list.filter(a=>!a.qrPrinted).map(a=>a.tag));paint()};
 $('#qx',d).onclick=()=>{st.sel.clear();paint()};
 $('#qc',d).onclick=()=>d.close();
 const setMark=async(v,part)=>{const rest=part?selList().filter(a=>!part.includes(a)).map(a=>a.tag):[];for(const a of (part||selList())){const o=await req(tx('animals').get(a.id));if(v)o.qrPrinted=today();else delete o.qrPrinted;await dbPut('animals',o)}D.animals=await dbAll('animals');st.sel=new Set(rest);openQRSheet()};
 $('#qp',d).onclick=()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');printDlg();setTimeout(()=>{if(confirm('هل انطبعت الباركودات المحددة؟ (بعلّمها «مطبوع»، وبتقدر ترجّع)'))setMark(true)},900)};
 $('#qun',d).onclick=()=>{if(!st.sel.size)return toast('حدد الباركودات اللي بدك تشيل منها علامة «مطبوع»');setMark(false)};
 $('#qzp',d).onclick=async()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');toast('جارٍ التجهيز…');const zn='barcodes-'+today()+'-'+stamp()+'.zip';downloadBlob(await zipQR(selList()),zn);toast('انحفظ الملف «'+zn+'» بمجلد التنزيلات')};
 $('#qsa',d).onclick=async()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');const all=selList(),sl=all.slice(0,10);
  const blobs=await Promise.all(sl.map(qrBlob)),files=sl.map((a,i)=>new File([blobs[i]],qrName(a),{type:'image/png'}));
  const r=await shareFiles(files,'باركودات المزرعة');
  if(r==='ok'){await setMark(true,sl);if(all.length>10)toast('انشارك '+sl.length+' باركود (كروم بيسمح بـ 10 بالمرة). باقي '+(all.length-10)+' محدد — اضغط مشاركة مرة تانية')}else if(r===false){if(confirm('المشاركة مو متاحة هون. تحفظهم ZIP؟'))$('#qzp',d).click()}};
 showDlg();
 (async()=>{for(const a of list){if(!d.open)return;await qrBlob(a);await new Promise(r=>setTimeout(r,0))}})()}
let scanStream=null;
function stopScan(){if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}}
export async function openScan(){
 const canCam=window.isSecureContext&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia;
 let camErr=null;
 const camP=canCam?navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}}).catch(e=>{camErr=e;return null}):null;
 dlg().innerHTML=`<div class="dl"><h3>${ic('camera',22)} مسح باركود حيوان</h3><div id="scmsg" class="note">جارٍ تشغيل الكاميرا...</div><video id="scv" playsinline muted style="width:100%;border-radius:12px;background:#000;aspect-ratio:4/3;object-fit:cover"></video>
 <div class="f"><label>أو اكتب رقم الحيوان (مثلاً 16 أو E116)</label><input id="scn" autocomplete="off"></div>
 <div class="acts stk"><button class="btn" id="scg" autofocus>${ic('search',18)} فتح</button><button class="btn ghost" id="scc">إغلاق</button></div></div>`;
 const find=txt=>{const m=String(txt).match(/^FARM:(.+)$/);const t=(m?m[1]:String(txt)).trim();return D.animals.find(a=>a.tag===t)||D.animals.find(a=>String(noOf(a))===t)||D.animals.find(a=>a.tag.toLowerCase()===t.toLowerCase())};
 const go=a=>{stopScan();openAnimal(a)};
 const goPen=txt=>{const m=String(txt).match(/^PEN:(\d+)$/);if(!m)return false;stopScan();import('./pens.js').then(x=>x.openPen(+m[1]));return true};
 $('#scc',dlg()).onclick=()=>dlg().close();
 $('#scg',dlg()).onclick=()=>{if(goPen($('#scn',dlg()).value))return;const a=find($('#scn',dlg()).value);a?go(a):toast('ما لقيت هالرقم')};
 $('#scn',dlg()).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#scg',dlg()).click()}};
 dlg().addEventListener('close',stopScan,{once:true});
 showDlg();const msg=$('#scmsg',dlg()),hv=()=>{$('#scv',dlg()).style.display='none'};
 if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent='الكاميرا بتشتغل بس على رابط HTTPS. اكتب الرقم.';hv();return}
 /* قارئ الباركود: Chrome المدمج إذا اشتغل، وإلا قارئ jsQR المحلي (بدون إنترنت وبدون خدمات Google) */
 let det=null;if('BarcodeDetector' in window){try{det=new BarcodeDetector({formats:['qr_code']})}catch{det=null}}
 try{const st=await camP;if(!st)throw camErr||new Error('cam');if(!dlg().open){st.getTracks().forEach(t=>t.stop());return}scanStream=st;
  const v=$('#scv',dlg());v.srcObject=scanStream;await v.play();msg.textContent='وجّه الكاميرا عالباركود';
  let jq=null,cv=null,cx=null;
  const viaJs=async()=>{if(!jq){await import('../vendor/jsqr.js');jq=window.jsQR;cv=document.createElement('canvas');cx=cv.getContext('2d',{willReadFrequently:true})}
   const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return null;const sc=Math.min(1,640/w);cv.width=Math.round(w*sc);cv.height=Math.round(h*sc);cx.drawImage(v,0,0,cv.width,cv.height);
   const im=cx.getImageData(0,0,cv.width,cv.height),r=jq(im.data,im.width,im.height,{inversionAttempts:'attemptBoth'});return r?r.data:null};
  const tick=async()=>{if(!scanStream)return;try{let raw=null;
    if(det){try{const r=await det.detect(v);if(r.length)raw=r[0].rawValue}catch{det=null}}
    if(!raw&&!det)raw=await viaJs();
    if(raw){if(goPen(raw))return;const a=find(raw);if(a)return go(a);msg.textContent='باركود غير معروف: '+raw}}catch(e){/* */}setTimeout(tick,det?300:400)};tick()}
 catch(e){hv();const n=e&&e.name;msg.textContent=n==='NotAllowedError'||n==='SecurityError'?'ما في إذن للكاميرا. فعّلها من إعدادات الموقع بالمتصفح (الأذونات ← الكاميرا) وبعدين افتح التطبيق من جديد. أو اكتب الرقم.':n==='NotFoundError'||n==='OverconstrainedError'?'ما لقيت كاميرا بالجهاز. اكتب الرقم.':n==='NotReadableError'||n==='AbortError'?'الكاميرا مشغولة بتطبيق تاني. سكّر التطبيقات التانية وجرّب، أو اكتب الرقم.':'ما قدرت أفتح الكاميرا ('+(n||'خطأ غير معروف')+'). اكتب الرقم بالخانة تحت.'}}
