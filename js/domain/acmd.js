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
 if(/(?:^|\s)بيد(?:ي|ّي)(?:\s|$)/.test(s))return{v:farm,phrase:''};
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
 s=s.replace(/(?:^|\s)و?(?:ال)?(?:تنبيه|تذكير|نبهني|نبّهني|ذكرني)\s*(?:بعد|كل)?\s*\d+\s*(?:يوم|ايام|أيام|اسبوع|أسبوع|اسابيع|أسابيع|شهر|شهور|اشهر|أشهر)?/g,' ');
 s=s.replace(/(?:^|\s)(?:سجلي|سجل|اضف|ضيف|دخلي|دخل)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:اخذ|أخذ|أخد|اخد|اخذت|عطيت\S*|أعطيت\S*|عطين\S*|ضربن\S*|ضربت\S*|عطاه|اعطاه|أعطاه|ضربه|جرعة|جرعه)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:بمبلغ|مبلغ|بسعر|بقيمة|بتكلفة|وبمبلغ|وبسعر)(?=\s|$)/g,' ')
  .replace(/\$|دولار\S*|دلار\S*|ليرة|ليره|سوري\S*|ل\.س/g,' ')
  .replace(/(?:^|\s)(?:نقدي|نقدا|نقد|كاش|بالدين|دين|آجل|اجل)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:انا|أنا|بيدي)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:علاج|للعلاج)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:ل|لل)?(?:ال)?(?:عجل|بكيرة|بكيره|بقرة|بقره|حيوان|ثور|رقم|رقمو|رقمه|رقمها|يلي|الي|اللي)(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:من\s+)?(?:ل?صيدلي[ةه])(?=\s|$)/g,' ')
  .replace(/(?:^|\s)(?:و|ب|ل)(?=\s)/g,' ')
  .replace(/\s+/g,' ').trim();
 return s}

/* التنبيه: «والتنبيه بعد 30 يوم» أو «بعد يومين» أو «بعد ثلاث أيام» ← عدد الأيام (يوم=1، أسبوع=7، شهر=30) أو 0 إذا ما انذكر */
const NW={واحد:1,اثنين:2,ثلاث:3,ثلاثة:3,اربع:4,اربعة:4,خمس:5,خمسة:5,ست:6,ستة:6,سبع:7,سبعة:7,ثمان:8,ثمانية:8,تسع:9,تسعة:9,عشر:10,عشرة:10,عشرين:20,ثلاثين:30};
const REMU='يومين|اسبوعين|أسبوعين|شهرين|يوم|ايام|أيام|اسبوع|أسبوع|اسابيع|أسابيع|شهر|شهور|اشهر|أشهر';
const REMRE='(?:^|\\s)و?(?:ال)?(?:تنبيه|تذكير|نبهني|نبّهني|ذكرني)\\s*(?:بعد|كل)?\\s*(?:(?:(\\d+|'+Object.keys(NW).join('|')+')\\s*(?:('+REMU+'))?)|('+REMU+'))';
export function remindOf(q){
 const m=AD(q).match(new RegExp(REMRE));
 if(!m)return 0;const u=m[2]||m[3]||'يوم',n=m[1]?(/^\d/.test(m[1])?+m[1]:NW[m[1]]):1;
 if(/^(?:يومين)$/.test(u))return 2;if(/^[اأ]سبوعين$/.test(u))return 14;if(u==='شهرين')return 60;
 return Math.round(n*(/^[اأ]سب/.test(u)?7:/شهر|شهور/.test(u)?30:1))}
