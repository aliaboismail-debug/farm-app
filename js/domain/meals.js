/* حاسبة الوجبات والتكلفة (بدون واجهة): تقسيم العلف اليومي على 1–5 وجبات + تكلفة الوجبة واليوم والفترة */
import {num} from './format.js';
/* نسب وأوقات افتراضية قابلة للتعديل: تقسيم المركّز على وجبات أكتر بيقلل خطر الحموضة، والمالئ بيتقسم بنفس النسب */
export const SPLITS={1:[100],2:[50,50],3:[40,30,30],4:[30,25,25,20],5:[20,20,20,20,20]};
export const TIMES={1:['07:00'],2:['07:00','17:00'],3:['06:00','13:00','19:00'],4:['06:00','11:00','16:00','20:00'],5:['06:00','10:00','14:00','18:00','21:00']};
export const MEAL_NAMES=['الأولى','الثانية','الثالثة','الرابعة','الخامسة'];
/* items: [{name,kind:'conc'|'rough',kg,price}] (kg للرأس باليوم، price $/كغ) */
export function planMeals(items,meals,splits,times){
 const n=Math.min(5,Math.max(1,Math.round(num(meals))||1)),sp=(splits&&splits.length===n?splits:SPLITS[n]).map(num),t=times&&times.length===n?times:TIMES[n];
 const tot=sp.reduce((a,b)=>a+b,0)||100,it=items.filter(x=>num(x.kg)>0).map(x=>({...x,kg:num(x.kg),price:num(x.price)}));
 const dayUSD=it.reduce((s,x)=>s+x.kg*x.price,0),dayKg=it.reduce((s,x)=>s+x.kg,0);
 const rows=sp.map((p,i)=>{const f=p/tot,parts=it.map(x=>({name:x.name,kind:x.kind,kg:x.kg*f,usd:x.kg*x.price*f}));return{i,time:t[i],pct:p,parts,kg:dayKg*f,usd:dayUSD*f}});
 const concKg=it.filter(x=>x.kind==='conc').reduce((s,x)=>s+x.kg,0);
 const warn=[];if(n===1&&concKg>=3)warn.push('المركّز '+concKg+' كغ بوجبة وحدة كبير: الأفضل وجبتين أو أكتر لتقليل خطر الحموضة.');
 if(Math.abs(tot-100)>0.01)warn.push('مجموع النسب '+tot+'% مو 100%: الحساب بيتم نسبياً.');
 return{n,rows,dayKg,dayUSD,warn,items:it}}
/* تكلفة فترة: أيام × رؤوس */
export const periodCost=(plan,days,heads)=>{const d=Math.max(0,num(days)),h=Math.max(1,num(heads)||1);return{days:d,heads:h,kg:plan.dayKg*d*h,usd:plan.dayUSD*d*h,items:plan.items.map(x=>({name:x.name,kg:x.kg*d*h,usd:x.kg*x.price*d*h}))}};
