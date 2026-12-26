/* مساعدات نصّية نقية لأوامر المساعد: المبلغ والعملة، نقدي/دين/دفعة، الصيدلية، «بيد» (يلي أعطى الدوا). بدون أي اعتماد على باقي التطبيق. */
const AD=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.');
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const STOPW=new Set(['نقدي','نقد','كاش','نقدا','دين','بالدين','اجل','آجل','بمبلغ','مبلغ','بسعر','بقيمة','من','صيدلية','الصيدلية','للصيدلية','و','بتاريخ','على','عالحساب','والمبلغ','وبمبلغ','وبسعر','وهو','وهي','ولا','أو','او']);
/* المبلغ: أول رقم ما هو رقم الحيوان (skip). العملة: دولار إذا ذُكر «دولار» أو $ وإلا ليرة سورية. */
export function money(q,skip){
 const s=AD(q),re=/(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(ألف|الف|آلاف|الاف|مليون)?/g,usd=/\$|دولار|دلار|usd/i.test(s);let m;
 while((m=re.exec(s))){const raw=m[1].replace(/,/g,'');if(skip&&skip.has(raw))continue;
  let v=+raw;if(m[2])v*=m[2]==='مليون'?1e6:1000;
  return{amount:v,cur:usd?'USD':'SYP',span:[m.index,m.index+m[0].length],src:s}}
 return null}
/* نوع الحركة من الكلمات: cash | debt | pay | null */
export function payKind(T){
 if(T.some(t=>['دفعه','دفعت','سددت','تسديد','سدد','سداد'].includes(t)))return'pay';
 if(T.some(t=>['نقدي','نقدا','نقد','كاش'].includes(t)))return'cash';
 if(T.some(t=>['دين','بالدين','اجل','ذمه','بالاجل'].includes(t)))return'debt';
 return null}
const cut=ws=>{const o=[];for(const w of ws){if(STOPW.has(w)||/^[\d$]/.test(w)||o.length>=2)break;o.push(w)}return o}
/* «بيد X» أو «الدكتور X» أو «X عطاه»؛ أنا / بيدي / عطيته = اسم المزرعة. بيرجّع {v,phrase} */
export function doctorOf(q,farm,firstPerson){
 const s=String(q).replace(/\s+/g,' ').trim(),me=['انا','أنا','بيدي','بيدّي','نفسي'];
 let m=s.match(/(?:بيد|عن طريق|على يد)\s+(.+)$/);
 if(m){const all=m[1].split(' ');let k=0;if(/^(?:الدكتور|دكتور|الدكتوره|دكتوره|د\.?|الاستاذ|الأستاذ|استاذ|أستاذ)$/.test(all[0])&&all.length>1)k=1;
  const w=cut(all.slice(k));if(w.length){const v=w.join(' '),lead=m[0].slice(0,m[0].length-m[1].length);return{v:me.includes(v)?farm:v,phrase:lead+all.slice(0,k+w.length).join(' ')}}}
 m=s.match(/(?:الدكتور|دكتور)\s+(\S+)/);if(m)return{v:m[1],phrase:m[0]};
 m=s.match(/(?:^|\s)(\S+)\s+(?:عطاه|اعطاه|أعطاه|عطاها|اعطاها|ضربه|ضربها|حقنه|حقنها)(?:\s|$)/);
 if(m&&!['سجل','سجلي','اضف','ضيف'].includes(m[1]))return{v:me.includes(m[1])?farm:m[1],phrase:m[0].trim()};
 if(firstPerson)return{v:farm,phrase:''};
 return{v:'',phrase:''}}
/* اسم صيدلية/مورد: أولاً من المسجّلين (الأطول أولاً)، وبعدين بعد كلمة صيدلية/مورد. */
export function nameFrom(q,names,norm,kind){
 const nq=' '+norm(q)+' ';
 const hit=[...names].filter(n=>n&&n!=='(بدون اسم)'&&n!=='—').sort((a,b)=>b.length-a.length).find(n=>nq.includes(' '+norm(n)+' ')||nq.includes(norm(n)));
 if(hit)return{v:hit,known:true};
 const re=kind==='ph'?/(?:^|\s)(?:للصيدلي[ةه]|لصيدلي[ةه]|من صيدلي[ةه]|صيدلي[ةه])\s+(.+)$/:/(?:^|\s)(?:لمورد(?:\s+علف)?|للمورد|للتاجر|مورد(?:\s+علف)?|التاجر|للمعلف)\s+(.+)$/;
 const m=String(q).match(re);if(!m)return{v:'',known:false};
 const w=cut(m[1].trim().split(' '));return{v:w.join(' '),known:false}}
/* اسم العلاج بعد ما نشيل كل شي تاني من الجملة */
export function treatName(q,o){
 let s=AD(q).replace(/\s+/g,' ');
 if(o.pay&&o.pay.span)s=s.slice(0,o.pay.span[0])+' '+s.slice(o.pay.span[1]);
 if(o.doc)s=s.replace(o.doc,' ');
 if(o.phName)s=s.replace(new RegExp('(?:من\\s+)?(?:ل?صيدلي[ةه]\\s+)?'+esc(o.phName),'i'),' ');
 (o.refs||[]).forEach(r=>{if(r)s=s.replace(new RegExp('(?:^|\\s)(?:ل|لل)?(?:ال)?(?:عجل|بكيرة|بكيره|بقرة|بقره|حيوان|ثور)?\\s*(?:رقم\\s*)?'+esc(String(r))+'(?=\\s|$)','i'),' ')});
 s=s.replace(/(?:^|\s)(?:سجلي|سجل|اضف|ضيف|دخلي|دخل)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:اخذ|أخذ|أخد|اخد|اخذت|عطيت\S*|أعطيت\S*|عطين\S*|ضربن\S*|ضربت\S*|عطاه|اعطاه|أعطاه|ضربه|جرعة|جرعه)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:بمبلغ|مبلغ|بسعر|بقيمة|بتكلفة|وبمبلغ|وبسعر)(?=\s|$)/g,' ')
  .replace(/\$|دولار\S*|دلار\S*|ليرة|ليره|سوري\S*|ل\.س/g,' ')
  .replace(/(?:^|\s)(?:نقدي|نقدا|نقد|كاش|بالدين|دين|آجل|اجل)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:انا|أنا|بيدي)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:علاج|للعلاج)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:ل|لل)?(?:ال)?(?:عجل|بكيرة|بكيره|بقرة|بقره|حيوان|ثور|رقم)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:من\s+)?(?:ل?صيدلي[ةه])(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:و|ب|ل)(?=\s)/g,' ')
  .replace(/\s+/g,' ').trim();
 return s}
