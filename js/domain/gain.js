/* الزيادة الوزنية: للتسمين فقط (عجول + بكيرات غير ملقّحة وغير حلوب). بدون واجهة. */
import {D} from '../state.js';
import {isSold,weightsOf} from './animals.js';
import {dayDiff} from './format.js';
export const isCalfT=a=>!a.type||a.type==='عجل';
/* بكيرة تسمين: نوعها بكيرة وما إلها تلقيح ولا ولادة ولا حليب */
export const isFatHeifer=a=>a.type==='بكيرة'&&!D.inseminations.some(i=>i.tag===a.tag)&&!D.calvings.some(c=>c.tag===a.tag)&&!D.milk.some(m=>m.tag===a.tag);
export const fatKind=a=>isCalfT(a)?'calf':isFatHeifer(a)?'heifer':null;
export const gsgn=v=>v==null?'—':(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
/* زيادة حيوان: منذ أول وزن (وزن الشراء إن وجد) + آخر فترة بين آخر وزنتين */
export function gainOf(a){const l=weightsOf(a);if(l.length<2)return null;const f=l[0],e=l[l.length-1],d=dayDiff(f.date,e.date),p=l[l.length-2],dr=dayDiff(p.date,e.date);
 return{first:f,last:e,days:d,gain:e.w-f.w,adg:d>0?(e.w-f.w)/d:null,recent:dr>0?{from:p,days:dr,adg:(e.w-p.w)/dr}:null}}
const grp=list=>{const rows=list.map(a=>({a,g:gainOf(a)})).filter(x=>x.g),ad=rows.filter(x=>x.g.adg!==null);
 return{n:list.length,counted:rows.length,adg:ad.length?ad.reduce((s,x)=>s+x.g.adg,0)/ad.length:null,gain:rows.reduce((s,x)=>s+x.g.gain,0)}};
/* ملخص المزرعة: الحاليين (غير مباعين) + المباعين لحالهم */
export function farmGain(){const cur=D.animals.filter(a=>!isSold(a)&&!a.arch),sd=D.animals.filter(a=>isSold(a)),
 c=cur.filter(a=>fatKind(a)==='calf'),h=cur.filter(a=>fatKind(a)==='heifer');
 return{calves:grp(c),heifers:grp(h),all:grp([...c,...h]),sold:grp(sd.filter(a=>fatKind(a)))}}
