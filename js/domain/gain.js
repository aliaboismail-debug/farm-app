/* الزيادة الوزنية: للتسمين فقط (عجول + بكيرات غير ملقّحة وغير حلوب). بدون واجهة. */
import {D} from '../state.js';
import {isSold,weightsOf} from './animals.js';
import {dayDiff} from './format.js';
export const isCalfT=a=>!a.type||a.type==='عجل';
/* غرض الحيوان (يختاره المربي): عليه بيتحدد الفرز وحساب الزيادة. الحيوان القديم بلا غرض بينحسب من نوعو بدون ما نكتب شي بقاعدة البيانات */
export const PURPOSES=['عجل تسمين','بكيرة تسمين','بكيرة تخشين','بقرة حليب','ثور','أخرى'];
export const purposeOf=a=>{const t=a.type||'عجل';if(t==='ثور'&&(!a.purpose||a.purpose==='أخرى'))return 'ثور';if(PURPOSES.includes(a.purpose))return a.purpose;
 return t==='بقرة'?'بقرة حليب':t==='بكيرة'?(a.fatStart?'بكيرة تسمين':'بكيرة تخشين'):t==='عجل'?'عجل تسمين':t==='ثور'?'ثور':'أخرى'};
export const purposeFor=type=>type==='بقرة'?'بقرة حليب':type==='بكيرة'?'بكيرة تخشين':type==='عجل'?'عجل تسمين':type==='ثور'?'ثور':'أخرى';
export const isFatHeifer=a=>purposeOf(a)==='بكيرة تسمين';
export const fatKind=a=>{const p=purposeOf(a);return p==='عجل تسمين'?'calf':p==='بكيرة تسمين'?'heifer':null};
export const gsgn=v=>v==null?'—':(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
/* زيادة حيوان: منذ أول وزن (وزن الشراء إن وجد) + آخر فترة بين آخر وزنتين */
export function gainOf(a){const l=weightsOf(a);if(l.length<2)return null;const f=l[0],e=l[l.length-1],d=dayDiff(f.date,e.date),p=l[l.length-2],dr=dayDiff(p.date,e.date);
 return{first:f,last:e,days:d,gain:e.w-f.w,adg:d>0?(e.w-f.w)/d:null,recent:dr>0?{from:p,days:dr,adg:(e.w-p.w)/dr}:null}}
const grp=list=>{const rows=list.map(a=>({a,g:gainOf(a)})).filter(x=>x.g),ad=rows.filter(x=>x.g.adg!==null);
 return{n:list.length,counted:rows.length,adg:ad.length?ad.reduce((s,x)=>s+x.g.adg,0)/ad.length:null,gain:rows.reduce((s,x)=>s+x.g.gain,0)}};
/* ملخص المزرعة: الحاليين (غير مباعين) + المباعين لحالهم */
export function farmGain(){const cur=D.animals.filter(a=>!isSold(a)&&!a.arch),sd=D.animals.filter(a=>isSold(a)),
 c=cur.filter(a=>fatKind(a)==='calf'),h=cur.filter(a=>fatKind(a)==='heifer');
 return{calves:grp(c),heifers:grp(h),all:grp([...c,...h]),sold:grp(sd.filter(a=>fatKind(a))),grow:cur.filter(a=>purposeOf(a)==='بكيرة تخشين').length,cows:cur.filter(a=>purposeOf(a)==='بقرة حليب').length}}
