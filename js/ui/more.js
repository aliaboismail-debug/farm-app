/* قائمة «المزيد» + سحب وإفلات الأقسام بين الشريط السفلي والمزيد (لمس ماوس) */
import {clearNav,loadNav,saveNav} from '../data/navstore.js';
import {BAR_MAX,place,sec,sectionOfTab} from '../domain/navcfg.js';
import {V} from '../state.js';
import {$,toast} from './dom.js';
import {ic} from './icons.js';
let NAV=loadNav(),H={go(){},refresh(){}},open=false,drag=null,justDragged=false;
export const getNav=()=>NAV;
export const initMore=h=>{H=h};
export const moreOpen=()=>open;
export function barHTML(){const cur=sectionOfTab(V.tab);
 const b=NAV.bar.map(id=>{const s=sec(id);return `<button data-t="${s.tab}" data-s="${id}" class="${id===cur?'on':''}"><span class="pill">${ic(s.icon,24)}</span>${s.label}</button>`}).join('');
 return b+`<button data-t="more" data-s="more" class="${open||NAV.more.includes(cur)?'on':''}" aria-expanded="${open}"><span class="pill">${ic('table',24)}</span>المزيد</button>`}
const tileHTML=id=>{const s=sec(id);return `<button type="button" class="mtile ${id===sectionOfTab(V.tab)?'cur':''}" data-s="${id}" data-t="${s.tab}"><span>${ic(s.icon,26)}</span>${s.label}</button>`};
function sheetHTML(){return `<div id="mbk"></div><div id="msh" role="dialog" aria-label="كل الأقسام"><div class="mh"><b>كل الأقسام</b><small>اضغط مطولاً على قسم واسحبو للشريط السفلي، واسحب أي زر من الشريط لهون لإخفائو.</small></div><div class="mgrid">${NAV.more.map(tileHTML).join('')||'<p class="mempty">كل الأقسام بالشريط السفلي. اسحب قسم من الشريط لهون لنقلو للمزيد.</p>'}</div></div>`}
function place0(){const t=$('#tabs'),s=$('#msh');if(!t||!s)return;const r=t.getBoundingClientRect(),col=getComputedStyle(t).flexDirection==='column';
 if(col){s.style.bottom='20px';s.style.top='auto'}else s.style.bottom=Math.round(window.innerHeight-r.top)+'px'}
const paintSheet=()=>{const w=$('#more');if(!w)return;w.innerHTML=sheetHTML();place0()};
function afterPop(fn){let done=false;const run=()=>{if(done)return;done=true;fn()};window.addEventListener('popstate',run,{once:true});setTimeout(run,500)}
export function openSheet(){if(open)return;open=true;document.body.insertAdjacentHTML('beforeend','<div id="more"></div>');paintSheet();history.pushState({m:1},'');H.refresh()}
/* fromPop: الإغلاق جاء من زر الرجوع (ما منرجّع التاريخ مرة تانية) */
export function closeSheet(fromPop){if(!open)return;open=false;const w=$('#more');if(w)w.remove();if(!fromPop){V.skipPop++;history.back()}H.refresh()}
export const toggleMore=()=>open?closeSheet(false):openSheet();
/* سكّر القائمة ثم نفّذ fn (تنقل) بعد ما يستقر التاريخ */
export function closeThen(fn){if(!open)return fn();open=false;const w=$('#more');if(w)w.remove();V.skipPop++;history.back();afterPop(fn);H.refresh()}
export function resetNavOrder(){clearNav();NAV=loadNav();H.refresh();if(open)paintSheet()}
/* ===== السحب والإفلات ===== */
const inR=(r,x,y,p=0)=>x>=r.left-p&&x<=r.right+p&&y>=r.top-p&&y<=r.bottom+p;
function targetAt(x,y){const t=$('#tabs'),tr=t.getBoundingClientRect(),col=getComputedStyle(t).flexDirection==='column',sh=$('#msh');
 if(inR(tr,x,y,6)){const bs=[...t.querySelectorAll('button[data-s]')];let idx=0,best=1e9;
  bs.forEach((b,i)=>{const r=b.getBoundingClientRect(),c=col?r.top+r.height/2:r.left+r.width/2,d=Math.abs((col?y:x)-c);if(d<best){best=d;idx=i}});
  const el=bs[idx];
  if(el.dataset.s==='more')return drag.from==='bar'?{zone:'more',el}:(NAV.bar.length<BAR_MAX?{zone:'bar',index:NAV.bar.length,el}:null);
  if(el.dataset.s==='home')return null;
  return{zone:'bar',index:idx,el}}
 if(drag.from==='bar'&&sh&&(inR(sh.getBoundingClientRect(),x,y)||open))return{zone:'more',el:sh};
 return null}
