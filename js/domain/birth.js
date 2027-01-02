/* سجل الولادة ← حيوان المولود (حي أو نافق) + الأهل المشتقين لنموذج التعديل. بدون واجهة */
import {dbAll,dbPut,UNDO} from '../data/db.js';
import {D,S} from '../state.js';
import {freeNo,isSold,noTaken,parseNo} from './animals.js';
import {num} from './format.js';
import {rateInfo} from './rates.js';
import {birthDateOf,damOf,sireOf} from './pedigree.js';
export const STILL='مولود نافق';
/* الأم والأب وتاريخ الولادة من سجل الولادة (للخانات الفاضية ببطاقة الحيوان) */
export function derivedOf(a){const b={...a,dam:'',sire:'',birthDate:''};return{dam:damOf(b),sire:sireOf(b),birthDate:birthDateOf(b)}}
const deadNote=c=>{const s=sireOf({tag:c.calfTag});return 'مولود نافق · الأم: '+(c.geneticDam||c.tag)+' · الأب: '+(s||'غير مسجّل')};
const deadFields=c=>({saleDate:c.date,salePriceSYP:0,dead:true,deadCause:STILL,deadNote:deadNote(c)});
/* بيرجع 'added' أو 'dead' أو 'revived' أو ''. create=false: ما بيضيف حيوان حي جديد (عند تعديل سجل قديم) */
export async function syncCalf(c,create){
 const tag=c.calfTag;if(!tag)return '';
 const a=D.animals.find(x=>x.tag===tag),still=c.status==='نافق';let done='';
 if(!a){if(!create&&!still)return '';
  const ri=rateInfo(c.date),no=parseNo(tag);
  await dbPut('animals',{tag,no:no!==null&&!noTaken(no)?no:freeNo(tag),type:c.sex==='أنثى'?'بكيرة':'عجل',buyDate:c.date,buyWeight:c.calfWeight||'',buyRate:ri?ri.rate:(num(S.rate)||''),notes:'مولود من '+c.tag,...(still?deadFields(c):{})});done=still?'dead':'added'}
 else if(still&&!a.dead&&!isSold(a)){
  /* إذا إلو وزنات أو علاجات بعد يوم الولادة فهو مات بعدين: بيتسجّل من «تسجيل نفوق» */
  if([...D.weights,...D.treatments].some(x=>x.tag===tag&&x.date>c.date))return 'later';
  await dbPut('animals',{...a,...deadFields(c)});done='dead'}
 else if(!still&&a.dead&&a.deadCause===STILL){const n={...a};['saleDate','salePriceSYP','saleRate','dead','deadCause','deadNote'].forEach(k=>delete n[k]);await dbPut('animals',n);done='revived'}
 if(done)D.animals=await dbAll('animals');
 /* انعلّم إنو انعمل، حتى إذا انحذف الحيوان ما يرجع ينضاف لحالو */
 if(still&&c.id!==undefined&&!c.deadSynced&&done!=='later'){await dbPut('calvings',{...c,deadSynced:1});D.calvings=await dbAll('calvings')}
 return done}
/* مرة وحدة: المواليد النافقة المسجّلة قبل 2.68 وما انضافت كحيوان */
export async function fixStillborn(){
 const L=D.calvings.filter(c=>c.status==='نافق'&&c.calfTag&&!c.deadSynced);if(!L.length)return 0;
 let n=0;UNDO.off=true;
 try{for(const c of L){if(!D.animals.some(a=>a.tag===c.calfTag)&&await syncCalf(c,true))n++;else await dbPut('calvings',{...c,deadSynced:1})}D.calvings=await dbAll('calvings')}finally{UNDO.off=false}
 return n}
