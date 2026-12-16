/* زر وإشعار التراجع */
import {UNDO} from '../data/db.js';
import {ic} from './icons.js';
import {$,toast,toastEl} from './dom.js';
import {render} from './shell.js';
function undoUI(show){const b=$('#btnUndo');if(b){b.hidden=!UNDO.length;b.title=UNDO.length?'تراجع عن: '+UNDO[UNDO.length-1].label:''}
 if(show&&UNDO.length){const t=toastEl();t.innerHTML='';t.append(document.createTextNode(UNDO[UNDO.length-1].label+'  '));const u=document.createElement('button');u.innerHTML=ic('undo',16)+' تراجع';u.className='ub';u.onclick=doUndo;t.append(u);t.classList.add('on','act');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on','act'),4500)}}
import {hooks,undoLast} from '../data/db.js';
hooks.undoChanged=undoUI;
export async function doUndo(){const g=await undoLast();if(!g)return toast('ما في شي للتراجع');render();undoUI();toast('تم التراجع: '+g.label)}
