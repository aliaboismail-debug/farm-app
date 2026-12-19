/* شاشة الافتتاح والتسجيل (مربّي + حيوانات متحركة) — تظهر مرة وحدة عند أول تشغيل */
import {setSet} from '../data/db.js';
import {S} from '../state.js';
import {render,renderHeader} from '../ui/shell.js';
import {toast} from '../ui/dom.js';
const CSS=`:host{position:fixed;inset:0;z-index:99999;display:block;background:#26382c}

:host{--g:#1f5d3a;--gd:#154a2c;--gold:#c9971c;--line:#e3dccb;--red:#c0392b;--bg:#dfe8d6}
*{box-sizing:border-box}
.phone{position:relative;font-family:Tajawal,"Segoe UI",Tahoma,sans-serif;max-width:430px;height:100dvh;margin:0 auto;overflow:hidden;background:#8fd0f5}
svg.scene{position:absolute;inset:0;width:100%;height:100%}
.logo{position:absolute;top:calc(env(safe-area-inset-top) + 22px);inset-inline:0;text-align:center;color:#fff;font-weight:800;font-size:22px;text-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none}
.logo small{display:block;font-weight:500;font-size:13px;opacity:.95}
.bubble{position:absolute;top:11%;inset-inline:7%;background:#fff;border-radius:22px;padding:14px 18px;font-weight:800;font-size:17px;line-height:1.55;color:#173f28;box-shadow:0 10px 28px rgba(0,0,0,.2);opacity:0;transform:translateY(10px) scale(.96);transition:.45s cubic-bezier(.2,.8,.3,1);text-align:center}
.bubble::after{content:"";position:absolute;bottom:-11px;left:50%;margin-left:-12px;width:24px;height:24px;background:#fff;transform:rotate(45deg);border-radius:0 0 6px 0}
.bubble.show{opacity:1;transform:none}
.card{position:absolute;inset-inline:0;bottom:0;background:#fff;border-radius:26px 26px 0 0;padding:16px 20px calc(env(safe-area-inset-bottom) + 18px);box-shadow:0 -10px 34px rgba(0,0,0,.22);transform:translateY(105%);transition:transform .7s cubic-bezier(.2,.8,.3,1)}
.card.show{transform:none}
.card h3{margin:0 0 2px;color:var(--gd);font-size:19px;font-weight:800}
.card p{margin:0 0 10px;color:#6b7a70;font-size:13px;font-weight:500}
.f{margin-bottom:6px}
.f label{display:block;font-size:12.5px;color:#5c6b62;margin-bottom:3px;font-weight:500}
.f input{width:100%;height:40px;border:1.5px solid var(--line);border-radius:13px;padding:0 14px;font:inherit;font-size:16px;color:#1d2b22;background:#fbfaf5;outline:none;transition:border-color .15s,box-shadow .15s}
.f input:focus{border-color:var(--g);box-shadow:0 0 0 3px rgba(31,93,58,.15)}
.f input.bad{border-color:var(--red);animation:flash .9s}
@keyframes flash{0%,40%,80%{background:#fde3df;box-shadow:0 0 0 3px rgba(192,57,43,.25)}20%,60%,100%{background:#fbfaf5;box-shadow:none}}
.err{min-height:14px;color:#c0392b;font-size:12.5px;font-weight:800;margin:0 2px 2px}
.pv{position:absolute;top:calc(env(safe-area-inset-top) + 14px);inset-inline-start:12px;z-index:5;background:rgba(255,255,255,.9);border:0;border-radius:12px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;color:#154a2c;cursor:pointer}
.go{width:100%;height:48px;border:0;border-radius:14px;background:linear-gradient(160deg,var(--g),var(--gd));color:#fff;font:inherit;font-weight:800;font-size:17px;margin-top:4px;cursor:pointer}
.go:active{transform:scale(.985)}

/* ---- حركة ---- */
@keyframes enter{from{transform:translateX(520px)}to{transform:none}}
.enter{animation:enter 3.4s var(--d,0s) cubic-bezier(.25,.6,.3,1) both}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.bob{animation:bob .425s var(--d,0s) 8 both}
@keyframes stepA{0%,50%,100%{transform:rotate(0)}25%{transform:rotate(20deg)}75%{transform:rotate(-20deg)}}
@keyframes stepB{0%,50%,100%{transform:rotate(0)}25%{transform:rotate(-20deg)}75%{transform:rotate(20deg)}}
.legA{animation:stepA .85s var(--d,0s) 4 both}
.legB{animation:stepB .85s var(--d,0s) 4 both}
@keyframes wave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(26deg)}}
.talk .wave{animation:wave .7s ease-in-out infinite}
.wave{transform:rotate(55deg)}
.talk .wave{transform:none}
@keyframes mouth{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
.talk .mouth{animation:mouth .32s infinite}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.eyes{animation:blink 3.6s infinite}
@keyframes tail{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(14deg)}}
.tail{animation:tail 1.4s ease-in-out infinite}
@keyframes cloud{from{transform:translateX(-120px)}to{transform:translateX(520px)}}
.cl1{animation:cloud 70s linear infinite}.cl2{animation:cloud 95s linear -40s infinite}.cl3{animation:cloud 120s linear -80s infinite}
@keyframes sway{0%,100%{transform:skewX(-5deg)}50%{transform:skewX(5deg)}}
.grass{animation:sway 3s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
.talk .calf{animation:hop .9s ease-in-out infinite}
@keyframes nod{0%,100%{transform:rotate(0)}50%{transform:rotate(3deg)}}
.talk .head{animation:nod 2.2s ease-in-out infinite}
@keyframes smoke{0%{opacity:0;transform:translateY(0) scale(.6)}30%{opacity:.7}100%{opacity:0;transform:translateY(-34px) scale(1.5)}}
.smoke{animation:smoke 3s infinite}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important;animation-iteration-count:1!important}}
`;
const HTML=`<div class="phone" id="ph">
<svg class="scene" id="sc" viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eb4f0"/><stop offset="1" stop-color="#bfe6fb"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#fff6c4" stop-opacity=".95"/><stop offset="1" stop-color="#fff6c4" stop-opacity="0"/></radialGradient>
  <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86cf5a"/><stop offset="1" stop-color="#4fa83a"/></linearGradient>
  <clipPath id="cowclip"><ellipse cx="4" cy="-85" rx="66" ry="44"/></clipPath>
 </defs>
 <rect width="390" height="844" fill="url(#sky)"/>
 <circle cx="70" cy="110" r="110" fill="url(#sun)"/>
 <g class="cl1" opacity=".95"><g transform="translate(0,150)"><ellipse cx="0" cy="0" rx="44" ry="15" fill="#fff"/><ellipse cx="-14" cy="-12" rx="24" ry="17" fill="#fff"/><ellipse cx="14" cy="-16" rx="26" ry="19" fill="#fff"/></g></g>
 <g class="cl2" opacity=".9"><g transform="translate(-60,95) scale(.8)"><ellipse cx="0" cy="0" rx="44" ry="15" fill="#fff"/><ellipse cx="-14" cy="-12" rx="24" ry="17" fill="#fff"/><ellipse cx="14" cy="-16" rx="26" ry="19" fill="#fff"/></g></g>
 <g class="cl3" opacity=".85"><g transform="translate(-30,215) scale(.65)"><ellipse cx="0" cy="0" rx="44" ry="15" fill="#fff"/><ellipse cx="-14" cy="-12" rx="24" ry="17" fill="#fff"/><ellipse cx="14" cy="-16" rx="26" ry="19" fill="#fff"/></g></g>
 <!-- تلال -->
 <path d="M0 330 Q70 280 150 322 T300 318 T390 300 V430 H0Z" fill="#a7d68f"/>
 <path d="M0 360 Q90 318 190 352 T390 340 V440 H0Z" fill="#8bc875"/>
 <!-- أشجار -->
 <g><rect x="22" y="318" width="6" height="26" fill="#6a4a2a"/><circle cx="25" cy="308" r="22" fill="#4f9e48"/><circle cx="12" cy="320" r="15" fill="#5aae52"/>
 <rect x="62" y="330" width="5" height="22" fill="#6a4a2a"/><circle cx="64" cy="322" r="17" fill="#58a850"/></g>
 <!-- حظيرة حمراء -->
 <g transform="translate(300,306)"><rect x="0" y="14" width="62" height="46" fill="#c8402f"/><path d="M-5 16 L31 -8 L67 16Z" fill="#a93325"/><rect x="21" y="30" width="20" height="30" fill="#f6efe0"/><path d="M21 30 L41 60 M41 30 L21 60" stroke="#c8402f" stroke-width="2"/><rect x="26" y="4" width="10" height="9" fill="#f6efe0"/></g>
 <path d="M296 372 h70 M296 382 h70" stroke="#b58b55" stroke-width="3"/><path d="M300 366v22M322 366v22M344 366v22M364 366v22" stroke="#b58b55" stroke-width="3"/>
 <!-- أرض -->
 <rect y="395" width="390" height="460" fill="url(#gr)"/>
 <path d="M130 395 Q200 440 120 520" stroke="#d9c58f" stroke-width="22" fill="none" opacity=".55" stroke-linecap="round"/>
 <g id="flowers"></g>
 <!-- شخصيات -->
 <g id="bullG" transform="translate(70,470) scale(.92)"><g class="enter" style="--d:.25s"><g class="bob" style="--d:.25s" id="bull"></g></g></g>
 <g id="cowG" transform="translate(308,470) scale(.85)"><g class="enter" style="--d:0s"><g class="bob" style="--d:0s" id="cow"></g></g></g>
 <g id="farmerG" transform="translate(196,474)"><g class="enter" style="--d:.1s"><g class="bob" style="--d:.1s" id="farmer"></g></g></g>
 <g id="calfG" transform="translate(262,492) scale(.58)"><g class="enter" style="--d:.45s"><g class="bob" style="--d:.45s"><g class="calf" id="calf"></g></g></g></g>
 <g id="tufts"></g>
</svg>
<div class="logo">إدارة مزرعة<small>مرحباً بك</small></div>
<div class="bubble" id="bub"></div>
<form class="card" id="card" novalidate autocomplete="off">
 <h3>خلّينا نتعرّف عليك</h3>
 <p>بتعبّي هالبيانات مرة وحدة، وبتبقى على جهازك.</p>
 <div class="f"><label for="n">اسمك</label><input id="n" placeholder="مثلاً: علي" autocomplete="off"></div>
 <div class="f"><label for="p">رقم الهاتف</label><input id="p" type="tel" inputmode="tel" placeholder="09xxxxxxxx" dir="ltr" style="text-align:right"></div>
 <div class="f"><label for="m">اسم المزرعة</label><input id="m" placeholder="مثلاً: مزرعة الخير"></div>
 <div class="err" id="er" role="alert"></div>
 <button class="go" type="submit">ابدأ</button>
</form>
</div>`;
export function openIntro(preview){
 if(document.getElementById('intro'))return;
 const host=document.createElement('div');host.id='intro';
 const R=host.attachShadow({mode:'open'});R.innerHTML='<style>'+CSS+'</style>'+HTML;
 document.body.appendChild(host);
 const close=()=>{host.style.transition='opacity .4s';host.style.opacity='0';setTimeout(()=>{host.remove();T.forEach(clearTimeout)},420)};
 if(preview){const b=document.createElement('button');b.type='button';b.className='pv';b.textContent='✕ إغلاق (معاينة)';b.onclick=close;R.getElementById('ph').appendChild(b)}

const SK='#f1b98a',OV='#2f6b4a',SH='#8fb4e0';
const eye=(x,y,r=7)=>`<g transform="translate(${x},${y})"><g class="eyes"><ellipse rx="${r}" ry="${r*1.1}" fill="#fff"/><circle cx="1" cy="1" r="${r*.58}" fill="#4a2c18"/><circle cx="2.4" cy="-1" r="${r*.2}" fill="#fff"/></g></g>`;
function leg(x,y,cls,fill,h=50,w=16,hoof='#2b2118'){return `<g transform="translate(${x},${y})"><g class="${cls}"><rect x="${-w/2}" y="0" width="${w}" height="${h}" rx="6" fill="${fill}"/><rect x="${-w/2}" y="${h-7}" width="${w}" height="9" rx="4" fill="${hoof}"/></g></g>`}
function bovine(o){ // o:{body,shade,head,horn,snout,patches,small}
 const p=o.patches?`<g clip-path="url(#cowclip)" fill="#26221f"><ellipse cx="-30" cy="-100" rx="24" ry="20"/><ellipse cx="24" cy="-70" rx="28" ry="22"/><ellipse cx="52" cy="-108" rx="18" ry="16"/><ellipse cx="-2" cy="-55" rx="14" ry="10"/></g>`:'';
 const eyeP=o.patches?`<ellipse cx="-16" cy="-8" rx="13" ry="14" fill="#26221f"/>`:'';
 return `
 <g transform="translate(64,-98)"><g class="tail"><path d="M0 0 Q20 10 15 42" stroke="${o.body==='#f6f4ef'?'#26221f':o.shade}" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="15" cy="46" rx="7" ry="10" fill="#26221f"/></g></g>
 ${leg(40,-62,'legB',o.shade)}${leg(20,-62,'legA',o.shade)}
 <ellipse cx="4" cy="-85" rx="66" ry="44" fill="${o.body}"/>${p}
 <ellipse cx="10" cy="-66" rx="56" ry="26" fill="${o.shade}" opacity=".18"/>
 ${leg(-30,-62,'legA',o.body==='#f6f4ef'?'#f1eee6':o.body)}${leg(-48,-62,'legB',o.body==='#f6f4ef'?'#f1eee6':o.body)}
 <g transform="translate(-44,-108)"><g class="head">
  <ellipse cx="-32" cy="-12" rx="14" ry="8" fill="${o.head}" transform="rotate(-24 -32 -12)"/><ellipse cx="32" cy="-12" rx="14" ry="8" fill="${o.head}" transform="rotate(24 32 -12)"/>
  <path d="M-20 -26 Q-40 -42 -33 -58 Q-24 -44 -12 -32Z" fill="${o.horn}"/><path d="M20 -26 Q40 -42 33 -58 Q24 -44 12 -32Z" fill="${o.horn}"/>
  <ellipse cx="0" cy="0" rx="30" ry="33" fill="${o.head}"/>${eyeP}
  <path d="M-10 -32 Q0 -42 10 -32 Q0 -26 -10 -32Z" fill="${o.shade}" opacity=".6"/>
  ${eye(-13,-6,6)}${eye(13,-6,6)}
  <ellipse cx="0" cy="17" rx="20" ry="14" fill="${o.snout}"/><ellipse cx="-7" cy="17" rx="3" ry="4" fill="#9a5b4c"/><ellipse cx="7" cy="17" rx="3" ry="4" fill="#9a5b4c"/>
 </g></g>`}
R.getElementById('bull').innerHTML=bovine({body:'#7b3f1f',shade:'#5e2d14',head:'#8c4a27',horn:'#f1e3bf',snout:'#e7a08c'});
R.getElementById('cow').innerHTML=bovine({body:'#f6f4ef',shade:'#bdb6a8',head:'#f6f4ef',horn:'#ecdcb3',snout:'#f2a9a3',patches:true});
R.getElementById('calf').innerHTML=`<g class="bob"></g>`+bovine({body:'#b9733f',shade:'#8d5129',head:'#c58049',horn:'#f1e3bf',snout:'#f0b19b'}).replace(/<path d="M-20 -26[^>]*>/,'').replace(/<path d="M20 -26[^>]*>/,'');
R.getElementById('farmer').innerHTML=`
 <g transform="translate(-54,0)"><rect x="-3" y="-196" width="6" height="194" rx="3" fill="#8a5a2e"/><rect x="-19" y="-200" width="38" height="7" rx="3" fill="#5d6770"/><path d="M-17 -200v-34M-6 -200v-40M5 -200v-40M16 -200v-34" stroke="#5d6770" stroke-width="3.2" stroke-linecap="round"/></g>
 <g transform="translate(-13,-82)"><g class="legA"><rect x="-11" y="0" width="22" height="68" rx="7" fill="${OV}"/><rect x="-11" y="52" width="22" height="9" fill="#3b7a56"/><ellipse cx="-2" cy="72" rx="16" ry="8" fill="#6b4a2b"/></g></g>
 <g transform="translate(13,-82)"><g class="legB"><rect x="-11" y="0" width="22" height="68" rx="7" fill="${OV}"/><rect x="-11" y="52" width="22" height="9" fill="#3b7a56"/><ellipse cx="2" cy="72" rx="16" ry="8" fill="#6b4a2b"/></g></g>
 <rect x="-33" y="-156" width="66" height="80" rx="15" fill="${OV}"/>
 <path d="M-31 -160 Q0 -146 31 -160 L33 -140 Q0 -128 -33 -140Z" fill="${SH}"/>
 <rect x="-24" y="-160" width="10" height="34" rx="3" fill="${OV}"/><rect x="14" y="-160" width="10" height="34" rx="3" fill="${OV}"/>
 <circle cx="-19" cy="-127" r="3" fill="#d6b24a"/><circle cx="19" cy="-127" r="3" fill="#d6b24a"/>
 <rect x="-16" y="-112" width="32" height="24" rx="5" fill="#3b7a56"/>
 <path d="M-33 -146 L-52 -112" stroke="${SH}" stroke-width="15" stroke-linecap="round"/><circle cx="-53" cy="-108" r="9" fill="${SK}"/>
 <g transform="translate(33,-146)"><g class="wave"><path d="M0 0 L22 -30" stroke="${SH}" stroke-width="15" stroke-linecap="round"/><circle cx="25" cy="-36" r="9.5" fill="${SK}"/><path d="M19 -44 l-3 -8 M25 -46 l0 -9 M31 -44 l3 -8" stroke="${SK}" stroke-width="4" stroke-linecap="round"/></g></g>
 <g transform="translate(0,-194)"><g class="head">
  <circle cx="-35" cy="0" r="8" fill="${SK}"/><circle cx="35" cy="0" r="8" fill="${SK}"/>
  <circle r="36" fill="${SK}"/>
  <path d="M-36 -4 Q-39 44 0 50 Q39 44 36 -4 Q24 12 0 11 Q-24 12 -36 -4Z" fill="#2a211d"/>
  <g class="mouth" style="transform-origin:0 24px"><path d="M-14 20 Q0 38 14 20Z" fill="#fff"/><path d="M-9 27 Q0 33 9 27 Q0 24 -9 27Z" fill="#d9706a"/></g>
  <path d="M-19 12 Q-9 3 0 10 Q9 3 19 12 Q9 20 0 14 Q-9 20 -19 12Z" fill="#2a211d"/>
  <ellipse cx="0" cy="3" rx="5" ry="4" fill="#e3a070"/>
  ${eye(-14,-8,7.5)}${eye(14,-8,7.5)}
  <path d="M-24 -22 Q-14 -28 -6 -22 M6 -22 Q14 -28 24 -22" stroke="#2a211d" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <circle cx="-25" cy="8" r="6" fill="#ee8f7e" opacity=".45"/><circle cx="25" cy="8" r="6" fill="#ee8f7e" opacity=".45"/>
  <path d="M-38 -26 Q-42 -42 -30 -48 L30 -48 Q42 -42 38 -26 Q0 -18 -38 -26Z" fill="#2a211d" opacity=".85"/>
  <ellipse cx="0" cy="-30" rx="62" ry="14" fill="#e2b45d" stroke="#c48f35" stroke-width="2"/>
  <path d="M-37 -32 Q-37 -70 0 -70 Q37 -70 37 -32 Q0 -22 -37 -32Z" fill="#edc57a"/>
  <path d="M-37 -35 Q0 -25 37 -35 L37 -42 Q0 -32 -37 -42Z" fill="#8c5a2a"/>
  <path d="M-20 -62 q5 -6 12 -4 M6 -66 q8 0 12 6" stroke="#d1a252" stroke-width="2" fill="none" opacity=".7"/>
 </g></g>`;
// زهور وعشب
(function(){let s=7,r=()=>(s=(s*9301+49297)%233280)/233280,h='';
 for(let i=0;i<46;i++){const x=r()*390,y=410+r()*180,sc=.5+r()*.8,c=r()<.25?'#ffd84a':'#fff';h+=`<g transform="translate(${x},${y}) scale(${sc})"><circle cx="0" cy="-4" r="3" fill="${c}"/><circle cx="4" cy="0" r="3" fill="${c}"/><circle cx="-4" cy="0" r="3" fill="${c}"/><circle cx="0" cy="4" r="3" fill="${c}"/><circle r="2.2" fill="${c==='#fff'?'#f2b92b':'#e08a1e'}"/></g>`}
 R.getElementById('flowers').innerHTML=h;
 let t='';for(let i=0;i<26;i++){const x=i*15+r()*8,y=498+r()*10,hh=14+r()*14;t+=`<path class="grass" style="animation-delay:${-r()*3}s" d="M${x} ${y} q-4 -${hh*.6} -2 -${hh} q5 ${hh*.5} 6 ${hh}Z" fill="#3f9a33" opacity=".9"/>`}
 R.getElementById('tufts').innerHTML=t})();

 const bub=R.getElementById('bub'),card=R.getElementById('card'),T=[];
 const later=(f,ms)=>T.push(setTimeout(f,ms));
 const sc0=R.getElementById('sc');
 later(()=>{sc0.classList.add('talk');bub.textContent='أهلاً وسهلاً! أنا مربّي المزرعة. خلّينا نتعرّف عليك أول شي.';bub.classList.add('show')},3700);
 later(()=>card.classList.add('show'),5600);
 const er=x=>{const e=R.getElementById('er');e.textContent=x};
 const flag=e=>{e.classList.remove('bad');void e.offsetWidth;e.classList.add('bad');e.focus()};
 card.onsubmit=async ev=>{ev.preventDefault();const n=R.getElementById('n'),p=R.getElementById('p'),m=R.getElementById('m');
  if(!n.value.trim()){er('اكتب اسمك');return flag(n)}
  if(!/^[0-9+\s]{7,}$/.test(p.value.trim())){er('اكتب رقم الهاتف صح (أرقام فقط)');return flag(p)}
  if(!m.value.trim()){er('اكتب اسم المزرعة');return flag(m)}
  er('');if(preview){card.classList.remove('show');bub.textContent='أهلاً يا '+n.value.trim()+'! هاي معاينة فقط، ما انحفظ شي.';later(close,2600);return}
  const btn=card.querySelector('.go');btn.disabled=true;
  await setSet('farmName',m.value.trim());await setSet('ownerName',n.value.trim());await setSet('ownerPhone',p.value.trim());
  card.classList.remove('show');bub.textContent='أهلاً يا '+n.value.trim()+'! ما أحلى مزرعة '+m.value.trim()+'. يلا نبدأ.';
  renderHeader();
  later(()=>{host.style.transition='opacity .5s';host.style.opacity='0';later(()=>{host.remove();T.forEach(clearTimeout);render();toast('أهلاً بك')},520)},1800)};
 setTimeout(()=>{const n=R.getElementById('n');if(n&&matchMedia('(pointer:fine)').matches)n.focus()},6400);
}