function mark(tg){document.querySelectorAll('.dropt,.dropz').forEach(e=>{e.classList.remove('dropt','dropz');e.removeAttribute('data-hint')});if(!tg)return;
 if(tg.zone==='more'){tg.el.classList.add(tg.el.id==='msh'?'dropz':'dropt');tg.el.dataset.hint='يرجع للمزيد';return}
 tg.el.classList.add('dropt');tg.el.dataset.hint=(drag.from==='more'&&NAV.bar.length>=BAR_MAX)?'استبدال':(drag.from==='bar'?'نقل هون':'إضافة هون')}
const stopTouch=e=>{if(drag&&drag.on)e.preventDefault()};
function startDrag(){if(!drag||drag.on)return;drag.on=true;clearTimeout(drag.t);const el=drag.el,r=el.getBoundingClientRect(),g=el.cloneNode(true);
 g.className='dgh '+(drag.from==='more'?'mtile':'');g.removeAttribute('data-t');g.style.width=r.width+'px';g.style.height=r.height+'px';document.body.appendChild(g);drag.g=g;drag.dx=drag.x-r.left;drag.dy=drag.y-r.top;
 el.classList.add('dragging');document.body.classList.add('navdrag');if(navigator.vibrate)navigator.vibrate(15);moveGhost()}
function moveGhost(){const g=drag.g;g.style.transform=`translate(${drag.x-drag.dx}px,${drag.y-drag.dy}px) scale(1.08)`;drag.tg=targetAt(drag.x,drag.y);mark(drag.tg)}
function endDrag(drop){if(!drag)return;const d=drag;drag=null;clearTimeout(d.t);document.removeEventListener('touchmove',stopTouch);
 if(d.on){d.g.remove();d.el.classList.remove('dragging');document.body.classList.remove('navdrag');mark(null);justDragged=true;setTimeout(()=>{justDragged=false},350);
  if(drop&&d.tg){const nx=place(NAV,d.id,d.tg.zone,d.tg.index||0);
   if(nx===NAV||JSON.stringify(nx)===JSON.stringify(NAV)){if(d.tg.zone==='more'&&NAV.bar.length<=1&&NAV.bar.includes(d.id))toast('لازم يضل قسم وحدة على الأقل بالشريط')}
   else{NAV=nx;saveNav(NAV);H.refresh();if(open)paintSheet()}}}}
export function initNavDrag(){
 document.addEventListener('pointerdown',e=>{if(e.button>0)return;const el=e.target.closest('#tabs button[data-s]:not([data-s=more]):not([data-s=home]),.mtile');if(!el||drag)return;
  drag={el,id:el.dataset.s,from:el.classList.contains('mtile')?'more':'bar',x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,on:false,mouse:e.pointerType==='mouse'};
  drag.t=setTimeout(()=>{if(drag){document.addEventListener('touchmove',stopTouch,{passive:false});startDrag()}},350);
  document.addEventListener('touchmove',stopTouch,{passive:false})});
 document.addEventListener('pointermove',e=>{if(!drag)return;drag.x=e.clientX;drag.y=e.clientY;const mv=Math.hypot(drag.x-drag.sx,drag.y-drag.sy);
  if(!drag.on){if(drag.mouse&&mv>6)startDrag();else if(mv>10){clearTimeout(drag.t);document.removeEventListener('touchmove',stopTouch);drag=null}return}
  moveGhost()});
 document.addEventListener('pointerup',()=>endDrag(true));document.addEventListener('pointercancel',()=>endDrag(false));
 document.addEventListener('contextmenu',e=>{if(e.target.closest('#tabs button,.mtile'))e.preventDefault()});
 document.addEventListener('click',e=>{if(justDragged&&e.target.closest('#tabs button,.mtile')){e.stopPropagation();e.preventDefault()}},true);
 document.addEventListener('click',e=>{if(!open)return;if(e.target.id==='mbk')return closeSheet(false);const t=e.target.closest('.mtile');if(t){const tab=t.dataset.t;closeThen(()=>H.go(tab))}});
 window.addEventListener('resize',()=>{if(open)place0()})}
