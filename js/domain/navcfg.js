/* ترتيب الأقسام بالشريط السفلي وقائمة «المزيد» (منطق صافي بدون واجهة أو تخزين) */
export const SECTIONS=[
 {id:'home',icon:'home',label:'الرئيسية',tab:'home',tabs:['home']},
 {id:'animals',icon:'cow',label:'عجول وبقر',tab:'animals',tabs:['animals']},
 {id:'weights',icon:'scale',label:'الأوزان',tab:'weights',tabs:['weights']},
 {id:'treatments',icon:'flask',label:'العلاجات',tab:'treatments',tabs:['treatments','stock']},
 {id:'production',icon:'heart',label:'الإنتاج',tab:'inseminations',tabs:['inseminations','calvings','milk']},
 {id:'workers',icon:'user',label:'العمال',tab:'workers',tabs:['workers','wlog']},
 {id:'feed',icon:'wheat',label:'العلف',tab:'feed',tabs:['feed','rations']},
 {id:'premix',icon:'flask',label:'البريمكس',tab:'premix',tabs:['premix']},
 {id:'meals',icon:'wheat',label:'الوجبات والتكلفة',tab:'meals',tabs:['meals']},
 {id:'sales',icon:'dollar',label:'البيع',tab:'sales',tabs:['sales']},
 {id:'scrap',icon:'tag',label:'الستكات',tab:'scrap',tabs:['scrap']},
 {id:'dead',icon:'alert',label:'النافقة',tab:'dead',tabs:['dead']},
 {id:'pens',icon:'building',label:'الحضائر',tab:'pens',tabs:['pens']},
 {id:'incomes',icon:'dollar',label:'إيرادات أخرى (روث…)',tab:'incomes',tabs:['incomes']},
 {id:'expenses',icon:'wallet',label:'مصاريف عامة',tab:'expenses',tabs:['expenses']},
 {id:'doctors',icon:'user',label:'الأطباء',tab:'doctors',tabs:['doctors']},
 {id:'equip',icon:'building',label:'المعدات والآليات',tab:'equip',tabs:['equip','eqlog']},
 {id:'fat',icon:'cow',label:'التسمين',tab:'fat',tabs:['fat']},
 {id:'check',icon:'check',label:'فحص البيانات',tab:'check',tabs:['check']},
 {id:'needs',icon:'scale',label:'احتياج العجل',tab:'needs',tabs:['needs']},
 {id:'calc',icon:'flask',label:'حاسبة الخلطات',tab:'calc',tabs:['calc']},
 {id:'reports',icon:'chart',label:'الملخصات',tab:'reports',tabs:['reports']},
 {id:'guide',icon:'book',label:'الدليل',tab:'guide',tabs:['guide']}];
export const BAR_MAX=4;
export const DEFAULT_NAV={bar:['home','animals','weights','treatments'],more:['sales','scrap','dead','incomes','expenses','doctors','equip','production','feed','premix','meals','fat','check','needs','calc','reports','guide']};
const IDS=SECTIONS.map(s=>s.id);
export const sec=id=>SECTIONS.find(s=>s.id===id);
export const sectionOfTab=tab=>(SECTIONS.find(s=>s.tabs.includes(tab))||SECTIONS[0]).id;
export const HOME='home';
/* يضمن: كل قسم مرة وحدة بالضبط، «الرئيسية» دايماً أول زر بالشريط (ثابتة)، والشريط ≤ 4 بما فيها الرئيسية */
export function normalize(n){const seen=new Set([HOME]),bar=[HOME],more=[];
 const take=(l,out,max)=>{for(const x of(Array.isArray(l)?l:[])){if(IDS.includes(x)&&!seen.has(x)&&out.length<max){seen.add(x);out.push(x)}}};
 take(n&&n.bar,bar,BAR_MAX);take(n&&n.more,more,IDS.length);IDS.forEach(i=>{if(!seen.has(i)){seen.add(i);more.push(i)}});
 return{bar,more}}
/* ينقل قسم لمكان: zone='bar' عند index (استبدال إذا الشريط ممتلئ، والمستبدَل بيروح للمزيد مكان القسم)، أو zone='more'. «الرئيسية» ما بتتحرك */
export function place(nav,id,zone,index=0){
 if(!IDS.includes(id)||id===HOME)return nav;
 const was=nav.more.indexOf(id),bar=nav.bar.filter(x=>x!==id),more=nav.more.filter(x=>x!==id);
 if(zone==='more'){more.splice(Math.min(Math.max(index,0),more.length),0,id);return normalize({bar,more})}
 const i=Math.min(Math.max(index,1),bar.length);
 if(bar.length>=BAR_MAX){const j=Math.min(Math.max(i,1),bar.length-1),out=bar[j];bar[j]=id;more.splice(Math.min(Math.max(was,0),more.length),0,out)}
 else bar.splice(i,0,id);
 return normalize({bar,more})}
