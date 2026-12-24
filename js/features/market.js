/* أسعار السوق + الربح الحالي: نافذة الأسعار لكل قسم، سعر خاص لحيوان، بطاقة الربح الحالي بمعلومات الحيوان، وكبسات للصفحات */
import {allocAll} from '../domain/alloc.js';
import {MKT,animalProfit,curRate,hasP,isPerKg,priceOf,sectionCurrent} from '../domain/market.js';
import {isSold} from '../domain/animals.js';
import {dbAll,dbPut,setSet} from '../data/db.js';
import {dayDiff,esc,fmtD,num,today,usd} from '../domain/format.js';
import {purposeOf} from '../domain/gain.js';
import {S,D} from '../state.js';
import {showDlg} from '../ui/dialog.js';
import {$,dlg,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';
const sg=v=>(v<0?'−':'')+usd(Math.abs(v));
const hint=(v,cur)=>{const r=curRate(),n=num(v);if(!(n>0))return '';if(!(r>0))return 'سجّل سعر الصرف أول لعرض التحويل';return cur==='USD'?'≈ '+Math.round(n*r).toLocaleString('en-US')+' ل.س':'≈ '+usd(n/r)};
export function openMarket(after){
 const M=S.mkt||{},r=curRate();
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('dollar',22)} أسعار السوق اليوم</h3>
 <div class="note">سعر البيع اليوم لكل قسم. بتدخلو مرة وحدة وبيضل محفوظ ومنحسب عليه لحد ما تغيّرو. <b>التسمين:</b> سعر كيلو الحي. <b>التخشين والأبقار:</b> سعر الحيوان كامل. بتدخلو بالليرة أو بالدولار والتطبيق بيعرضلك التحويل (سعر الصرف الحالي: <b>${r>0?r.toLocaleString('en-US'):'غير مسجّل'}</b>). وبتقدر تحط سعر خاص لحيوان معيّن من بطاقتو (لأنو السعر بيختلف حسب امتلاء الحيوان).</div>
 ${MKT.map(([k,l,pk],i)=>{const p=M[k]||{};return `<div class="card" style="margin:8px 0;padding:10px"><b>${l}</b> <small>${pk?'سعر الكيلو (وزن حي)':'سعر الحيوان كامل'}</small>
 <div class="fg"><label class="f"><span>السعر</span><input name="v${i}" type="number" inputmode="decimal" step="any" min="0" value="${hasP(p)?num(p.v):''}"></label>
 <label class="f"><span>العملة</span><select name="c${i}"><option value="SYP" ${p.cur!=='USD'?'selected':''}>ل.س</option><option value="USD" ${p.cur==='USD'?'selected':''}>$</option></select></label></div><small id="h${i}">${hasP(p)?hint(p.v,p.cur):''}</small></div>`}).join('')}
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} حفظ الأسعار</button><button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 const f=$('form',dlg()),upd=i=>{$('#h'+i,f).textContent=hint(f['v'+i].value,f['c'+i].value)};
 MKT.forEach((_,i)=>{f['v'+i].oninput=f['c'+i].onchange=()=>upd(i)});
 f.onsubmit=async e=>{if(e.submitter&&e.submitter.value!=='ok')return;e.preventDefault();const o={};
  MKT.forEach(([k],i)=>{const v=num(f['v'+i].value);if(v>0)o[k]={v,cur:f['c'+i].value,date:today()}});
  await setSet('mkt',o);dlg().close();toast('انحفظت أسعار السوق');render();if(after)after()};
 showDlg()}
/* سعر خاص لحيوان (بدل سعر القسم) */
export function openAnimalPrice(a,done){
 const k=purposeOf(a),pk=isPerKg(k),p=a.mkt||{};
 dlg().innerHTML=`<form class="dl" method="dialog" autocomplete="off"><h3>${ic('dollar',22)} سعر السوق للحيوان ${esc(a.tag)}</h3>
 <div class="note">${pk?'سعر كيلو الحي':'سعر الحيوان كامل'} لهالحيوان بس (بيحل مكان سعر القسم). بالليرة أو بالدولار.</div>
 <div class="fg"><label class="f"><span>السعر</span><input name="v" type="number" inputmode="decimal" step="any" min="0" value="${hasP(p)?num(p.v):''}"></label>
 <label class="f"><span>العملة</span><select name="c"><option value="SYP" ${p.cur!=='USD'?'selected':''}>ل.س</option><option value="USD" ${p.cur==='USD'?'selected':''}>$</option></select></label></div><small id="ah">${hasP(p)?hint(p.v,p.cur):''}</small>
 <div class="acts"><button class="btn" value="ok">${ic('save',18)} حفظ</button>${hasP(p)?'<button class="btn ghost" type="button" id="apd">استخدم سعر القسم</button>':''}<button class="btn ghost" value="cancel" formnovalidate>إغلاق</button></div></form>`;
 const f=$('form',dlg());f.v.oninput=f.c.onchange=()=>{$('#ah',f).textContent=hint(f.v.value,f.c.value)};
 const save=async mkt=>{const n={...a};if(mkt)n.mkt=mkt;else delete n.mkt;await dbPut('animals',n);D.animals=await dbAll('animals');dlg().close();render();if(done)done(D.animals.find(x=>x.tag===a.tag)||n)};
 f.onsubmit=e=>{if(e.submitter&&e.submitter.value!=='ok')return;e.preventDefault();const v=num(f.v.value);if(!(v>0))return toast('اكتب السعر');save({v,cur:f.c.value,date:today()})};
 if($('#apd',f))$('#apd',f).onclick=()=>save(null);
 showDlg()}
