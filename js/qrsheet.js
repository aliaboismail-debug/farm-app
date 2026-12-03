'use strict';
/* ===== باركود QR للحيوانات ===== */
const APPV='2.2';
/* ===== صور الحيوانات (للباركود والقائمة) ===== */
const PIMG=new Map();
function loadImg(src){return new Promise(r=>{if(!src)return r(null);if(PIMG.has(src))return r(PIMG.get(src));const i=new Image();i.onload=()=>{PIMG.set(src,i);r(i)};i.onerror=()=>r(null);i.src=src})}
async function preloadPhotos(list){for(const a of list)if(a.photo)await loadImg(a.photo)}
function resizePhoto(file,max=640,q=0.82){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const sc=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*sc);c.height=Math.round(i.height*sc);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',q))};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u})}
function openPhoto(a){if(!a||!a.photo)return;
 dlg().innerHTML=`<div class="dl"><h3>📷 ${esc(a.tag)}</h3><img class="bigph" src="${a.photo}" alt=""><div class="acts stk"><button class="btn ghost" id="pc">إغلاق</button></div></div>`;
 $('#pc',dlg()).onclick=()=>dlg().close();showDlg()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.th');if(!t)return;e.stopPropagation();e.preventDefault();openPhoto(D.animals.find(a=>a.tag===t.dataset.tag))},true);

/* ===== باركود QR للحيوانات ===== */
const kindOf=a=>/بقر|بكير/.test(a.type||'')?'cow':'calf';
const qrText=a=>'FARM:'+a.tag;
function qrFor(a,px){const n=noOf(a);return qrCanvas(qrText(a),{px:px||720,kind:kindOf(a),label:n!==null?n:a.tag,img:a.photo?PIMG.get(a.photo):null,caption:[farmName(),(n!==null?'#'+n+' · ':'')+a.tag+(a.type?' · '+a.type:'')]})}
const cvBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));
const qrName=a=>'QR-'+(noOf(a)!==null?noOf(a)+'-':'')+String(a.tag).replace(/[^A-Za-z0-9؀-ۿ_-]/g,'_')+'.png';
const qrBlobs=new Map();
const qrBlob=a=>{const key=a.tag+'|'+(a.photo?a.photo.length:0)+'|'+noOf(a)+'|'+(a.type||'')+'|'+farmName();let p=qrBlobs.get(key);if(!p){p=cvBlob(qrFor(a,720));qrBlobs.set(key,p)}return p};
function downloadBlob(b,name){const u=URL.createObjectURL(b),el=document.createElement('a');el.href=u;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
/* يرجع 'ok' | 'cancel' | false */
async function shareFiles(files,title){try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title});return 'ok'}}catch(e){if(e&&e.name==='AbortError')return 'cancel'}return false}
async function zipQR(list){const files=[];for(const a of list){const b=await qrBlob(a);files.push({name:qrName(a),data:new Uint8Array(await b.arrayBuffer())})}return XLSX.zip(files,'application/zip')}
function printDlg(){document.body.classList.add('pd');window.print();setTimeout(()=>document.body.classList.remove('pd'),600)}
async function openQR(a,fresh){
 await preloadPhotos([a]);const c=qrFor(a,720);
 dlg().innerHTML=`<div class="dl" id="qrd"><h3>🔳 باركود ${esc(a.tag)}</h3>${fresh?'<div class="note">تم حفظ الحيوان ✔ وهاد باركوده (بيتولّد تلقائياً لكل حيوان).</div>':''}
 <img class="qrimg" alt="QR" src="${c.toDataURL('image/png')}">
 <small class="noprint">الباركود فيه رقم الحيوان بس. معلوماته الكاملة بتطلع لما تمسحه من التطبيق (زر «📷 مسح» بصفحة الحيوانات). ${a.photo?'':'أضف صورة الحيوان من «تعديل» وبتظهر بنص الباركود. '}</small>
 <div class="acts stk"><button class="btn" id="qs">📤 مشاركة</button><button class="btn gold" id="qd">⬇️ حفظ صورة</button><button class="btn ghost" id="qp">🖨 طباعة</button><button class="btn ghost" id="qc">إغلاق</button></div></div>`;
 $('#qc',dlg()).onclick=()=>dlg().close();$('#qp',dlg()).onclick=printDlg;
 $('#qd',dlg()).onclick=async()=>downloadBlob(await qrBlob(a),qrName(a));
 $('#qs',dlg()).onclick=async()=>{const b=await qrBlob(a);const f=new File([b],qrName(a),{type:'image/png'});const r=await shareFiles([f],'باركود '+a.tag);if(r===false){downloadBlob(b,qrName(a));toast('المشاركة غير متاحة هون، انحفظت الصورة')}};
 showDlg()}
