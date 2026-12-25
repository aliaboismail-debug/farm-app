/* واجهة المساعد المحلي: نافذة محادثة. المنطق كله بـ domain/assistant.js */
import {CHIPS,ask,help} from '../domain/assistant.js';
import {esc} from '../domain/format.js';
import {D,V} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {nav,render} from '../ui/shell.js';
import {openAlerts} from './alerts.js';
import {openAnimal} from './animal.js';
import {gotoGuide} from './guide.js';
import {openMarket} from './market.js';
import {openProfit} from './profit.js';
import {openQRSheet,openScan} from './qr.js';
import {openRates} from './rates.js';
import {openSettings} from './settings.js';
const FN={alerts:openAlerts,profit:openProfit,rates:openRates,market:()=>openMarket(),settings:()=>openSettings(false),scan:openScan,qrsheet:openQRSheet};
/* سكّر النافذة وانتظر popstate (متل closeThen) قبل ما تنتقل، حتى ما يضيع التنقل بزر الرجوع */
function afterClose(fn){const d=dlg();if(!d.open)return fn();let done=false;const run=()=>{if(done)return;done=true;fn()};window.addEventListener('popstate',run,{once:true});setTimeout(run,500);d.close()}
function run(a){
 if(a.tab)return afterClose(()=>{if(V.tab!==a.tab)nav(a.tab);else render()});
 if(a.fn&&FN[a.fn])return FN[a.fn]();
 if(a.animal){const x=D.animals.find(r=>r.tag===a.animal);if(x)openAnimal(x);return}
 if(a.guide)return afterClose(()=>gotoGuide(a.guide))}
const html=t=>esc(t).replace(/\n/g,'<br>');
export function openAssistant(){
 document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
 dlg().innerHTML=`<div class="dl as"><h3>${ic('chat',22)} المساعد</h3>
 <div class="as-log" id="asl" aria-live="polite"></div>
 <div class="as-chips" id="asc">${CHIPS.map(c=>`<button type="button" class="btn ghost sm" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <form class="as-in" id="asf" autocomplete="off"><input id="asq" name="assistantq" autocomplete="off" enterkeyhint="send" placeholder="اسألني عن مزرعتك…"><button class="btn" type="submit" aria-label="إرسال">${ic('arrow',18)}</button></form>
 <div class="note">بيجاوب من بيانات جوالك وبدون إنترنت.</div></div>`;
 showDlg();
 const d=dlg(),log=$('#asl',d),acts=[];
 const bot=r=>{const base=acts.length;r.acts.forEach(a=>acts.push(a));
  log.insertAdjacentHTML('beforeend',`<div class="as-b bot">${html(r.text)}${r.acts.length?`<div class="as-acts">${r.acts.map((a,i)=>`<button type="button" class="btn ghost sm" data-a="${base+i}">${esc(a.label)}</button>`).join('')}</div>`:''}</div>`);log.scrollTop=log.scrollHeight};
 const send=q=>{q=String(q||'').trim();if(!q)return;
  log.insertAdjacentHTML('beforeend',`<div class="as-b me">${esc(q)}</div>`);
  let r;try{r=ask(q)}catch{r={text:'صار عندي خلل بهالسؤال. جرّب صياغة تانية.',acts:[]}}
  bot(r);if(r.auto)setTimeout(()=>run(r.auto),350)};
 bot(help());
 $('#asf',d).onsubmit=e=>{e.preventDefault();const i=$('#asq',d);const q=i.value;i.value='';send(q)};
 d.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>send(b.dataset.q));
 log.onclick=e=>{const b=e.target.closest('[data-a]');if(b)run(acts[+b.dataset.a])};
 setTimeout(()=>{const i=$('#asq',d);i&&i.focus()},50)}
