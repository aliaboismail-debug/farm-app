/* بحث داخل قائمة منسدلة طويلة (select مع optgroup): خانة بحث فوق القائمة بتفلتر المواد وانت عم تكتب.
   بيتجاهل التشكيل والفرق بين أ/ا/إ وة/ه وى/ي، وبيقبل كذا كلمة. بيعيد بناء الخيارات (يشتغل على كل المتصفحات). */
const norm=s=>String(s||'').replace(/[ً-ْـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase().trim();
export function selectSearch(sel,ph){
 if(!sel||sel.dataset.ss)return;sel.dataset.ss='1';
 const ops=[...sel.options],first=ops[0]&&ops[0].parentElement===sel&&ops[0].value===''?ops[0].cloneNode(true):null;
 const items=ops.filter(o=>o.parentElement!==sel).map(o=>({g:o.parentElement.label||'',v:o.value,t:o.textContent,n:norm(o.textContent),ng:norm(o.parentElement.label)}));
 const q=document.createElement('input');q.type='search';q.className='ssq';q.placeholder=ph||'ابحث عن مادة...';q.autocomplete='off';q.setAttribute('aria-label','بحث');
 const cnt=document.createElement('small');cnt.className='ssc';
 const host=sel.parentElement;host.insertBefore(q,sel);host.insertBefore(cnt,sel.nextSibling);
 q.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});
 q.oninput=()=>{const w=norm(q.value).split(/\s+/).filter(Boolean),cur=sel.value,m=items.filter(x=>w.every(k=>x.n.includes(k)||x.ng.includes(k)));
  sel.innerHTML='';if(first)sel.appendChild(first.cloneNode(true));
  const gs=new Map();m.forEach(x=>{if(!gs.has(x.g))gs.set(x.g,[]);gs.get(x.g).push(x)});
  gs.forEach((l,g)=>{const p=g?Object.assign(document.createElement('optgroup'),{label:g}):sel;l.forEach(x=>{const o=document.createElement('option');o.value=x.v;o.textContent=x.t;p.appendChild(o)});if(g)sel.appendChild(p)});
  if(w.length&&m.length){sel.value=m[0].v;sel.size=Math.min(7,m.length+gs.size+(first?1:0))}
  else{sel.removeAttribute('size');if(!w.length&&items.some(x=>x.v===cur))sel.value=cur}
  cnt.textContent=w.length?(m.length?m.length+' نتيجة':'ما في نتائج'):''}}