async function openQRSheet(){
 const st=openQRSheet.st||(openQRSheet.st={f:'in',sel:null});
 const list=D.animals.filter(a=>st.f==='all'||(st.f==='sold'?isSold(a):!isSold(a))).sort(byNo);
 await preloadPhotos(list);
 if(!st.sel)st.sel=new Set(list.filter(a=>!a.qrPrinted).map(a=>a.tag));
 const vis=new Set(list.map(a=>a.tag));st.sel=new Set([...st.sel].filter(t=>vis.has(t)));
 dlg().innerHTML=`<div class="dl" id="qrd"><h3>🔳 باركودات الحيوانات (${list.length})</h3>
 <div class="seg noprint">${[['in','الحالية'],['sold','المباعة'],['all','الكل']].map(([v,l])=>`<button type="button" data-f="${v}" class="${st.f===v?'on':''}">${l}</button>`).join('')}</div>
 <div class="selbar noprint" style="position:static"><b id="qn"></b><button type="button" class="btn sm" id="qa">☑️ الكل</button><button type="button" class="btn sm gold" id="qu">🆕 غير المطبوعة</button><button type="button" class="btn ghost sm" id="qx">إلغاء التحديد</button></div>
 <small class="noprint">اضغط على الباركود لتحديده. بعد الطباعة أو المشاركة بيتعلّم «✔ مطبوع» (وبتقدر ترجّعه بزر «إزالة علامة مطبوع» أو بزر ⟲ تراجع).</small>
 <div class="qrg">${list.map(a=>`<div class="qrc ${st.sel.has(a.tag)?'on':''}" data-tag="${esc(a.tag)}"><img alt="${esc(a.tag)}" src="${qrFor(a,420).toDataURL('image/png')}"><span class="pb">${a.qrPrinted?'✔ مطبوع':'🆕 جديد'}</span></div>`).join('')||'<p class="empty">ما في حيوانات بهالقسم</p>'}</div>
 <div class="acts stk"><button class="btn" id="qp">🖨 طباعة المحدد</button><button class="btn gold" id="qsa">📤 مشاركة المحدد</button><button class="btn ghost" id="qzp">🗜 ZIP</button><button class="btn ghost" id="qun">↩️ إزالة علامة مطبوع</button><button class="btn ghost" id="qc">إغلاق</button></div></div>`;
 const d=dlg(),selList=()=>list.filter(a=>st.sel.has(a.tag)),cnt=()=>{$('#qn',d).textContent='المحدد: '+st.sel.size+' من '+list.length;$('#qp',d).textContent='🖨 طباعة ('+st.sel.size+')';$('#qsa',d).textContent='📤 مشاركة ('+st.sel.size+')'};
 const paint=()=>{d.querySelectorAll('.qrc').forEach(c=>c.classList.toggle('on',st.sel.has(c.dataset.tag)));cnt()};cnt();
 d.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{st.f=b.dataset.f;st.sel=null;openQRSheet()});
 d.querySelectorAll('.qrc').forEach(c=>c.onclick=()=>{const t=c.dataset.tag;st.sel.has(t)?st.sel.delete(t):st.sel.add(t);paint()});
 $('#qa',d).onclick=()=>{list.forEach(a=>st.sel.add(a.tag));paint()};
 $('#qu',d).onclick=()=>{st.sel=new Set(list.filter(a=>!a.qrPrinted).map(a=>a.tag));paint()};
 $('#qx',d).onclick=()=>{st.sel.clear();paint()};
 $('#qc',d).onclick=()=>d.close();
 const setMark=async v=>{for(const a of selList()){const o=await req(tx('animals').get(a.id));if(v)o.qrPrinted=today();else delete o.qrPrinted;await dbPut('animals',o)}D.animals=await dbAll('animals');st.sel=new Set();openQRSheet()};
 $('#qp',d).onclick=()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');printDlg();setTimeout(()=>{if(confirm('هل انطبعت الباركودات المحددة؟ (بعلّمها «مطبوع»، وبتقدر ترجّع)'))setMark(true)},900)};
 $('#qun',d).onclick=()=>{if(!st.sel.size)return toast('حدد الباركودات اللي بدك تشيل منها علامة «مطبوع»');setMark(false)};
 $('#qzp',d).onclick=async()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');toast('جارٍ التجهيز…');downloadBlob(await zipQR(selList()),'barcodes-'+today()+'.zip');toast('انحفظ ملف ZIP ✔')};
 $('#qsa',d).onclick=async()=>{if(!st.sel.size)return toast('حدد باركود واحد على الأقل');const sl=selList();
  const blobs=await Promise.all(sl.map(qrBlob)),files=sl.map((a,i)=>new File([blobs[i]],qrName(a),{type:'image/png'}));
  let r=false;for(let i=0;i<files.length;i+=30){r=await shareFiles(files.slice(i,i+30),'باركودات المزرعة');if(r!=='ok')break}
  if(r==='ok'){setMark(true)}else if(r===false){if(confirm('المشاركة المباشرة مو متاحة على هالجهاز/المتصفح. تحفظهم كملف ZIP؟'))$('#qzp',d).click()}};
 showDlg();
 (async()=>{for(const a of list){if(!d.open)return;await qrBlob(a);await new Promise(r=>setTimeout(r,0))}})()}

