/* النسب: الأم والأب والولادة وإنتاج حليب الأم (بدون واجهة).
   المولود بالمزرعة بينعرف نسبو من سجل الولادة والتلقيح، والمشترى من خانتي «الأم» و«الأب» ببطاقتو. */
import {D} from '../state.js';
import {noOf} from './animals.js';
import {addDays,dayDiff,num,today} from './format.js';
export const byTag=t=>D.animals.find(a=>a.tag===String(t||'').trim());
export const calvingOf=a=>D.calvings.find(c=>c.calfTag&&c.calfTag===a.tag)||null;
export const sexOf=a=>{const c=calvingOf(a);return (c&&c.sex)||(/بقر|بكير/.test(a.type||'')?'أنثى':/عجل|ثور/.test(a.type||'')?'ذكر':'')};
export const birthDateOf=a=>{const c=calvingOf(a);return a.birthDate||(c&&c.date)||''};
/* الأب من آخر تلقيح للأم قبل الولادة بمدة حمل معقولة (240–310 يوم). «حامل» أولاً، و«فاضية» ما بتنحسب */
export function sireFromIns(dam,date){if(!dam||!date)return '';
 const L=D.inseminations.filter(i=>i.tag===dam&&i.date&&i.result!=='فاضية'&&dayDiff(i.date,date)>=240&&dayDiff(i.date,date)<=310).sort((x,y)=>x.date.localeCompare(y.date));
 const p=L.filter(i=>i.result==='حامل').pop()||L.pop();return p?(p.sireTag||p.semen||''):''}
export function damOf(a){const c=calvingOf(a);return a.dam||(c?(c.geneticDam||c.tag):'')||''}
export function sireOf(a){const c=calvingOf(a);return a.sire||(c?(c.sire||sireFromIns(c.tag,c.date)):'')||''}
/* شجرة 3 أجيال: الحيوان ← أهلو ← أجدادو */
export function tree(tag,depth=2){const a=byTag(tag);return{tag:tag||'',animal:a||null,
 sire:depth>0?tree(a?sireOf(a):'',depth-1):null,dam:depth>0?tree(a?damOf(a):'',depth-1):null}}
/* رقم البطن من الولادات المسجّلة بالتطبيق (التوأم = بطن واحد) */
export const parityOf=c=>new Set(D.calvings.filter(x=>x.tag===c.tag&&x.date&&x.date<=c.date).map(x=>x.date)).size;
export const twinsOf=c=>D.calvings.filter(x=>x!==c&&x.id!==c.id&&x.tag===c.tag&&x.date===c.date);
export const freemartin=c=>twinsOf(c).some(x=>x.sex&&c.sex&&x.sex!==c.sex);
/* الحليب المسجّل بأول 305 يوم من آخر موسم إلو تسجيلات */
export function milk305(tag){const cal=[...new Set(D.calvings.filter(c=>c.tag===tag&&c.date).map(c=>c.date))].sort();
 for(let i=cal.length-1;i>=0;i--){const from=cal[i],end=addDays(from,304),next=cal[i+1]||'';
  const L=D.milk.filter(m=>m.tag===tag&&m.date>=from&&m.date<=end&&(!next||m.date<next));
  if(L.length)return{kg:L.reduce((s,m)=>s+num(m.kg),0),n:L.length,from,done:today()>end||!!next}}
 return null}
export const certNo=a=>{const n=noOf(a),y=(birthDateOf(a)||a.buyDate||today()).slice(0,4);return y+'-'+String(n===null?a.id:n).padStart(4,'0')};