/* بطاقة الربح الحالي بمعلومات الحيوان (للحيوان الموجود بس) */
export function curHTML(a){
 if(isSold(a))return '';
 const x=animalProfit(a),pr=priceOf(a),k=purposeOf(a),pk=isPerKg(k);
 if(k==='ثور'||k==='أخرى')return '';
 const btn=`<div class="acts"><button type="button" class="btn ghost sm" id="mkS">${ic('dollar',16)} أسعار السوق (كل الأقسام)</button><button type="button" class="btn ghost sm" id="mkA">${ic('edit',16)} سعر خاص لهالحيوان</button></div>`;
 if(!x.value)return `<div class="curbox"><b>الربح الحالي (لو انباع اليوم)</b><div class="note">${pr?'ما في وزن مسجّل للحيوان لحساب قيمتو.':(pk?'أدخل سعر كيلو الحي ('+esc(k)+') ليتحسب الربح الحالي.':'أدخل سعر الحيوان كامل ('+esc(k)+') ليتحسب الربح الحالي.')}</div>${btn}</div>`;
 const v=x.value,stale=pk&&v.wdate&&dayDiff(v.wdate,today())>30,L=[];
 const row=(l,val,sign)=>val?`<div class="row2"><span>${l}</span><b>${sign}${usd(Math.abs(val))}</b></div>`:'';
 L.push(`<div class="row2"><span>القيمة الحالية${pk?' ('+Math.round(v.w)+' كغ × '+usd(v.unit)+'/كغ'+(v.own?' · سعر خاص':'')+')':(v.own?' (سعر خاص)':'')}</span><b>+${usd(v.usd)}</b></div>`);
 L.push(row('سعر الشراء',x.buy,'−'),row('علاجات وأجرة دكتور',x.treat,'−'),row('علف موزّع',x.feed,'−'),row('حصته من رواتب العمال',x.labor,'−'),row('حصته من المصاريف العامة',x.exp,'−'),row('إيرادات موزّعة عليه (روث…)',x.inc,'+'),row('حليب',x.milk,'+'));
 return `<div class="curbox ${x.profit<0?'neg':'pos'}"><b>الربح الحالي (لو انباع اليوم)</b><div class="curbig">${sg(x.profit)}</div>${L.join('')}
 ${stale?`<div class="note red">آخر وزن بتاريخ ${fmtD(v.wdate)} (قديم +30 يوم) — سجّل وزن جديد لدقة أعلى.</div>`:''}${x.noFeed?'<div class="note">ما في علف موزّع مسجّل لهالحيوان، فالربح ممكن يطلع أعلى من الحقيقي.</div>':''}${btn}</div>`}
export function bindCur(root,a,reopen){const s=$('#mkS',root),b=$('#mkA',root);
 if(s)s.onclick=()=>openMarket(()=>{const n=D.animals.find(x=>x.tag===a.tag);if(n&&reopen)reopen(n)});
 if(b)b.onclick=()=>openAnimalPrice(a,reopen)}
/* خانات الربح الحالي لصفحة قسم/أكتر (كبسة بتفتح أسعار السوق) */
export function curKpis(keys){
 const A=allocAll();
 return `<div class="kpis">${keys.map(k=>{const s=sectionCurrent(k,A),lab=(MKT.find(m=>m[0]===k)||[k,k])[1],set=hasP((S.mkt||{})[k]);
  return `<button type="button" class="kpi ${s.profit<0?'bad':''}" data-mkt="1"><small>الربح الحالي — ${lab}</small><b>${s.priced?sg(s.profit):(set||s.n===0?'—':'حدد السعر')}</b>${s.missing&&s.n?`<small>${s.missing} بدون سعر/وزن</small>`:''}</button>`}).join('')}</div>`}
export const bindKpis=root=>root.querySelectorAll('[data-mkt]').forEach(b=>b.onclick=()=>openMarket());
