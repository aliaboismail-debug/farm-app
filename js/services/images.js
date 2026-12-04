/* تحميل وتصغير صور الحيوانات */
export const PIMG=new Map();
function loadImg(src){return new Promise(r=>{if(!src)return r(null);if(PIMG.has(src))return r(PIMG.get(src));const i=new Image();i.onload=()=>{PIMG.set(src,i);r(i)};i.onerror=()=>r(null);i.src=src})}
export async function preloadPhotos(list){for(const a of list)if(a.photo)await loadImg(a.photo)}
export function resizePhoto(file,max=640,q=0.82){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const sc=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*sc);c.height=Math.round(i.height*sc);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',q))};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u})}
