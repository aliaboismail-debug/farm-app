/* واجهة المساعد المحلي: نافذة محادثة (كتابة أو صوت). المنطق كله بـ domain/assistant.js */
import {ask,help,suggestions} from '../domain/assistant.js';
import {openCertificate} from './certificate.js';
import {esc} from '../domain/format.js';
import {dbAll,dbDel,dbPut,setSet} from '../data/db.js';
import {D,S,V} from '../state.js';
import {askCloud} from '../services/aicloud.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {nav,render} from '../ui/shell.js';
import {openAlerts} from './alerts.js';
import {openAnimal} from './animal.js';
import {openForm} from './forms.js';
import {openDeadForm} from './lifecycle.js';
import {openSaleForm} from './sales.js';
import {gotoGuide} from './guide.js';
import {openMarket} from './market.js';
import {openProfit} from './profit.js';
import {openQRSheet,openScan} from './qr.js';
import {openRates} from './rates.js';
import {openSettings} from './settings.js';
const FN={alerts:openAlerts,profit:openProfit,rates:openRates,market:()=>openMarket(),settings:()=>openSettings(false),scan:openScan,qrsheet:openQRSheet};
/* سكّر النافذة وانتظر popstate (متل closeThen) قبل ما تنتقل، حتى ما يضيع التنقل بزر الرجوع */
function afterClose(fn){const d=dlg();if(!d.open)return fn();let done=false;const run=()=>{if(done)return;done=true;fn()};window.addEventListener('popstate',run,{once:true});setTimeout(run,500);d.close()}
const html=t=>esc(t).replace(/\n/g,'<br>');
/* إدخال صوتي: متصفح الجوال بيحوّل الصوت لنص عبر الإنترنت (مو بدونه) */
export function listen(onText,onState){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast('جهازك أو متصفحك ما بيدعم الإدخال الصوتي');return null}
 let got=false,err=false;const r=new SR();r.lang='ar-SY';r.interimResults=false;r.maxAlternatives=1;
 r.onstart=()=>onState&&onState(true);
 r.onresult=e=>{const t=e.results[0]&&e.results[0][0]&&e.results[0][0].transcript;if(t){got=true;onText(t)}};
 /* «not-allowed» ممكن تكون إذن فعلاً، أو خدمة تحويل الصوت لنص (Google) مو واصلة عالاتصال الحالي: منفرّق بين الحالتين */
 const denied=async()=>{let st='';try{st=(await navigator.permissions.query({name:'microphone'})).state}catch{/* */}
  toast(st==='granted'?'إذن الميكروفون مفعّل، بس خدمة تحويل الصوت لنص (من Google) ما اشتغلت عالاتصال الحالي. الصوت بيحتاج إنترنت واصل لـ Google. اكتب سؤالك أو جرّب شبكة تانية.':'ما في إذن للميكروفون. فعّله من إعدادات الموقع بالمتصفح (الأذونات ← الميكروفون).')};
 r.onerror=e=>{err=true;if(e.error==='not-allowed'||e.error==='service-not-allowed'){denied();return}const m={'network':'الصوت بيحتاج إنترنت. اكتب سؤالك أو جرّب لما يرجع النت.','no-speech':'ما سمعت شي، جرّب مرة تانية.','audio-capture':'ما لقيت ميكروفون.'}[e.error];if(m)toast(m)};
 r.onend=()=>{onState&&onState(false);if(!got&&!err)toast('ما سمعت شي، جرّب مرة تانية.')};
 try{r.start()}catch{toast('ما قدرت أشغّل الميكروفون')}return r}
