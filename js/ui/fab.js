/* أزرار الصعود والنزول */
import {V} from '../state.js';
import {$,dlg} from './dom.js';
import {ic} from './icons.js';
export function fabUpdate(){const f=$('#fab');if(!f)return;const on=V.tab!=='home'&&!dlg().open;f.style.display=on?'flex':'none';if(!on)return;
 const y=window.scrollY,max=document.documentElement.scrollHeight-window.innerHeight;$('#fup').style.opacity=y>200?1:.35;$('#fdn').style.opacity=y<max-200?1:.35}
export function fabInit(){if($('#fab'))return;document.body.insertAdjacentHTML('beforeend','<div id="fab"><button id="fup" aria-label="للأعلى">'+ic('up',22)+'</button><button id="fdn" aria-label="للأسفل">'+ic('down',22)+'</button></div>');
 const hold=(el,dir)=>{let tm=null,run=false,raf=0,moved=false;
  const step=()=>{if(!run)return;window.scrollBy(0,dir*18);raf=requestAnimationFrame(step)};
  const stop=()=>{clearTimeout(tm);if(run){run=false;cancelAnimationFrame(raf)}};
  el.addEventListener('pointerdown',e=>{e.preventDefault();run=false;moved=false;tm=setTimeout(()=>{run=true;moved=true;step()},350)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>{const wasHold=moved;stop();if(ev==='pointerup'&&!wasHold)window.scrollBy({top:dir*Math.round(window.innerHeight*0.6),behavior:'smooth'})}));
  el.addEventListener('contextmenu',e=>e.preventDefault())};
 hold($('#fup'),-1);hold($('#fdn'),1);
 window.addEventListener('scroll',fabUpdate,{passive:true});window.addEventListener('resize',fabUpdate);dlg().addEventListener('close',fabUpdate);setInterval(fabUpdate,700)}