/* أكتر من دوا بجملة وحدة: «ابرة فيتامين وابرة رباعي … الفيتامين بسعر $0.4 والرباعي بسعر $0.3». بيرجّع [{name,price:{amount,cur}|null}] أو null إذا أقل من دواءين */
const NOUN=/^و?(?:ابر[ةه]|حقن[ةه]|جرع[ةه]|لقاح|تطعيم|مضاد)$/,DUAL=/^و?(?:ابرتين|حقنتين|جرعتين|لقاحين|تطعيمين)$/;
const NSTOP=/^(?:و|ب|ل|لل)?(?:ال)?(?:سعر|مبلغ|قيم[ةه]|عجل|بكير|بقر|حيوان|ثور|رقم|نقد|دين|بيد|تنبيه|تذكير|انا|أنا|يلي|الي|اللي|مع|على|عالحساب|ابر|حقن|جرع|لقاح)/;
const BRK=/^(?:و|ب|ل|لل)?(?:ال)?(?:عجل|بكير|بقر|حيوان|ثور|رقم|يلي|الي|اللي)/;
/* علاجين أو أكتر بتفاصيل مختلفة لكل واحد: «جرعتين … التهاب بسعر 0.4 بيد محمد نقدي … وجرعة فيتامين بسعر 0.5 بيد علي دين» ← مقاطع نصية، مقطع لكل علاج.
   بيرجّع null إذا مقطع واحد، أو إذا تفاصيل الدفع/بيد/التنبيه مو موجودة بمقطعين على الأقل (وقتها بيشتغل multiTreat بالتفاصيل المشتركة). */
export function splitTreat(q){
 const T=AD(q).replace(/\s+/g,' ').trim().split(' '),cuts=[];
 for(let i=1;i<T.length;i++){
  if(/^و(?:ابر[ةه]|حقن[ةه]|جرع[ةه]|لقاح|تطعيم|مضاد)$/.test(T[i]))cuts.push(i);
  else if(T[i]==='و'&&NOUN.test(T[i+1]||''))cuts.push(i+1)}
 if(!cuts.length)return null;
 const segs=[];let a=0;for(const c of [...cuts,T.length]){segs.push(T.slice(a,c).join(' ').replace(/(?:^|\s)و$/,'').replace(/^و/,'').trim());a=c}
 const strong=x=>/(?:بيد|نقدي|نقدا|كاش|دين|تنبيه|تذكير|مخزون)/.test(x);
 return segs.length>1&&segs.filter(strong).length>=2?segs:null}
export function multiTreat(q){
 const s=AD(q).replace(/\s+/g,' ').trim(),T=s.split(' '),names=[];
 const nm=(j,dual)=>{const o=[];while(j<T.length&&o.length<2){const w=T[j];if(/^[\d$]/.test(w)||w==='و'||NSTOP.test(w)||(dual&&o.length&&/^و./.test(w)))break;o.push(w);j++}return o};
 for(let i=0;i<T.length;i++){
  if(NOUN.test(T[i])){const n=nm(i+1);if(n.length){names.push({noun:T[i].replace(/^و/,''),w:n});i+=n.length}}
  else if(DUAL.test(T[i])){const a=nm(i+1,true);if(!a.length)continue;const k=i+1+a.length;let b=[];
   if(T[k]==='و')b=nm(k+1);else if(/^و./.test(T[k]||'')){const r=T[k].slice(1);b=[r,...nm(k+1).slice(0,1)].filter(Boolean)}
   if(b.length){const nn=T[i].replace(/^و/,'').startsWith('ابر')?'ابرة':T[i].startsWith('حقن')?'حقنة':T[i].startsWith('جرع')?'جرعة':'لقاح';names.push({noun:nn,w:a},{noun:nn,w:b});i=k+b.length}}}
 if(names.length<2)return null;
 const items=names.map(x=>({name:x.noun+' '+x.w.join(' '),key:x.w[0].replace(/^ال/,''),price:null}));
 /* سعر كل دوا: أول رقم بعد اسمو (حتى 5 كلمات، وقبل ما يبدأ دوا تاني أو التنبيه أو نقدي/دين) */
 items.forEach((it,ix)=>{
  const others=items.filter((_,j)=>j!==ix).map(o=>o.key);
  for(let i=0;i<T.length&&!it.price;i++){
   const w=T[i].replace(/^و/,'').replace(/^ال/,'');if(!w.startsWith(it.key))continue;
   const seg=[];for(let j=i+1;j<T.length&&seg.length<5;j++){const x=T[j],c=x.replace(/^و/,'').replace(/^ال/,'');
    if(BRK.test(x)||NOUN.test(x)||DUAL.test(x)||others.some(k=>c.startsWith(k))||/^(?:و?(?:ال)?تنبيه|و?(?:ال)?تذكير|نقد|دين|بيد)/.test(x.replace(/^و/,'')))break;seg.push(x)}
   const m=money(seg.join(' '));if(m)it.price={amount:m.amount,cur:m.cur}}});
 return items}