/* قراءة الرد بصوت (اختياري) */
function speak(t){try{if(!S.asSpeak||!window.speechSynthesis)return;window.speechSynthesis.cancel();const u=new window.SpeechSynthesisUtterance(String(t).replace(/[•\n]+/g,'. '));u.lang='ar-SA';window.speechSynthesis.speak(u)}catch{/* */}}
/* قائمة الإضافة السريعة (+) */
export function openQuickAdd(){
 dlg().innerHTML=`<div class="dl"><h3>${ic('plus',22)} إضافة سريعة</h3><div class="qa">${[['weights','scale','تسجيل وزن'],['treatments','flask','تسجيل علاج / لقاح'],['wlog','user','سلفة / سجل عامل'],['expenses','wallet','مصروف عام']].map(([k,i,l])=>`<button type="button" class="btn ghost" data-k="${k}">${ic(i,20)} ${l}</button>`).join('')}</div><div class="acts"><button type="button" class="btn ghost" id="qax">إغلاق</button></div></div>`;
 showDlg();const d=dlg();d.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>openForm(b.dataset.k));$('#qax',d).onclick=()=>d.close()}
function cardHTML(c){return `<div class="as-card"><b>${esc(c.title)}</b>${c.rows.map(r=>`<div><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div>`}
export function openAssistant(o){
 o=o||{};
 document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
 dlg().innerHTML=`<div class="dl as"><h3><button type="button" class="as-back" id="asb">${ic('arrow',20)} رجوع</button>${ic('chat',22)} المساعد</h3>
 <div class="as-log" id="asl" aria-live="polite"></div>
 <div class="as-chips" id="asc">${suggestions().map(c=>`<button type="button" class="btn ghost sm" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <div class="as-st" id="ast" hidden><i></i> عم أسمعك… احكي هلأ</div>
 <form class="as-in" id="asf" autocomplete="off"><input id="asq" name="assistantq" autocomplete="off" enterkeyhint="send" placeholder="اسأل هنا ما تريد عن مزرعتك…"><button class="btn ghost" type="button" id="asm" aria-label="سؤال بالصوت">${ic('mic',18)}</button><button class="btn" type="submit" aria-label="إرسال">${ic('arrow',18)}</button></form>
 <div class="as-opt"><label class="chk"><input type="checkbox" id="asa"${S.asAutoOpen?' checked':''}> افتح بطاقة الحيوان تلقائياً</label><label class="chk"><input type="checkbox" id="ass"${S.asSpeak?' checked':''}> اقرأ الرد بصوت</label></div>
 <button type="button" class="btn gold as-ai" id="asc2">${ic('trend',18)} تحليل ذكي متقدم (يحتاج إنترنت)</button>
 <div class="note">المساعد بيجاوب من بيانات جوالك بدون إنترنت. السؤال بالصوت والتحليل المتقدم بيحتاجوا إنترنت.</div></div>`;
 const dd=dlg();dd.classList.add('full');dd.addEventListener('close',()=>dd.classList.remove('full'),{once:true});
 showDlg();
 const d=dlg(),log=$('#asl',d),acts=[],ctx={last:null},inp=$('#asq',d);
 const bot=r=>{const base=acts.length;r.acts.forEach(a=>acts.push(a));
  log.insertAdjacentHTML('beforeend',`<div class="as-b bot">${r.card?cardHTML(r.card):html(r.text)}${r.acts.length?`<div class="as-acts">${r.acts.map((a,i)=>`<button type="button" class="btn ${a.cmd?'':'ghost'} sm" data-a="${base+i}">${esc(a.label)}</button>`).join('')}</div>`:''}</div>`);log.scrollTop=log.scrollHeight;speak(r.text)};
 const run=async a=>{
  if(a.say){bot({text:a.say,acts:[]});return}
  if(a.fill){inp.value=a.fill;inp.focus();return}
  if(a.cancel){bot({text:'تم الإلغاء، ما انحفظ شي.',acts:[]});return}
  if(a.cmd){const c=a.cmd;try{
   if(c.op==='del'){for(const [s,id] of c.list)await dbDel(s,id);for(const s of new Set(c.list.map(x=>x[0])))D[s]=await dbAll(s)}
   else{for(const r of (c.recs||[c.rec]))await dbPut(c.store,r);D[c.store]=await dbAll(c.store)}
   render();bot({text:'✔ '+c.done+' وتحدّثت الحسابات.',acts:[]})}catch{bot({text:'ما قدرت أحفظ. جرّب من الصفحة مباشرة.',acts:[]})}return}
  if(a.show)return bot(a.show);
  if(a.form){const x=a.form,rec=x.id===undefined?undefined:D[x.store].find(r=>r.id===x.id);return afterClose(()=>openForm(x.store,rec,x.pre))}
  if(a.dead)return afterClose(()=>openDeadForm(a.dead));
  if(a.sale)return afterClose(()=>openSaleForm());
  if(a.tab)return afterClose(()=>{if(V.tab!==a.tab)nav(a.tab);else render()});
  if(a.fn&&FN[a.fn])return FN[a.fn]();
  if(a.cert)return openCertificate(a.cert);
  if(a.animal){const x=D.animals.find(r=>r.tag===a.animal);if(x)openAnimal(x);return}
  if(a.guide)return afterClose(()=>gotoGuide(a.guide))};
 const send=q=>{q=String(q||'').trim();if(!q)return;
  log.insertAdjacentHTML('beforeend',`<div class="as-b me">${esc(q)}</div>`);
  let r;try{r=ask(q,ctx)}catch{r={text:'صار عندي خلل بهالسؤال. جرّب صياغة تانية.',acts:[]}}
  ctx.last=r;bot(r);if(r.auto)setTimeout(()=>run(r.auto),350)};
 bot(help());
 $('#asf',d).onsubmit=e=>{e.preventDefault();const q=inp.value;inp.value='';send(q)};
 d.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>send(b.dataset.q));
 /* بعد التأكيد أو الإلغاء بنعطّل أزرار هالبطاقة حتى ما ينحفظ السجل مرتين بالغلط */
 log.onclick=e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const x=acts[+b.dataset.a];if(x&&(x.cmd||x.cancel)){const g=b.closest('.as-acts');if(g)g.querySelectorAll('button').forEach(y=>{if(acts[+y.dataset.a]&&(acts[+y.dataset.a].cmd||acts[+y.dataset.a].cancel))y.disabled=true})}run(x)};
 $('#asa',d).onchange=e=>setSet('asAutoOpen',e.target.checked);
 $('#ass',d).onchange=e=>{setSet('asSpeak',e.target.checked);if(!e.target.checked&&window.speechSynthesis)window.speechSynthesis.cancel()};
 /* التحليل الذكي السحابي: موافقة خصوصية أولاً، ثم فحص الباقة والرصيد */
 $('#asc2',d).onclick=async()=>{const q=inp.value.trim();if(!q)return toast('اكتب سؤالك أول، وبعدين اضغط التحليل الذكي');
  if(!confirm('التحليل الذكي بيبعت سؤالك لخدمة خارجية عبر الإنترنت. ما بنبعت بيانات مزرعتك غير يلي بتوافق عليه. موافق؟'))return;
  inp.value='';log.insertAdjacentHTML('beforeend',`<div class="as-b me">${esc(q)}</div>`);
  const g=await askCloud(q);bot({text:g.title+'\n'+g.msg,acts:[]})};
 let rec=null;const mic=$('#asm',d),listenNow=()=>{if(rec){try{rec.stop()}catch{/* */}rec=null;return}rec=listen(t=>send(t),on=>{mic.classList.toggle('on',on);$('#ast',d).hidden=!on;if(!on)rec=null})};
 $('#asb',d).onclick=()=>d.close();
 mic.onclick=listenNow;
 if(o.q)setTimeout(()=>send(o.q),80);
 else if(o.voice)setTimeout(listenNow,200);
 else setTimeout(()=>inp&&inp.focus(),50)}
