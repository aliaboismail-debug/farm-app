/* أوامر المساعد: حذف / تعديل / أرشفة / إضافة. بدون واجهة وبدون حفظ: بيرجّع بطاقة تأكيد، والواجهة بتنفّذ بعد ضغط «تأكيد».
   المبدأ: ما بنخمّن. إذا في أكتر من سجل بنخلّيك تختار، وإذا الجملة ناقصة بنفتح النموذج. */
import {D} from '../state.js';
import {money} from './acmd.js';
import {animalHistory,byNo,isArch,isSold,noOf} from './animals.js';
import {docAccount,sypOf} from './doctors.js';
import {ENT} from './entities.js';
import {addDays,fmtD,num,today} from './format.js';
const AD=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const NZ=s=>AD(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u064Aa-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const QW=/^(كيف|شو|ليش|وين|فين|هل|قديش|كم|اي|لماذا|امتي|ايمت)$/;
const VDEL=/^(احذف|حذف|تحذف|بحذف|نحذف|امسح|مسح|تمسح|بمسح|شيل|تشيل|بشيل|الغي|الغ|امحي|امحيلي)(ي|لي|و|ه|ها|لو|يه|يها|يلي)?$/;
const VEDIT=/^(عدل|تعدل|بعدل|تعديل|غير|تغير|بغير|صحح|تصحح|خلي|بدل)(ي|لي|و|ه|ها|لو|يلي)?$/;
const VARC=/^(ارشف|تارشف|بارشف)(ي|لي|و|ه|ها)?$/;
const VBACK=/^(رجع|رجعلي|طالع|طلع|طالعلي|رجعو|رجعها)$/;
const VSALE=/^(بعت|بعنا|انباع|انباعت|بيع)(و|ه|ها|لي)?$/;
const VDEAD=/^(مات|ماتت|نفق|نفقت|توفي)$/;
const VINS=/^(لقحت|لقحنا|تلقحت|انلقحت)(ه|ها|و)?$/;
const VADD=/^(سجل|سجلي|اضف|ضيف|ضيفي|دخل|دخلي|زيد|حط)(لي|و|ها)?$/;
const NAMES={weights:'وزنة',treatments:'علاج',inseminations:'تلقيح',calvings:'ولادة',milk:'تسجيل حليب',expenses:'مصروف',wlog:'سجل عامل',workers:'عامل',doctors:'طبيب',feed:'حركة علف',stock:'حركة مخزون',animals:'حيوان',incomes:'إيراد',sales:'بيع',mixes:'خلطة',rations:'توزيع علف',equip:'معدّة'};
const STORE=[['animals',/(بقره|بقر|ابقار|بقرات) (ال)?حليب/],['weights',/وزنه|الوزنه|وزن|الوزن|اوزان/],['inseminations',/تلقيح|التلقيح/],['calvings',/ولاده|الولاده|مولود/],['treatments',/علاج|العلاج|لقاح|اللقاح|جرعه|الجرعه|دوا|الدوا|ابره|الابره/],['milk',/حليب|الحليب/],['expenses',/مصروف|المصروف|مصاريف|فاتوره/],['wlog',/سلفه|السلفه|خصم|مكافاه|غياب|اجازه/],['workers',/عامل|العامل|عمال/],['doctors',/طبيب|الطبيب|دكتور|الدكتور/],['feed',/علف|العلف|مورد/],['stock',/مخزون|المخزون/],['rations',/توزيع/],['mixes',/خلطه|الخلطه/],['equip',/معده|المعده|الجرار|الحلابه/],['incomes',/ايراد|الايراد/],['sales',/فاتوره البيع|البيعه/],['animals',/عجل|العجل|عجول|بقره|البقره|بقر|ابقار|بكيره|البكيره|بكاكير|ثور|الثور|حيوان|الحيوان|راس/]];
const storeOf=n=>{const s=' '+n+' ';const h=STORE.find(([,re])=>new RegExp(' (?:و|ل|ب|لل)?(?:'+re.source+')(?=[ وهاي])').test(s));return h?h[0]:null};
function tagsIn(n){const s=' '+n.replace(/\b([a-z]) (\d+)/g,'$1$2')+' ',out=[];
 for(const a of D.animals){const t=NZ(a.tag);if(t&&new RegExp('(?:^|[^a-z0-9])'+t+'(?![a-z0-9])').test(s))out.push(a)}
 if(!out.length){const m=s.match(/ رقم(?:و|ه|ها)? (\d+) /);if(m){const a=D.animals.find(x=>noOf(x)===+m[1]);if(a)out.push(a)}}
 return out}
/* التاريخ: اليوم / امبارح / 5-3 / 5-3-2026 */
function dateIn(q){const s=AD(q),n=NZ(q);if(/(^| )(امبارح|مبارح|البارحه)( |$)/.test(n))return addDays(today(),-1);if(/(^| )اليوم( |$)/.test(n))return today();
 const m=s.match(/(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?/);if(!m||+m[2]>12||+m[1]>31)return null;const y=m[3]||today().slice(0,4);
 return y+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0')}
const cut=s=>String(s).length>40?String(s).slice(0,40)+'…':String(s);
export function label(k,r){
 if(k==='animals')return r.tag+' · '+(r.type||'')+(isArch(r)?' (أرشيف)':'');
 if(k==='workers'||k==='doctors'||k==='mixes'||k==='equip')return r.name||'';
 const v=k==='weights'?num(r.weight)+' كغ':k==='milk'?num(r.kg)+' كغ':k==='expenses'?(r.kind||'')+' '+num(r.amount).toLocaleString('en-US')+' '+(r.cur||''):k==='treatments'?(r.name||r.kind||''):k==='inseminations'?(r.result||''):k==='calvings'?(r.calfTag?'المولود '+r.calfTag:r.status||''):k==='wlog'?(r.worker||'')+' '+(r.kind||'')+(num(r.amount)?' '+num(r.amount).toLocaleString('en-US'):''):k==='feed'?(r.supplier||'')+' '+(r.item||r.kind||''):k==='stock'?(r.item||'')+' '+(r.kind||''):r.name||r.item||r.kind||'';
 return cut(fmtD(r.date)+(r.tag&&k!=='wlog'?' · '+r.tag:'')+' · '+v)}
const say=(text,acts)=>({text,acts:acts||[],topic:'cmd'});
const confirmCard=(title,rows,cmd,extra)=>({text:title,card:{title,rows},acts:[{label:'تأكيد',cmd},{label:'إلغاء',cancel:true},...(extra||[])],topic:'cmd'});
const newest=l=>[...l].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id-a.id);

/* ---------- حذف ---------- */
function delOne(k,r){
 const title='تأكيد حذف '+NAMES[k],rows=[[NAMES[k],label(k,r)]],done='انحذف '+NAMES[k]+' «'+label(k,r)+'». إذا غلط اضغط «تراجع» فوق.';
 if(k==='animals'){const h=animalHistory(r);
  if(h.total)return say('«'+r.tag+'» ما بينحذف لأنو إلو سجل ('+h.parts.join('، ')+')، وحذفو بيخرّب حسابات المزرعة. فيك بدل الحذف:',
   [!isArch(r)&&{label:'أرشفة',show:archOne(r,true)},!isSold(r)&&{label:'تسجيل نفوق',dead:r.tag},{label:'بطاقة الحيوان',animal:r.tag}].filter(Boolean))}
 if(k==='doctors'){const a=docAccount(r.name);
  if(a.rows.some(t=>sypOf(t)>0))return say('الطبيب «'+r.name+'» ما بينحذف لأنو إلو أجور أو دفعات بمصاري. إذا تجريبية احذفها أول من بطاقتو.',[{label:'افتح الأطباء',tab:'doctors'}]);
  return confirmCard(title,rows,{op:'del',list:[...a.rows.map(t=>['treatments',t.id]),['doctors',r.id]],done})}
 if(k==='treatments'&&r.drAcc)return say('هالسجل تابع لحساب الطبيب «'+r.drAcc+'»، احذفو من بطاقتو حتى تنحذف الزيارة كاملة.',[{label:'افتح الأطباء',tab:'doctors'}]);
 if(k==='sales')return say('حذف البيع من صفحة المبيعات، لأنو بيرجّع الحيوان وبيعدّل الحسابات.',[{label:'افتح المبيعات',tab:'sales'}]);
 const list=[[k,r.id]];
 if(k==='workers'){const L=D.wlog.filter(x=>x.worker===r.name);L.forEach(x=>list.push(['wlog',x.id]));if(L.length)rows.push(['معو','سجلات العامل ('+L.length+')'])}
 if(k==='equip')D.eqlog.filter(x=>x.equip===r.name).forEach(x=>list.push(['eqlog',x.id]));
 if(k==='calvings'&&r.calfTag)rows.push(['ملاحظة','المولود '+r.calfTag+' بيضل مسجّل كحيوان']);
 return confirmCard(title,rows,{op:'del',list,done})}
/* ---------- أرشفة ---------- */
function archOne(a,on){
 if(!on&&(isSold(a)||a.dead))return say('«'+a.tag+'» مسجّل '+(a.dead?'نافق':'مباع')+'، فبيضل بالأرشيف. إذا التسجيل غلط احذف البيع أو النفوق من صفحتو.',[{label:'بطاقة الحيوان',animal:a.tag}]);
 if(on&&isArch(a))return say('«'+a.tag+'» أصلاً بالأرشيف.',[{label:'بطاقة الحيوان',animal:a.tag}]);
 if(!on&&!a.arch)return say('«'+a.tag+'» مو بالأرشيف.',[{label:'بطاقة الحيوان',animal:a.tag}]);
 return confirmCard(on?'تأكيد أرشفة':'تأكيد إرجاع من الأرشيف',[['الحيوان',a.tag+' · '+(a.type||'')],['الأثر',on?'بيطلع من القوائم، وحساباتو بتضل':'بيرجع على «الحالية»']],{store:'animals',rec:{...a,arch:on},done:on?'انأرشف '+a.tag+'.':'رجع '+a.tag+' من الأرشيف.'})}

/* ---------- تحديد السجل المقصود ---------- */
function find(k,n,q,tags){
 let L=(D[k]||[]).slice();const d=dateIn(q),s=' '+n+' ';
 if(k==='animals'){if(tags.length)return{L:tags,exact:true};
  const T=/(بقره|بقر|ابقار|حليب)/.test(s)?'بقرة':/بكير|بكاكير/.test(s)?'بكيرة':/ثور/.test(s)?'ثور':/عجل|عجول/.test(s)?'عجل':'';
  return{L:L.filter(a=>!isArch(a)&&(!T||a.type===T)).sort(byNo),exact:false}}
 if(k==='workers'||k==='doctors'||k==='mixes'||k==='equip'){const h=L.filter(r=>NZ(r.name).split(' ').some(w=>w.length>2&&s.includes(' '+w+' ')));return{L:h.length?h:L,exact:!!h.length}}
 let f=false;
 if(tags.length){const set=new Set(tags.map(a=>a.tag));L=L.filter(r=>set.has(r.tag)||(k==='calvings'&&set.has(r.calfTag)));f=true}
 if(k==='wlog'){const w=D.workers.find(x=>NZ(x.name).split(' ').some(p=>p.length>2&&s.includes(' '+p+' ')));if(w){L=L.filter(r=>r.worker===w.name);f=true}}
 if(d){L=L.filter(r=>r.date===d);f=true}
 L=newest(L);
 if(/ (اخر|الاخير|الاخيره|اخره) /.test(s))return{L:L.slice(0,1),exact:true};
 return{L,exact:f}}
const choose=(k,L,fn,ask)=>say(ask+' (اضغط على المقصود'+(L.length>12?'، أو اكتب رقمو':'')+'):',L.slice(0,12).map(r=>({label:label(k,r),show:fn(r)})));
function target(k,n,q,tags,fn,verb){
 const{L,exact}=find(k,n,q,tags);
 if(!L.length)return say('ما لقيت '+NAMES[k]+' مطابق'+(tags.length?' للحيوان '+tags.map(a=>a.tag).join('، '):'')+'، فما عملت شي.');
 if(L.length===1&&exact)return fn(L[0]);
 return choose(k,L,fn,'أي '+NAMES[k]+' بدك '+verb+'؟')}

/* ---------- تعديل ---------- */
const FIELDS=[
 ['animals','buyWeight',/وزن (ال)?شرا/,'num'],['animals','saleWeight',/وزن (ال)?بيع/,'num'],['animals','color',/لون|اللون/,'text'],['animals','breed',/سلاله|السلاله/,'text'],['animals','seller',/البايع|بايع/,'text'],['animals','buyer',/المشتري/,'text'],['animals','birthDate',/تاريخ (ال)?ولاده/,'date'],['animals','buyDate',/تاريخ (ال)?شرا/,'date'],['animals','notes',/ملاحظ/,'text'],['animals','type',/ النوع | نوع /,'opt'],['animals','dam',/ (الام|امو|امها) /,'text'],['animals','sire',/ (الاب|ابوه|ابوها) /,'text'],
 ['workers','salary',/راتب|اجره|اجرت/,'num'],['workers','age',/عمر/,'text'],
 ['weights','weight',/وزن/,'num'],['milk','kg',/حليب|كميه/,'num'],['expenses','amount',/مصروف|مبلغ/,'num'],['inseminations','result',/نتيجه/,'opt'],['treatments','doctor',/ بيد /,'text'],['treatments','name',/اسم (ال)?(دوا|لقاح|علاج)/,'text'],['treatments','remindDays',/تنبيه|تذكير/,'num']];
const ANIMALISH=/ (عجل|العجل|بقره|البقره|بكيره|البكيره|ثور|الثور|حيوان|الحيوان) /;
function valueOf(type,q,n,tags,f,k){
 if(type==='date')return dateIn(q);
 if(type==='num'){let s=AD(q);tags.forEach(a=>{s=s.replace(new RegExp(a.tag,'ig'),' ')});s=s.replace(/رقم\S*\s*\d+/g,' ');
  const all=[...s.matchAll(/(\d+(?:[.,]\d+)*)\s*(ألف|الف|مليون)?/g)];if(!all.length)return null;const m=all[all.length-1];let v=+m[1].replace(/,/g,'');if(m[2])v*=m[2]==='مليون'?1e6:1000;return v}
 const m=String(q).match(/(?:^|\s)(?:إلى|الى|صار|صارت|خليه|خليها|=|:)\s*(.+)$/)||String(q).match(/(?:^|\s)(?:ل|لـ)\s+(.+)$/);if(!m)return null;const v=m[1].trim();
 if(type==='opt'){const o=((ENT[k].fields.find(x=>x.k===f)||{}).o||[]).find(x=>NZ(x)===NZ(v));return o||null}
 return v}
const fieldName=(k,f)=>String((ENT[k].fields.find(x=>x.k===f)||{}).l||f).split(/[(*—:]/)[0].trim();
function editCmd(q,n,tags){
 const s=' '+n+' ';
 let h=FIELDS.find(([k,,re])=>re.test(s)&&(k!=='weights'||!/وزن (ال)?(شرا|بيع)/.test(s)));
 const k=h?h[0]:storeOf(n)||(tags.length?'animals':null);
 if(!k||!ENT[k])return say('شو بدك تعدّل؟ مثال: «عدّل وزن الشراء للعجل E116 إلى 200» أو «غيّر راتب أحمد إلى 800 ألف».');
 if(h&&k!=='workers'&&k!=='animals'&&ANIMALISH.test(s)&&k==='expenses')h=null;
 const form=r=>({label:'افتح نموذج التعديل',form:{store:k,id:r.id}});
 return target(k,n,q,tags,r=>{
  if(!h)return say('افتحلك نموذج تعديل «'+label(k,r)+'»:',[form(r)]);
  const[,f,,type]=h,v=valueOf(type,q,n,tags,f,k);
  if(v===null||v===''||(k==='treatments'&&r.drAcc))return say('ما فهمت القيمة الجديدة لـ «'+fieldName(k,f)+'». اكتب مثلاً «… إلى 200»، أو عدّلها بالنموذج:',[form(r)]);
  const old=r[f],show=x=>x===undefined||x===null||x===''?'فاضي':type==='date'?fmtD(x):type==='num'?num(x).toLocaleString('en-US'):String(x);
  return confirmCard('تأكيد التعديل',[[NAMES[k],label(k,r)],['الخانة',fieldName(k,f)],['القديم',show(old)],['الجديد',show(v)]],{store:k,rec:{...r,[f]:v},done:'تعدّل «'+fieldName(k,f)+'» إلى '+show(v)+'.'},[form(r)])},'تعدّلو')}

/* ---------- الأوامر (غير الإضافة) ---------- */
export function agentCmd(q){
 if(/[؟?]\s*$/.test(q))return null;
 const n=NZ(q),W=n.split(' ');if(!n||QW.test(W[0])||W.includes('كيف'))return null;
 const head=W.slice(0,4),has=re=>head.some(w=>re.test(w.replace(/^و/,''))),tags=tagsIn(n),s=' '+n+' ';
 if(has(VDEL)){const k=storeOf(n)||(tags.length?'animals':D.workers.some(w=>s.includes(' '+NZ(w.name)+' '))?'workers':(D.doctors||[]).some(w=>s.includes(' '+NZ(w.name)+' '))?'doctors':null);
  if(!k)return say('شو بدك تحذف؟ مثال: «احذف آخر وزنة لـ E116» أو «احذف مصروف امبارح» أو «احذف العامل أحمد».');
  return target(k,n,q,tags,r=>delOne(k,r),'تحذف')}
 const back=has(VBACK)&&/ارشيف/.test(s);
 if(has(VARC)||back){if(!tags.length)return say('أي حيوان؟ اكتب رقمو، مثال: «أرشف E116». (باقي السجلات بتتأرشف لحالها لما تخلص)');return tags.length===1?archOne(tags[0],!back):choose('animals',tags,a=>archOne(a,!back),'أي حيوان؟')}
 if(tags.length===1&&/ (حامل|معشره|فاضيه) /.test(s)){const a=tags[0],res=/ فاضيه /.test(s)?'فاضية':'حامل',i=newest(D.inseminations.filter(x=>x.tag===a.tag))[0];
  if(!i)return say('ما في تلقيح مسجّل لـ '+a.tag+'.',[{label:'سجّل تلقيح',form:{store:'inseminations',pre:a.tag}}]);
  return confirmCard('تأكيد نتيجة فحص الحمل',[['البقرة',a.tag],['تلقيح بتاريخ',fmtD(i.date)],['النتيجة',(i.result||'—')+' ← '+res]],{store:'inseminations',rec:{...i,result:res},done:'انسجلت نتيجة '+a.tag+': '+res+'.'})}
 if(has(VEDIT))return editCmd(q,n,tags);
 if(has(VDEAD)&&tags.length===1)return say('بدك تسجّل نفوق '+tags[0].tag+'؟ النموذج بيطلب التاريخ والسبب وبعدين بتأكد.',[{label:'سجّل نفوق '+tags[0].tag,dead:tags[0].tag}]);
 if(has(VSALE)&&tags.length)return say('البيع بدو وزن وسعر ومشتري. افتح المبيعات وضيف بيعة لـ '+tags.map(a=>a.tag).join('، ')+':',[{label:'سجّل بيعة',sale:true}]);
 if(has(VINS)&&tags.length===1){const a=tags[0],rec={date:dateIn(q)||today(),tag:a.tag,method:/ (فحل|طبيعي) /.test(s)?'فحل (طبيعي)':'تلقيح صناعي',result:'بانتظار الفحص',checkDays:60};
  return confirmCard('تأكيد تسجيل تلقيح',[['البقرة',a.tag],['التاريخ',fmtD(rec.date)],['الطريقة',rec.method]],{store:'inseminations',rec,done:'انسجل تلقيح '+a.tag+'.'},[{label:'تفاصيل أكتر',form:{store:'inseminations',pre:a.tag}}])}
 return null}

/* ---------- إضافة (بعد أوامر الوزن والعلاج والدفعات الموجودة) ---------- */
const EXP=[[/كهربا|كهرباء/,'كهرباء'],[/ (مي|ماء|الماء|المي) /,'ماء'],[/مازوت|بنزين|وقود|محروقات/,'وقود / محروقات'],[/صيانه|تصليح/,'صيانة'],[/ نقل |اجره السياره/,'نقل'],[/ايجار|اجار/,'إيجار'],[/ضريب|ضرايب|رسوم/,'ضرائب ورسوم']];
export function agentAdd(q){
 if(/[؟?]\s*$/.test(q))return null;
 const n=NZ(q),W=n.split(' ');if(!n||QW.test(W[0])||W.includes('كيف'))return null;
 const head=W.slice(0,4),add=head.some(w=>VADD.test(w)),born=head.some(w=>/^(ولدت|خلفت)$/.test(w)),tags=tagsIn(n),s=' '+n+' ',date=dateIn(q)||today();
 if(born&&tags.length===1)return say('مبروك. عبّي المولود بالنموذج واضغط حفظ:',[{label:'سجّل ولادة '+tags[0].tag,form:{store:'calvings',pre:tags[0].tag}}]);
 if(!add)return null;
 const k=storeOf(n);
 if(k==='expenses'){const m=money(q);if(m){const hit=EXP.find(([re])=>re.test(s)),rec={date,kind:hit?hit[1]:'أخرى',amount:m.amount,cur:m.cur==='USD'?'$':'ل.س',...(hit?{}:{notes:q.trim()})};
   const t=m.amount.toLocaleString('en-US')+' '+rec.cur;return confirmCard('تأكيد تسجيل مصروف',[['النوع',rec.kind],['المبلغ',t],['التاريخ',fmtD(date)]],{store:'expenses',rec,done:'انسجل مصروف '+rec.kind+' '+t+'.'},[{label:'عدّل قبل الحفظ',form:{store:'expenses'}}])}}
 if(k==='milk'){const kg=AD(q).match(/(\d+(?:\.\d+)?)\s*(كغ|كيلو|لتر|ليتر)/),last=newest(D.milk).find(x=>num(x.priceSYP));
  if(kg&&last){const tag=tags.length===1?tags[0].tag:'الكل',rec={date,tag,kg:+kg[1],priceSYP:num(last.priceSYP)};
   return confirmCard('تأكيد تسجيل حليب',[['البقرة',tag],['الكمية',rec.kg+' كغ'],['سعر الكغ (آخر سعر)',rec.priceSYP.toLocaleString('en-US')+' ل.س'],['التاريخ',fmtD(date)]],{store:'milk',rec,done:'انسجل '+rec.kg+' كغ حليب.'},[{label:'غيّر السعر',form:{store:'milk',pre:tags[0]&&tags[0].tag}}])}}
 if(k&&ENT[k])return say('ناقصني تفاصيل. فتحلك نموذج «'+NAMES[k]+'»:',[{label:'افتح النموذج',form:{store:k,pre:tags[0]&&tags[0].tag}}]);
 return null}
