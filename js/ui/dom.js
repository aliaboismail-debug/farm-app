/* أدوات DOM الأساسية: $ والنافذة والإشعار */
export const $=(s,r=document)=>r.querySelector(s);
export function toast(t){const e=$('#toast');e.textContent=t;e.classList.remove('act');e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}
export const dlg=()=>$('#dlg');
