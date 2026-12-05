/* ترتيب الأقسام بالشريط السفلي وقائمة «المزيد» (منطق صافي بدون واجهة أو تخزين) */
export const SECTIONS=[
 {id:'home',icon:'home',label:'الرئيسية',tab:'home',tabs:['home']},
 {id:'animals',icon:'cow',label:'عجول وبقر',tab:'animals',tabs:['animals']},
 {id:'weights',icon:'scale',label:'الأوزان',tab:'weights',tabs:['weights']},
 {id:'treatments',icon:'flask',label:'العلاجات',tab:'treatments',tabs:['treatments']},
 {id:'production',icon:'heart',label:'الإنتاج',tab:'inseminations',tabs:['inseminations','calvings','milk']},
 {id:'feed',icon:'wheat',label:'العلف',tab:'feed',tabs:['feed','mixes','rations']}];
export const BAR_MAX=4;
export const DEFAULT_NAV={bar:['home','animals','weights','treatments'],more:['production','feed']};
const IDS=SECTIONS.map(s=>s.id);
export const sec=id=>SECTIONS.find(s=>s.id===id);
export const sectionOfTab=tab=>(SECTIONS.find(s=>s.tabs.includes(tab))||SECTIONS[0]).id;
/* يضمن: كل قسم مرة وحدة بالضبط (بالشريط أو بالمزيد)، والشريط ≤ 4 وما بيكون فاضي */
export function normalize(n){const seen=new Set(),bar=[],more=[];
 const take=(l,out,max)=>{for(const x of(Array.isArray(l)?l:[])){if(IDS.includes(x)&&!seen.has(x)&&out.length<max){seen.add(x);out.push(x)}}};
 take(n&&n.bar,bar,BAR_MAX);take(n&&n.more,more,IDS.length);IDS.forEach(i=>{if(!seen.has(i)){seen.add(i);more.push(i)}});
 if(!bar.length)return n===DEFAULT_NAV?{bar:[...IDS.slice(0,BAR_MAX)],more:IDS.slice(BAR_MAX)}:normalize(DEFAULT_NAV);
 return{bar,more}}
/* ينقل قسم لمكان: zone='bar' عند index (استبدال إذا الشريط ممتلئ، والمستبدَل بيروح للمزيد مكان القسم)، أو zone='more' */
export function place(nav,id,zone,index=0){
 if(!IDS.includes(id))return nav;
 const was=nav.more.indexOf(id),bar=nav.bar.filter(x=>x!==id),more=nav.more.filter(x=>x!==id);
 if(zone==='more'){if(!bar.length)return nav;more.splice(Math.min(Math.max(index,0),more.length),0,id);return normalize({bar,more})}
 const i=Math.min(Math.max(index,0),bar.length);
 if(bar.length>=BAR_MAX){const j=Math.min(i,bar.length-1),out=bar[j];bar[j]=id;more.splice(Math.min(Math.max(was,0),more.length),0,out)}
 else bar.splice(i,0,id);
 return normalize({bar,more})}
