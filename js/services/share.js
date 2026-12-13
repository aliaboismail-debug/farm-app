/* مشاركة وتنزيل وطباعة */
export const cvBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));
export function downloadBlob(b,name){const u=URL.createObjectURL(b),el=document.createElement('a');el.href=u;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
export async function shareFiles(files,title){try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title});return 'ok'}}catch(e){if(e&&e.name==='AbortError')return 'cancel'}return false}
export function printDlg(){document.body.classList.add('pd');window.print();setTimeout(()=>document.body.classList.remove('pd'),600)}