/* عامل جديد: «سجل عامل جديد اسمو احمد تركمان دوام كامل بدون عطل اجرتو الاسبوعي 2500» */
const WSTOP=/^(?:و?نوع|و?[اأإ]?لدوام|دوام|و?راتب\S*|و?براتب|و?[اأإ]جر\S*|و?بأجر\S*|و?[اأإ]جار\S*|و?يومي\S*|و?شهري\S*|و?[اأإ]سبوعي\S*|مياوم\S*|بدون|مع|و?عمر\S*|كامل|و?يشتغل|و?بدو|براتب|وراتب)$/;
export function workerOf(q){
 const s=AD(q).replace(/\s+/g,' ').trim();
 const m=s.match(/(?:^|\s)[اإأ]سم(?:ه|و|ها)?(?:\s+العامل[ةه]?)?\s+(.+)$/)||s.match(/(?:^|\s)عامل[ةه]?(?:\s+جديد[ةه]?)?\s+(.+)$/);
 let name='';if(m){const o=[];for(const w of m[1].split(' ')){if(/^[\d$]/.test(w)||WSTOP.test(w)||o.length>=3)break;o.push(w)}name=o.join(' ')}
 const offMode=/بدون\s+عطل|كل\s+[اأ]لأيام|كل\s+الايام|كل\s+الأيام/.test(s)?'بدون عطلة':/مياوم/.test(s)?'مياومة':/مع\s+عطل|عطل[ةه]\s+الجمع/.test(s)?'مع عطلة':null;
 const payPeriod=/[اأإ]سبوع/.test(s)?'أسبوعي':/يومي|باليوم|[اأإ]جر\s+اليوم|مياوم/.test(s)?'يومي':/شهر/.test(s)?'شهري':null;
 const sal=money(name?s.replace(name,' '):s);
 return{name,offMode,payPeriod,sal}}
/* نفس الجملة بدون «والتنبيه بعد 30 يوم» حتى ما ينقرأ الرقم كمبلغ */
export const noRemind=q=>AD(q).replace(new RegExp(REMRE,'g'),' ');

/* علاج من مخزون المزرعة: «اعطيت العجل C313 5 مل من دوا كذا من المخزون». بيرجّع null إذا ما ذكر «من المخزون»،
   {err:'noitem'} إذا ما لقى الدوا بالمخزون، وإلا {item,unit,qty} (qty=0 إذا ما ذكر كمية). items: [{item,unit}] من stockSummary */
const NZ=s=>AD(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u064Aa-z0-9.\s]/g,' ').replace(/\s+/g,' ').trim();
const SVIA=/(?:^|\s)من\s*(?:ال)?(?:مخزون|مخزن)|من\s*صيدليه\s*(?:ال)?(?:مزرعه|مزرعتي|تبعنا|تبعي|عندنا)|من\s*عندنا(?:\s|$)/;
export function stockUse(q,items){
 const s=NZ(q);if(!SVIA.test(s))return null;
 const W=s.split(' ').map(w=>w.replace(/^(?:وال|بال|فال|لل|ال|و|ب|ل)(?=.{2,})/,''));
 let best=null;
 for(const it of items||[]){const nm=NZ(it.item);if(!nm)continue;
  const iw=nm.split(' ').map(w=>w.replace(/^(?:ال)(?=.{2,})/,'')).filter(w=>w.length>1);
  if(iw.length&&iw.every(w=>W.includes(w)||s.includes(nm))||s.includes(nm)){const sc=nm.length;if(!best||sc>best.sc)best={it,sc}}}
 if(!best)return{err:'noitem'};
 const m=s.match(/(\d+(?:\.\d+)?)\s*(مل|ملل|ملي|ml|cc|سي\s*سي|غرام|غ|جرام|غم|g|كغ|كيلو|كلغ)(?=\s|$)/);
 let qty=0;if(m){qty=+m[1];const u=m[2],su=NZ(best.it.unit||'');if(/^(?:كغ|كيلو|كلغ)$/.test(u)&&/^(?:غ|غرام|جرام|g)/.test(su))qty*=1000}
 return{item:best.it.item,unit:best.it.unit||'',qty}}
