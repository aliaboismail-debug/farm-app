/* فتح النوافذ وزر الرجوع */
import {esc} from '../domain/format.js';
import {ic} from './icons.js';
import {V,stack} from '../state.js';
import {$,dlg} from './dom.js';
export function showDlg(){if(!dlg().open){dlg()['showModal']();history.pushState({d:1},'')}decorate();syncBack()}
function decorate(){const d=dlg(),h=$('.dl h3',d);if(h&&!$('.x',h)&&!d.dataset.first){h.insertAdjacentHTML('beforeend','<button type="button" class="x" aria-label="إغلاق">'+ic('x',18)+'</button>');$('.x',h).onclick=()=>d.close()}
 const a=$('.dl .acts',d);if(a)a.classList.add('stk')}
export function syncBack(){$('#btnBack').hidden=!(stack.length||dlg().open)}
export function goBack(){if(dlg().open||stack.length)history.back()}
/* عرض صورة كبيرة فوق النافذة الحالية بدون ما تسكّرها: الإغلاق بيرجّع للي قبلها */
export function openImage(src,title,cap){const lb=$('#lb');
 lb.innerHTML=`<div class="lbv" id="lbv"><img id="lbi" src="${src}" alt="" draggable="false"></div><div class="lbt"><span>${esc(title||'')}</span><button type="button" class="x" aria-label="إغلاق">${ic('x',22)}</button></div>${cap?`<div class="lbcap">${esc(cap)}</div>`:''}<div class="lbh">قرّب بإصبعين أو بنقرتين</div>`;
 $('.x',lb).onclick=()=>lb.close();
 lbZoom($('#lbv',lb),$('#lbi',lb));
 if(!lb.open){lb.showModal();history.pushState({lb:1},'')}}
/* تكبير الصورة بإصبعين (أو نقرتين أو عجلة الماوس) وسحبها، بدون ما تتكبر صفحة التطبيق */
function lbZoom(box,im){let sc=1,tx=0,ty=0;const P=new Map();let d0=0,s0=1,last=0;
 const clamp=()=>{const w=box.clientWidth,h=box.clientHeight,iw=im.clientWidth*sc,ih=im.clientHeight*sc,mx=Math.max(0,(iw-w)/2),my=Math.max(0,(ih-h)/2);tx=Math.min(mx,Math.max(-mx,tx));ty=Math.min(my,Math.max(-my,ty));if(sc<=1){tx=0;ty=0}};
 const ap=()=>{clamp();im.style.transform=`translate(${tx}px,${ty}px) scale(${sc})`};
 const zoomAt=(ns,cx,cy)=>{const r=box.getBoundingClientRect(),x=cx-r.left-r.width/2,y=cy-r.top-r.height/2;ns=Math.min(6,Math.max(1,ns));tx=x-(x-tx)*ns/sc;ty=y-(y-ty)*ns/sc;sc=ns;ap()};
 box.addEventListener('pointerdown',e=>{box.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(P.size===2){const[a,b]=[...P.values()];d0=Math.hypot(a.x-b.x,a.y-b.y);s0=sc}
  else{const n=Date.now();if(n-last<300){zoomAt(sc>1.2?1:2.5,e.clientX,e.clientY);last=0}else last=n}});
 box.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;
  if(P.size===2){p.x=e.clientX;p.y=e.clientY;const[a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(d0)zoomAt(s0*d/d0,(a.x+b.x)/2,(a.y+b.y)/2)}
  else if(sc>1){tx+=e.clientX-p.x;ty+=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;ap()}});
 const up=e=>{P.delete(e.pointerId);d0=0};
 box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 box.addEventListener('wheel',e=>{e.preventDefault();zoomAt(sc*(e.deltaY<0?1.2:1/1.2),e.clientX,e.clientY)},{passive:false});
 im.addEventListener('load',ap)}
export function lbInit(){const lb=$('#lb');lb.addEventListener('close',()=>{lb.innerHTML='';if(V.lbPop){V.lbPop=false;return}V.skipPop++;history.back()})}
