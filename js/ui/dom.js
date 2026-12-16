/* أدوات DOM الأساسية: $ والنافذة والإشعار */
export const $=(s,r=document)=>r.querySelector(s);
/* الإشعار: إذا في نافذة حوار مفتوحة (طبقة علوية) بينعرض جواتها، وإلا ورا النافذة وما بينشاف. وإذا انعطى عنصر بيومض بالأحمر وبيتمرّر إلو */
/* إذا انمسح عنصر الإشعار مع محتوى النافذة (innerHTML) بنعيد إنشاءو */
export const toastEl=()=>{let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}return e};
const homeToast=()=>{const e=$('#toast');if(e&&e.parentElement!==document.body)document.body.appendChild(e)};
export function toast(t,el){const e=toastEl(),d=$('#dlg'),host=d&&d.open?d:($('#lb')&&$('#lb').open?$('#lb'):document.body);if(e.parentElement!==host)host.appendChild(e);
 e.textContent=t;e.classList.remove('act');e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),Math.min(3200,Math.max(1800,900+String(t).length*40)));
 if(el)flag(el)}
/* وميض أحمر للخانة الناقصة + تمرير + تركيز */
export function flag(el){if(typeof el==='string')el=$(el,$('#dlg').open?$('#dlg'):document)||$(el);if(!el)return;
 const box=el.closest&&el.closest('.f,label,.dt')||el;box.classList.remove('blink');void box.offsetWidth;box.classList.add('blink');setTimeout(()=>box.classList.remove('blink'),3200);
 try{box.scrollIntoView({block:'center',behavior:'smooth'})}catch{/* قديم */}try{if(el.focus&&!/DIV|LABEL/.test(el.tagName))el.focus({preventScroll:true})}catch{/* لا شي */}}
['dlg','lb'].forEach(i=>{const d=$('#'+i);if(d)d.addEventListener('close',()=>setTimeout(homeToast,0))});
export const dlg=()=>$('#dlg');