function openHelp(){
 dlg().innerHTML=`<div class="dl"><h3>ℹ️ مساعدة وتواصل</h3>
 <div class="note"><b>إدارة مزرعة</b> — العجول والأبقار<br><small>الإصدار ${APPV} · تطوير: م. علي إسماعيل شريدة</small></div>
 <p>لأي استفسار أو مشكلة أو اقتراح، تواصل معي:</p>
 <div class="hl"><a class="btn" href="https://wa.me/963937095736" target="_blank" rel="noopener">💬 واتساب: +963 937 095 736</a>
 <a class="btn ghost" href="mailto:sharedaa4@gmail.com">✉️ sharedaa4@gmail.com</a>
 <a class="btn ghost" href="https://www.facebook.com/share/1NFx4UyzeK/" target="_blank" rel="noopener">📘 صفحتي على فيسبوك</a></div>
 <h4>نصائح سريعة</h4><ul class="tips"><li>خذ <b>نسخة احتياطية</b> من الإعدادات بشكل دوري، وخزّنها خارج الجهاز.</li><li>بياناتك محفوظة على جهازك ويشتغل التطبيق <b>بدون إنترنت</b>.</li><li>لتثبيته: افتح الرابط بـ Chrome ثم ⋮ ← «تثبيت التطبيق».</li><li>الباركود: من صفحة «عجول وبقر» ← «🔳 QR».</li></ul>
 <div class="acts stk"><button class="btn ghost" id="hc">إغلاق</button></div></div>`;
 $('#hc',dlg()).onclick=()=>dlg().close();showDlg()}

/* ===== مسح باركود ===== */
let scanStream=null;
function stopScan(){if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}}
async function openScan(){
 dlg().innerHTML=`<div class="dl"><h3>📷 مسح باركود حيوان</h3><div id="scmsg" class="note">...</div><video id="scv" playsinline muted style="width:100%;border-radius:12px;background:#000;display:none"></video>
 <div class="f"><label>أو اكتب رقم الحيوان (مثلاً 16 أو E116)</label><input id="scn" autocomplete="off"></div>
 <div class="acts stk"><button class="btn" id="scg">🔍 فتح</button><button class="btn ghost" id="scc">إغلاق</button></div></div>`;
 const find=txt=>{const m=String(txt).match(/^FARM:(.+)$/);const t=(m?m[1]:String(txt)).trim();return D.animals.find(a=>a.tag===t)||D.animals.find(a=>String(noOf(a))===t)||D.animals.find(a=>a.tag.toLowerCase()===t.toLowerCase())};
 const go=a=>{stopScan();openAnimal(a)};
 $('#scc',dlg()).onclick=()=>dlg().close();
 $('#scg',dlg()).onclick=()=>{const a=find($('#scn',dlg()).value);a?go(a):toast('ما لقيت هالرقم')};
 $('#scn',dlg()).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#scg',dlg()).click()}};
 dlg().addEventListener('close',stopScan,{once:true});
 showDlg();const msg=$('#scmsg',dlg());
 if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent='مسح الكاميرا بيشتغل لما التطبيق يكون على رابط HTTPS (بعد الرفع على GitHub Pages). هلق اكتب الرقم.';return}
 if(!('BarcodeDetector' in window)){msg.textContent='هالمتصفح ما بيدعم قراءة الباركود. استعمل Chrome على الموبايل، أو اكتب الرقم.';return}
 try{const det=new BarcodeDetector({formats:['qr_code']});scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  const v=$('#scv',dlg());v.srcObject=scanStream;v.style.display='block';await v.play();msg.textContent='وجّه الكاميرا عالباركود';
  const tick=async()=>{if(!scanStream)return;try{const r=await det.detect(v);if(r.length){const a=find(r[0].rawValue);if(a)return go(a);msg.textContent='باركود غير معروف: '+r[0].rawValue}}catch(e){}setTimeout(tick,300)};tick()}
 catch(e){msg.textContent='ما قدرت أفتح الكاميرا. تأكد إنك سمحت للتطبيق باستعمال الكاميرا.'}}

