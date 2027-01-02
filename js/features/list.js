/* قوائم السجلات: بحث، فلترة، تحديد جماعي */
import {dbAll,dbDel,dbPut,req,tx} from '../data/db.js';
import {FACC,TACC,feedGroups,negRows,pharmCalc,pharmGroups,supplierBalances,tKind,unpaidDebts} from '../domain/accounts.js';
import {fatKind,farmGain} from '../domain/gain.js';
import {adg,animalHistory,archKind,buyUSD,byNo,isArch,isSold,lastW,noOf,withdrawInfo} from '../domain/animals.js';
import {openCertificate} from './certificate.js';
import {archMap,finishedItems} from '../domain/archive.js';
import {breedAll,calvingDue,activeIns} from '../domain/breeding.js';
import {laborMonthUSD,modeOf,periodOf,MONEY_KINDS,statusToday,workerBalance,workerMonth} from '../domain/workers.js';
import {openCows} from './cows.js';
import {profitReport} from '../domain/profit.js';
import {WSPEC,expUSD,secsText} from '../domain/alloc.js';
import {openProfit} from './profit.js';
import {bindKpis,curKpis} from './market.js';
import {openPayroll} from './payroll.js';
import {stockAlerts,stockSummary} from '../domain/stock.js';
import {equipSummary} from '../domain/equip.js';
import {FARM_SRC} from '../domain/srcconst.js';
import {feedItems,feedMonth,mixCost,rationDay,rationParts} from '../domain/mixes.js';
import {milkStats,milkSYP,milkUSD} from '../domain/milk.js';
import {dueAll} from '../domain/dashboard.js';
import {ENT} from '../domain/entities.js';
import {dayDiff,esc,fmtD,num,sgn,syp,today,usd} from '../domain/format.js';
import {badBuyRates} from '../domain/rates.js';
import {D,S,V,sel} from '../state.js';
import {$,toast} from '../ui/dom.js';
import {ic} from '../ui/icons.js';
import {render} from '../ui/shell.js';
import {openAnimal} from './animal.js';
import {openSaleInvoice} from './invoice.js';
import {integrityKeys} from '../domain/integrity.js';
import {openBulk,openForm} from './forms.js';
import {openQRSheet,openScan} from './qr.js';
import {openFeedPay,openFeedStmt,openPay,openPharm} from './statements.js';
const clip=o=>o.att&&o.att.length?` <span class="tag sold ib">${ic('clip',12)}${o.att.length}</span>`:'';
let DUE=new Map(),UNP=new Map(),ARCHN=0;
const meta=(i,t)=>`<span class="mi">${ic(i,14)}${t}</span>`;
const KCLS={'شراء دين':'debt','شراء نقدي':'cash','دفعة على الحساب':'pay',[FARM_SRC]:'pay'};
const arA=tag=>{const a=D.animals.find(x=>x.tag===tag);return a&&isArch(a)?a:null};
function treatRow(o){const kd=tKind(o),x=DUE.get(o.id),isPay=kd==='دفعة على الحساب';
 const st=x?(x.late>0?'late':x.late>=-7?'soon':''):'';
 const badge=x?(x.late>0?`<span class="pill late">${ic('clock',13)}متأخر ${x.late} يوم</span>`:x.late===0?`<span class="pill soon">${ic('bell',13)}اليوم</span>`:`<span class="pill ${st}">${ic('bell',13)}بعد ${-x.late} يوم</span>`):'';
 return `<div class="ico ${KCLS[kd]||''}">${ic(isPay?'wallet':'syringe',20)}</div><div class="main"><b>${isPay?(o.drAcc?'دفعة للطبيب '+esc(o.drAcc):'دفعة على الحساب'):(UNP.has(o.id)&&arA(o.tag)?'<span style="color:#c0392b">★ </span>':'')+esc(o.name)+' <span class="tg">'+esc(o.tag)+'</span>'}${clip(o)}</b>
 <div class="meta">${meta('calendar',fmtD(o.date))}${o.pharmacy?meta('building',esc(o.pharmacy)+(o.pharmLoc?' ('+esc(o.pharmLoc)+')':'')):''}${o.src===FARM_SRC&&o.stkItem?meta('flask','من المخزون: '+num(o.qty)+' '+esc((stockSummary().find(s=>s.item===String(o.stkItem).trim())||{}).unit||'')):''}${o.doctor?meta('user',esc(o.doctor)):''}${o.drAcc&&!isPay?meta('wallet','حساب الطبيب'):''}${o.nextDue&&!isPay&&(!x||o.remindOff)?meta('bell',(o.remindOff?'ملغى: ':'القادمة ')+fmtD(o.nextDue)):''}</div>${badge?'<div class="meta">'+badge+'</div>':''}${UNP.has(o.id)&&arA(o.tag)?'<div class="meta" style="color:#c0392b"><b>★ '+archKind(arA(o.tag))+' — بقي ثمن علاجه غير مسدد للصيدلية ('+usd(UNP.get(o.id))+')</b></div>':''}</div>
 <div class="amt"><b>${usd(o.costUSD)}</b>${isPay&&o.paySYP?'<small>'+syp(o.paySYP)+'</small>':o.costCur==='SYP'&&o.costSYP?'<small>'+syp(o.costSYP)+'</small>':''}<span class="pill ${KCLS[kd]||''}">${esc(o.visit&&!num(o.costUSD)?'زيارة':kd===FARM_SRC?'مخزون':kd.replace('شراء ','').replace(' على الحساب',''))}</span></div>`}
const PI={expenses:'wallet',stock:'flask',workers:'user',wlog:'clock',mixes:'flask',rations:'wheat',milk:'drop',inseminations:'heart',calvings:'cow',animals:'cow',weights:'scale',treatments:'syringe',feed:'wheat',rates:'dollar',equip:'building',eqlog:'list'};
const SK={animals:['tag','no','type','breed','seller','notes']};
const hay=(k,o)=>(SK[k]?SK[k].map(f=>o[f]):Object.entries(o).filter(([f,v])=>f!=='id'&&f!=='att'&&f!=='photo'&&v!==null&&typeof v!=='object'&&!String(v).startsWith('data:')).map(([,v])=>v)).join(' ').toLowerCase();
let WPREV=new Map();
function animalRow(o){const w=lastW(o),g=fatKind(o)?adg(o):null,sold=isSold(o),wi=withdrawInfo(o),lock=wi&&wi.until>today()&&!sold;
 const av=o.photo?`<img class="th av" data-tag="${esc(o.tag)}" src="${o.photo}" alt="" loading="lazy">`:`<div class="ico av">${ic('cow',22)}</div>`;
 return `${av}<div class="main"><b>${noOf(o)!==null?'<span class="no">#'+noOf(o)+'</span> ':''}${esc(o.tag)} <span class="tg">${esc(o.type||'')}</span></b>
 <div class="meta">${o.breed?meta('tag',esc(o.breed)):''}${g!==null?meta('trend',sgn(g)+' كغ/يوم'):''}${o.buyDate?meta('calendar',fmtD(o.buyDate)):''}</div>${lock?`<div class="meta"><span class="pill late">${ic('lock',13)}سحب لـ ${fmtD(wi.until)}</span></div>`:''}</div>
 <div class="amt"><b>${w?w.w+' كغ':'—'}</b><span class="pill ${sold?'':'cash'}">${sold?archKind(o):'في المزرعة'}</span>${sold?`<button type="button" class="btn gold" data-inv="${esc(o.tag)}" style="padding:4px 10px;margin-top:4px;font-size:.8rem">${ic('print',14)} فاتورة</button>`:''}</div>`}
function weightRow(o){const pv=WPREV.get(o.id),d=pv?num(o.weight)-pv.w:null,days=pv?dayDiff(pv.date,o.date):0;
 return `<div class="ico">${ic('scale',20)}</div><div class="main"><b><span class="tg">${esc(o.tag)}</span>${clip(o)}</b><div class="meta">${meta('calendar',fmtD(o.date))}${d!==null?`<span class="pill ${d>=0?'pay':'late'}">${ic('trend',13)}${sgn(d)} كغ${days>0?' خلال '+days+' يوم':''}</span>`:''}</div></div><div class="amt"><b>${num(o.weight)} كغ</b>${o.est?'<small>تقديري ±2</small>':''}</div>`}
function feedRow(o){const c=FACC.cls(o),kg=num(o.kg);
 return `<div class="ico ${c}">${ic('wheat',20)}</div><div class="main"><b>${esc(o.supplier)}${o.item?' <span class="tg">'+esc(o.item)+'</span>':''}${clip(o)}</b><div class="meta">${meta('calendar',fmtD(o.date))}${kg?meta('scale',num(kg)+' كغ'):''}${kg&&num(o.totalUSD)&&c!=='pay'?meta('dollar',usd(num(o.totalUSD)/kg)+'/كغ'):''}</div></div><div class="amt"><b>${usd(o.totalUSD)}</b>${o.paySYP?'<small>'+syp(o.paySYP)+'</small>':''}<span class="pill ${c}">${esc(String(o.kind||'').replace('شراء ',''))}</span></div>`}
const BAL=()=>new Map(breedAll().map(x=>[x.kind+x.id,x]));
let BA=new Map();
function insRow(o){const cd=calvingDue(o.date),ac=activeIns().some(x=>x.id===o.id),ca=BA.get('calving'+o.id),ck=BA.get('check'+o.id),res=o.result||'بانتظار الفحص';
 const al=ck&&ck.late>=-7?`<span class="pill ${ck.late>0?'late':'soon'}">${ic('bell',13)}فحص حمل ${ck.late>0?'متأخر '+ck.late+' يوم':ck.late===0?'اليوم':'بعد '+(-ck.late)+' يوم'}</span>`:ca&&ca.late>=-30?`<span class="pill ${ca.late>0?'late':'soon'}">${ic('bell',13)}ولادة ${ca.late>0?'متأخرة '+ca.late+' يوم':ca.late===0?'اليوم':'بعد '+(-ca.late)+' يوم'}</span>`:'';
 return `<div class="ico ${res==='حامل'?'pay':res==='فاضية'?'':'cash'}">${ic('heart',20)}</div><div class="main"><b><span class="tg">${esc(o.tag)}</span> ${esc(o.method||'')}</b>
 <div class="meta">${meta('calendar',fmtD(o.date))}${o.sireTag||o.semen?meta('tag',esc(o.sireTag?'الفحل '+o.sireTag:o.semen)):''}${o.inseminator?meta('user',esc(o.inseminator)):''}${ac?meta('clock','الولادة '+fmtD(cd)):''}</div>${al?'<div class="meta">'+al+'</div>':''}</div>
 <div class="amt"><b>${num(o.costUSD)?usd(o.costUSD):'—'}</b><span class="pill ${res==='حامل'?'pay':res==='فاضية'?'late':'cash'}">${esc(res)}</span></div>`}
function calvRow(o){return `<div class="ico pay">${ic('cow',20)}</div><div class="main"><b><span class="tg">${esc(o.tag)}</span> ${o.calfTag?'← <span class="tg">'+esc(o.calfTag)+'</span>':''}</b>
 <div class="meta">${meta('calendar',fmtD(o.date))}${o.sex?meta('tag',esc(o.sex)):''}${num(o.calfWeight)?meta('scale',num(o.calfWeight)+' كغ'):''}</div></div><div class="amt"><span class="pill ${o.status==='نافق'?'late':'pay'}">${esc(o.status||'حي')}</span>${o.calfTag&&D.animals.some(a=>a.tag===o.calfTag)?`<button type="button" class="btn gold" data-cert="${esc(o.calfTag)}" style="padding:4px 10px;margin-top:4px;font-size:.8rem">${ic('print',14)} شهادة</button>`:''}</div>`}
function milkRow(o){return `<div class="ico cash">${ic('drop',20)}</div><div class="main"><b>${num(o.kg)} كغ <span class="tg">${esc(o.tag||'الكل')}</span></b><div class="meta">${meta('calendar',fmtD(o.date))}${meta('dollar',syp(o.priceSYP)+'/كغ')}${o.buyer?meta('building',esc(o.buyer)):''}</div></div><div class="amt"><b>${usd(milkUSD(o))}</b><small>${syp(milkSYP(o))}</small></div>`}
function mixRow(o){const m=mixCost(o);return `<div class="ico gold">${ic('flask',20)}</div><div class="main"><b>${esc(o.name)}</b><div class="meta">${meta('calendar',fmtD(o.date))}${meta('list',(o.ing||[]).length+' مكوّن')}${meta('scale',Math.round(m.kg*100)/100+' كغ')}</div><div class="meta">${esc((o.ing||[]).map(i=>i.item).filter(Boolean).join('، '))}</div></div><div class="amt"><b>${usd(m.perKg)}/كغ</b><small>${usd(m.usd)}</small></div>`}
function ratRow(o){const x=rationDay(o,o.date||today()),stop=!(num(o.kgPerDay)>0);return `<div class="ico ${stop?'':'pay'}">${ic('wheat',20)}</div><div class="main"><b><span class="tg">${esc(o.tag)}</span> ${esc(o.mix||'')}</b><div class="meta">${meta('calendar','من '+fmtD(o.date))}${stop?'':meta('scale',num(o.kgPerDay)+' كغ/يوم')}${o.auto?meta('refresh','تلقائي'):''}${rationParts(o)?meta('wheat',rationParts(o).map(x=>esc(x.mix)+' '+num(x.kg)).join(' + ')):''}</div></div><div class="amt">${stop?'<span class="pill late">توقف</span>':'<b>'+usd(x.usd)+'</b><small>باليوم للرأس</small>'}</div>`}
function stockRow(o){const inn=o.kind==='وارد',q=num(o.qty),sg=inn?'+':o.kind==='جرد (تسوية)'?'=':'−';return `<div class="ico ${inn?'pay':o.kind==='صرف'?'':'late'}">${ic(inn?'download':o.kind==='جرد (تسوية)'?'list':'syringe',20)}</div><div class="main"><b>${esc(o.item)} <span class="tg">${esc(o.kind)}</span></b><div class="meta">${meta('calendar',fmtD(o.date))}${o.kind==='صرف'&&o.tag?meta('cow',esc(o.tag)):''}${o.expiry?meta('bell','ينتهي '+fmtD(o.expiry)):''}${o.supplier?meta('building',esc(o.supplier)):''}</div></div><div class="amt"><b>${sg}${Math.round(q*100)/100}</b><small>${esc(o.unit||'')}${inn&&num(o.costUSD)?' · '+usd(o.costUSD):''}</small></div>`}
function stockCards(hide){const S_=stockSummary().filter(s=>!hide.has(s.item));if(!S_.length)return '';const r2=x=>Math.round(x*100)/100;
 return '<div class="list">'+S_.map(x=>`<div class="row ${x.neg?'bad':''}"><div class="ico ${x.low||x.neg||x.expiredQty?'late':'pay'}">${x.photo?`<img src="${x.photo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`:ic('flask',20)}</div><div class="main"><b>${esc(x.item)}</b><div class="meta">${x.min?'حد أدنى '+x.min+' · ':''}${x.avg?'متوسط '+usd(x.avg)+'/'+esc(x.unit||'وحدة'):''}${x.nextExp?' · أقرب انتهاء '+fmtD(x.nextExp):''}${x.usedT>0?' · انصرف بالعلاجات '+r2(x.usedT):''}</div>${x.neg?'<div class="meta" style="color:#c0392b"><b>⚠️ الكمية صارت سالبة (انصرف أكتر من الموجود). يرجى تزويد الصيدلية بوارد جديد، أو اعمل جرد.</b></div>':''}${x.expiredQty>0?'<div class="meta" style="color:#c0392b">⚠️ منتهي الصلاحية: '+r2(x.expiredQty)+'</div>':''}${x.soonQty>0?'<div class="meta" style="color:#b9770e">قريب الانتهاء: '+r2(x.soonQty)+'</div>':''}${x.low&&!x.neg?'<div class="meta" style="color:#c0392b">⚠️ قرب يخلص: تحت الحد الأدنى</div>':''}</div><div class="amt"><b>${r2(x.qty)}</b><small>${esc(x.unit||'')}</small>${x.packSize>0?'<small>≈ '+r2(x.packs)+' عبوة × '+x.packSize+'</small>':''}</div></div>`).join('')+'</div><br>'}
function equipRow(o){const s=equipSummary().find(x=>x.e.id===o.id),med=o.cat==='معدات طبية';
 return `<div class="ico ${s&&(s.faults||s.dueLate)?'late':'pay'}">${ic(med?'syringe':'building',20)}</div><div class="main"><b>${esc(o.name)} <span class="tg">${esc(o.cat||'')}</span></b><div class="meta">${num(o.count)?meta('list','العدد '+num(o.count)):''}${o.buyDate?meta('calendar',fmtD(o.buyDate)):''}${s&&s.last?meta('clock','آخر صيانة '+fmtD(s.last)):''}${s&&s.due?meta('bell','الصيانة الجاية '+fmtD(s.due)):''}</div>${s&&s.faults?'<div class="meta" style="color:#c0392b"><b>⚠️ عطل مفتوح ('+s.faults+')</b></div>':''}${s&&s.dueLate?'<div class="meta" style="color:#c0392b"><b>⚠️ الصيانة متأخرة</b></div>':''}${o.notes?'<div class="meta">'+esc(o.notes)+'</div>':''}</div>`}
function eqlogRow(o){const open=o.kind==='عطل'&&o.status!=='تم الإصلاح';return `<div class="ico ${open?'late':'pay'}">${ic(open?'alert':'check',20)}</div><div class="main"><b>${esc(o.equip||'')} <span class="tg">${esc(o.kind||'')}</span></b><div class="meta">${meta('calendar',fmtD(o.date))}${o.nextDue?meta('bell','الجاية '+fmtD(o.nextDue)):''}${o.notes?meta('list',esc(o.notes)):''}</div></div><div class="amt">${num(o.costUSD)?'<b>'+usd(o.costUSD)+'</b>':''}${o.kind==='عطل'?'<span class="pill '+(open?'late':'pay')+'">'+(open?'مفتوح':'تم الإصلاح')+'</span>':''}</div>`}
function workerRow(o){const b=workerBalance(o),st=statusToday(o),m=workerMonth(o,today().slice(0,7)),md=modeOf(o),pr=periodOf(o);
 return `<div class="ico ${st==='حاضر'?'pay':''}">${ic('user',20)}</div><div class="main"><b>${esc(o.name)}${o.age?' <span class="tg">'+esc(o.age)+'</span>':''}</b><div class="meta">${meta('dollar',syp(o.salary)+(pr==='يومي'?'/يوم':pr==='أسبوعي'?'/أسبوع':'/شهر'))}${meta('calendar','من '+fmtD(o.startDate))}<span class="pill ${st==='حاضر'?'pay':'late'}">${esc(st)}</span></div><div class="meta">${esc(md)} · هالشهر: ${syp(m.accrual)}${b.advBal?' · سلفة: '+syp(b.advBal):''}</div><div class="meta">${meta('tag','الاختصاص: '+esc(secsText(o.spec,WSPEC)))}</div></div><div class="amt"><b>${syp(Math.abs(b.due))}</b><small>${b.due<0?'عليه':'مستحق له'}</small></div>`}
function wlogRow(o){const money=MONEY_KINDS.includes(o.kind),good=o.kind==='دفعة'||o.kind==='مكافأة';return `<div class="ico ${good?'pay':o.kind==='خصم'?'late':''}">${ic(o.kind==='دفعة'?'wallet':o.kind==='عطلة'?'calendar':'clock',20)}</div><div class="main"><b><span class="tg">${esc(o.worker)}</span> ${esc(o.kind)}</b><div class="meta">${meta('calendar',fmtD(o.date))}${o.kind==='يوم جزئي'?meta('clock','اشتغل '+num(o.frac)*100+'%'):''}${o.kind==='تأخير'?meta('clock',num(o.amount)+' ساعة'):''}${o.notes?meta('list',esc(o.notes)):''}</div></div><div class="amt">${money?'<b>'+syp(o.amount)+'</b>':''}</div>`}
function expRow(o){return `<div class="ico late">${ic('wallet',20)}</div><div class="main"><b>${esc(o.kind||'مصروف')}</b><div class="meta">${meta('calendar',fmtD(o.date))}${meta('dollar',(o.cur==='$'?'$'+num(o.amount):syp(o.amount)))}${meta('tag','يتوزع على: '+esc(secsText(o.secs)))}${o.notes?meta('list',esc(o.notes)):''}</div></div><div class="amt"><b>${usd(expUSD(o))}</b></div>`}
function rowHTML(k,o){
 if(k==='expenses')return expRow(o);
 if(k==='stock')return stockRow(o);
 if(k==='equip')return equipRow(o);
 if(k==='eqlog')return eqlogRow(o);
 if(k==='workers')return workerRow(o);
 if(k==='wlog')return wlogRow(o);
 if(k==='mixes')return mixRow(o);
 if(k==='rations')return ratRow(o);
 if(k==='milk')return milkRow(o);
 if(k==='inseminations')return insRow(o);
 if(k==='calvings')return calvRow(o);
 if(k==='animals')return animalRow(o);
 if(k==='weights')return weightRow(o);
 if(k==='feed')return feedRow(o);
 if(k==='treatments')return treatRow(o);
 return `<div class="main"><b>${fmtD(o.date)}</b><small>${syp(o.rate)} مقابل 1$</small></div>`}
export function listView(k){
 if(V.selTab!==k){V.selTab=k;V.selMode=false;V.negOnly=false;sel.clear()}
 const E=ENT[k];let items=D[k].slice().sort((a,b)=>(b.date||b.buyDate||'').localeCompare(a.date||a.buyDate||'')||b.id-a.id);
 if(k==='animals'){const af=V.aFilter==='sold'?'arch':V.aFilter,sb=V.aSub||'all';items=D.animals.filter(a=>af==='all'||(af==='arch'?isArch(a)&&(sb==='all'||(sb==='dead'?!!a.dead:sb==='sold'?!a.dead:true)):!isArch(a))).sort(byNo)}
 if(V.query){const q=V.query.trim().toLowerCase();items=items.filter(o=>hay(k,o).includes(q))}
 if(k==='treatments')UNP=unpaidDebts();
 /* المخلّص مخبّى، إلا إذا طلبت «المؤرشف» أو عم تبحث */
 const AR=archMap(k),showA=!!(V.arch&&V.arch[k]);ARCHN=items.filter(o=>AR.has(o.id)).length;if(!showA&&!V.query)items=items.filter(o=>!AR.has(o.id));
 if(V.negOnly&&(k==='treatments'||k==='feed')){const ids=new Set(negRows(k).map(r=>r.id));items=items.filter(o=>ids.has(o.id))}
 DUE=new Map(dueAll().map(t=>[t.id,t]));
 if(k==='treatments'&&V.tFilter!=='all'){const f=V.tFilter;items=items.filter(o=>{const kd=tKind(o),x=DUE.get(o.id);return f==='late'?x&&x.late>0:f==='soon'?x&&x.late<=0:f==='debt'?kd==='شراء دين':f==='cash'?kd==='شراء نقدي':kd==='دفعة على الحساب'})}
 if(k==='weights'){WPREV=new Map();const by={};D.weights.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id).forEach(w=>{const l=by[w.tag]=by[w.tag]||[];if(l.length){const p=l[l.length-1];WPREV.set(w.id,{w:num(p.weight),date:p.date})}l.push(w)})}
 if(k==='feed'&&V.fFilter!=='all')items=items.filter(o=>FACC.cls(o)===V.fFilter);
 let extra='';BA=BAL();
 if(k==='animals'){const fx=badBuyRates();if(fx.length)extra+=`<div class="note red">${ic('alert',18)} <b>${fx.length}</b> حيوان سعر الصرف المسجّل لهم يختلف عن سعر يوم الشراء حسب جدول الأسعار (نفس قاعدة الشيت: آخر سعر مسجّل بتاريخ الشراء أو قبله). مثال: ${esc(fx[0].a.tag)} اشتريته ${fmtD(fx[0].a.buyDate)} سعر الجدول بذاك اليوم ${fx[0].ri.rate} وإنت مسجّل ${num(fx[0].a.buyRate)||'فاضي'}. إذا تاريخ الشراء غلط صحّحو من تعديل الحيوان، وإذا صح اضغط الزر. <button class="btn sm" id="fxr">${ic('refresh',16)}صحّحها من جدول الأسعار</button></div><br>`}
 if(k==='feed'){const b=supplierBalances();const ks=Object.keys(b).filter(s=>(V.arch&&V.arch.feed)||Math.abs(b[s])>=0.005);if(ks.length)extra='<div class="note"><b>حساب الموردين:</b>'+ks.map(s=>`<div class="sup">${esc(s)}: <b>${b[s]>0?'عليّ '+usd(b[s]):b[s]<0?'لي عنده '+usd(-b[s]):'مسدد'}</b></div>`).join('')+'</div><br>'}

 if(k==='treatments'||k==='feed'){const ng=negRows(k);
  if(ng.length)extra+=`<div class="note red">${ic("alert",18)} في <b>${ng.length}</b> سجل بمبلغ <b>سالب</b> (غالباً صار بالغلط من عجلة الماوس وإنت كاتب بخانة رقم). <button class="btn sm" id="ngv">${V.negOnly?'إظهار الكل':'عرض السالبة وتصحيحها'}</button> <button class="btn ghost sm" id="ngabs">اجعلها موجبة</button></div><br>`;
  const gs=Object.values((k==='feed'?feedGroups:pharmGroups)()).map(g=>g.rows);
  if(gs.length){const R=pharmCalc(gs,'last','',k==='feed'?FACC:TACC);
   if(R.debtUSD>0||R.paidUSD>0)extra+=`<div class="note">${k==='feed'?'':'<b>حساب الصيدليات:</b> '+(R.owedUSD>0.005?'عليّ '+usd(R.owedUSD)+' ≈ '+syp(R.owedSYP):R.owedUSD<-0.005?'لي عندهم '+usd(-R.owedUSD):'مسدد')+' · '}الدين مقابل النقد: <b>${R.diffSYP>0.5?'كلّفني زيادة '+syp(R.diffSYP):R.diffSYP<-0.5?'وفّر عليّ '+syp(-R.diffSYP):'ما في فرق'}</b> <button class="btn sm" id="stmb">${ic('list',16)}الكشف والمقارنة</button></div><br>`}}
 let hdr='';
 if(k==='treatments'){const mo=today().slice(0,7),all=D.treatments,late=[...DUE.values()].filter(t=>t.late>0).length,soon=[...DUE.values()].filter(t=>t.late<=0&&t.late>=-7).length,mc=all.filter(t=>tKind(t)!=='دفعة على الحساب'&&(t.date||'').startsWith(mo)).reduce((m,t)=>m+num(t.costUSD),0);
  const F=[['all','الكل',all.length],['late','متأخرة',late],['soon','قادمة',[...DUE.values()].filter(t=>t.late<=0).length],['debt','دين',0],['cash','نقدي',0],['pay','دفعات',0]];
  hdr=`<div class="kpis"><div class="kpi"><small>تكلفة هذا الشهر</small><b>${usd(mc)}</b></div><div class="kpi ${late?'bad':''}"><small>تنبيهات متأخرة</small><b>${late}</b></div><div class="kpi"><small>خلال 7 أيام</small><b>${soon}</b></div></div><div class="fchips">${F.map(([v,l,c])=>`<button type="button" class="chip ${V.tFilter===v?'on':''}" data-tf="${v}">${l}${c?' '+c:''}</button>`).join('')}</div>`}
 if(k==='animals'){const cur=D.animals.filter(a=>!isSold(a)),tw=cur.reduce((m,a)=>m+(lastW(a)?lastW(a).w:0),0),av=farmGain().calves.adg,bw=cur.reduce((m,a)=>m+num(a.buyWeight),0),pr=cur.filter(a=>num(a.buyWeight)>0&&lastW(a)),gn=pr.length?pr.reduce((m,a)=>m+lastW(a).w-num(a.buyWeight),0):null;
  hdr=`<div class="kpis"><div class="kpi"><small>الحالية</small><b>${cur.length}</b></div><div class="kpi"><small>إجمالي الأوزان</small><b>${Math.round(tw).toLocaleString('en-US')} كغ</b></div><div class="kpi"><small>متوسط زيادة التسمين</small><b>${av===null?'—':sgn(av)}</b></div></div>
  <div class="kpis"><div class="kpi"><small>الوزن الكلي يوم الشراء</small><b>${Math.round(bw).toLocaleString('en-US')} كغ</b></div><div class="kpi"><small>الزيادة عن الشراء</small><b>${gn===null?'—':(gn>=0?'+':'')+Math.round(gn).toLocaleString('en-US')+' كغ'}</b></div></div>`;
  const PR=profitReport(),sg=v=>(v<0?'−':'')+usd(Math.abs(v));
  hdr+=`<div class="sec">صافي الربح بكل قسم</div><div class="kpis">${PR.sections.map(s=>`<button type="button" class="kpi ${s.net<0?'bad':''}" data-pfk="1"><small>${s.label}</small><b>${sg(s.net)}</b></button>`).join('')}</div><div class="sec">الربح الحالي (لو انباعوا اليوم)</div>${curKpis(['عجل تسمين','بكيرة تسمين','بكيرة تخشين','بقرة حليب'])}`}
 if(k==='weights'){const cur=D.animals.filter(a=>!isSold(a)),t=today(),stale=cur.filter(a=>{const w=lastW(a);return !w||dayDiff(w.date,t)>30}).length,av=farmGain().calves.adg;
  hdr=`<div class="kpis"><div class="kpi"><small>عدد الوزنات</small><b>${D.weights.length}</b></div><div class="kpi ${stale?'bad':''}"><small>بدون وزن +30 يوم</small><b>${stale}</b></div><div class="kpi"><small>متوسط زيادة التسمين كغ/يوم</small><b>${av===null?'—':sgn(av)}</b></div></div>`}
 if(k==='feed'){const mo=today().slice(0,7),B=supplierBalances(),owe=Object.values(B).filter(x=>x>0).reduce((m,x)=>m+x,0),mon=D.feed.filter(o=>FACC.cls(o)!=='pay'&&(o.date||'').startsWith(mo)),mc=mon.reduce((m,o)=>m+num(o.totalUSD),0),mk=mon.reduce((m,o)=>m+num(o.kg),0);
  const F=[['all','الكل'],['debt','دين'],['cash','نقدي'],['pay','دفعات']];
  hdr=`<div class="kpis"><div class="kpi"><small>تكلفة هذا الشهر</small><b>${usd(mc)}</b></div><div class="kpi ${owe>0.005?'bad':''}"><small>عليّ للموردين</small><b>${usd(owe)}</b></div><div class="kpi"><small>كمية الشهر</small><b>${Math.round(mk).toLocaleString('en-US')} كغ</b></div></div><div class="fchips">${F.map(([v,l])=>`<button type="button" class="chip ${V.fFilter===v?'on':''}" data-ff="${v}">${l}</button>`).join('')}</div>`}
 if(k==='expenses'){const ym=today().slice(0,7),all=D.expenses||[],mo=all.filter(o=>(o.date||'').startsWith(ym)).reduce((m,o)=>m+expUSD(o),0),tt=all.reduce((m,o)=>m+expUSD(o),0);
  hdr=`<div class="kpis"><div class="kpi"><small>مصاريف هالشهر</small><b>${usd(mo)}</b></div><div class="kpi"><small>الإجمالي</small><b>${usd(tt)}</b></div><div class="kpi"><small>عدد السجلات</small><b>${all.length}</b></div></div><div class="note">المصاريف العامة (كهرباء، وقود، صيانة…) بتنخصم من ربح الأقسام اللي بتختارها (بتتوزع بالتساوي على رؤوسها)، وإذا ما اخترت قسم بتتوزع على كل المزرعة وبتنخصم من صافي ربح المزرعة.</div>`}
 if(k==='workers'||k==='wlog'){const ym=today().slice(0,7),ws=D.workers.filter(w=>statusToday(w)==='حاضر').length,acc=D.workers.reduce((s,w)=>s+workerMonth(w,ym).accrual,0),bal=D.workers.reduce((s,w)=>s+workerBalance(w).due,0);
  hdr=`<div class="kpis"><div class="kpi"><small>عمال حاليين</small><b>${ws}</b></div><div class="kpi"><small>مستحق هالشهر</small><b>${syp(acc)}</b></div><div class="kpi"><small>الرصيد المستحق</small><b>${syp(bal)}</b></div></div><div class="kpis"><div class="kpi"><small>تكلفة الشهر حتى اليوم ($)</small><b>${usd(laborMonthUSD())}</b></div></div><button type="button" class="btn ghost" id="prl" style="width:100%;margin:8px 0">${ic('table',18)} كشف الرواتب</button><div class="seg">${[['workers','العمال ('+D.workers.length+')'],['wlog','السجل ('+D.wlog.length+')']].map(([v,l])=>`<button type="button" data-bk="${v}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>`}
 if(k==='mixes'||k==='rations'){const F=feedMonth();hdr=`<div class="kpis"><div class="kpi"><small>أنواع العلف</small><b>${feedItems().length}</b></div><div class="kpi"><small>علف موزّع هالشهر</small><b>${Math.round(F.kg).toLocaleString('en-US')} كغ</b></div><div class="kpi"><small>تكلفته</small><b>${usd(F.usd)}</b></div></div><button type="button" class="btn ghost" id="fst" style="width:100%;margin:8px 0">${ic('table',18)} كشف حساب مورد العلف</button>`}
 if(k==='milk'){const M=milkStats();hdr=`<div class="kpis"><div class="kpi"><small>كمية هالشهر</small><b>${Math.round(M.kg).toLocaleString('en-US')} كغ</b></div><div class="kpi"><small>دخل هالشهر</small><b>${usd(M.usd)}</b></div><div class="kpi"><small>متوسط سعر الكغ</small><b>${M.avgSYP?syp(M.avgSYP):'—'}</b></div></div><button type="button" class="btn ghost" id="cwl" style="width:100%;margin:8px 0">${ic('chart',18)} ربحية الأبقار (حليب مقابل علف)</button>`}
 if(k==='inseminations'||k==='calvings'||k==='milk'){const ac=activeIns(),al=[...BA.values()],cl=al.filter(x=>x.kind==='calving'),late=al.filter(x=>x.late>0).length,soon=cl.filter(x=>x.late<=0&&x.late>=-30).length,yr=today().slice(0,4);
  if(k!=='milk')hdr=k==='inseminations'?`<div class="kpis"><div class="kpi"><small>حوامل / منتظرة</small><b>${ac.length}</b></div><div class="kpi ${late?'bad':''}"><small>تنبيهات متأخرة</small><b>${late}</b></div><div class="kpi"><small>ولادات خلال 30 يوم</small><b>${soon}</b></div></div>`:`<div class="kpis"><div class="kpi"><small>إجمالي الولادات</small><b>${D.calvings.length}</b></div><div class="kpi"><small>ولادات هالسنة</small><b>${D.calvings.filter(c=>(c.date||'').startsWith(yr)).length}</b></div><div class="kpi"><small>مواليد نافقة</small><b>${D.calvings.filter(c=>c.status==='نافق').length}</b></div></div>`;
  hdr+=`<div class="seg">${[['inseminations','تلقيحات ('+(D.inseminations.length-archMap('inseminations').size)+')'],['calvings','ولادات ('+(D.calvings.length-archMap('calvings').size)+')'],['milk','حليب ('+D.milk.length+')']].map(([v,l])=>`<button type="button" data-bk="${v}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>`}
 if(k==='stock'){const sm=stockSummary(),al=stockAlerts();hdr=`<div class="kpis"><div class="kpi"><small>أصناف</small><b>${sm.length}</b></div><div class="kpi ${al.length?'bad':''}"><small>تنبيهات</small><b>${al.length}</b></div><div class="kpi"><small>قيمة المخزون</small><b>${usd(sm.reduce((a,x)=>a+x.valueUSD,0))}</b></div></div>`;extra+=stockCards(V.arch&&V.arch.stock?new Set():finishedItems())}
 if(k==='equip'||k==='eqlog'){const sm=equipSummary();hdr=`<div class="kpis"><div class="kpi"><small>معدات وآليات</small><b>${D.equip.length}</b></div><div class="kpi ${sm.some(s=>s.faults)?'bad':''}"><small>أعطال مفتوحة</small><b>${sm.reduce((a,s)=>a+s.faults,0)}</b></div><div class="kpi ${sm.some(s=>s.dueLate||s.dueSoon)?'bad':''}"><small>صيانة مستحقة</small><b>${sm.filter(s=>s.dueLate||s.dueSoon).length}</b></div></div><div class="seg">${[['equip','معدات وآليات ('+D.equip.length+')'],['eqlog','الصيانة والأعطال ('+D.eqlog.length+')'],['stock','← مخزون الأدوية']].map(([v,l])=>`<button type="button" data-bk="${v}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>`}
 if(k==='treatments'||k==='stock')hdr+=`<div class="seg">${[['treatments','علاجات'],['stock','مخزون ('+stockSummary().length+')'],['equip','معدات ('+D.equip.length+')']].map(([v,l])=>`<button type="button" data-bk="${v}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>`;
 if(k==='feed'||k==='mixes'||k==='rations')hdr+=`<div class="seg">${[['feed','خلطات'],['rations','توزيع ('+D.rations.length+')']].map(([v,l])=>`<button type="button" data-bk="${v}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>`;
 const n=sel.size;
 const selBar=V.selMode?`<div class="selbar"><b>محدد: ${n} من ${items.length}</b><button class="btn sm" id="sa">${ic('select',16)}تحديد الكل</button><button class="btn ghost sm" id="sn">إلغاء التحديد</button><button class="btn gold sm" id="sb" ${n?'':'disabled'}>${ic('edit',16)}تعديل (${n})</button><button class="btn red sm" id="sd" ${n?'':'disabled'}>${ic('trash',16)}حذف</button><button class="btn ghost sm" id="sx">${ic('x',16)}خروج</button></div>`:'';
 $('#view').innerHTML=`<h2 class="ph">${ic(PI[k]||'list',26)}${E.title}</h2>${hdr}${extra}${k==='animals'?`<div class="seg">${[['in','الحالية ('+D.animals.filter(a=>!isArch(a)).length+')'],['arch','الأرشيف ('+D.animals.filter(isArch).length+')'],['all','الكل ('+D.animals.length+')']].map(([v,l])=>`<button type="button" data-af="${v}" class="${(V.aFilter==='sold'?'arch':V.aFilter)===v?'on':''}">${l}</button>`).join('')}</div>${(V.aFilter==='arch'||V.aFilter==='sold')?`<div class="seg">${[['all','كل الأرشيف'],['sold','مباعة ('+D.animals.filter(a=>isSold(a)&&!a.dead).length+')'],['dead','نافقة ('+D.animals.filter(a=>a.dead).length+')']].map(([v,l])=>`<button type="button" data-as="${v}" class="${(V.aSub||'all')===v?'on':''}">${l}</button>`).join('')}</div>`:''}`:''}<div class="srch"><input id="q" name="farmsearch" autocomplete="off" enterkeyhint="search" placeholder="بحث..." value="${esc(V.query)}"></div><div class="bar"><button class="btn gold" id="add">${ic('plus',18)}إضافة</button>${k==='treatments'?`<button class="btn ghost" id="ph">${ic('building',18)}كشف الصيدليات</button><button class="btn ghost" id="pay">${ic('wallet',18)}دفعة</button>`:''}${ARCHN?`<button class="btn ${showA?'gold':'ghost'}" id="tar">${ic('list',18)}${showA?'إخفاء المؤرشف':'المؤرشف'} (${ARCHN})</button>`:''}${k==='feed'?`<button class="btn ghost" id="fst">${ic('list',18)}كشف حساب</button><button class="btn ghost" id="fpay">${ic('wallet',18)}دفعة</button>`:''}${k==='animals'?`<button class="btn ghost" id="qsh">${ic('qr',18)}QR</button><button class="btn ghost" id="qsc">${ic('camera',18)}مسح</button>`:''}${V.selMode?'':`<button class="btn ghost" id="st">${ic('select',18)}تحديد</button>`}</div>${selBar}
 <div class="list">${items.map(o=>{const on=sel.has(String(o.id));return `<div class="row ${on?'sel':''}" data-id="${o.id}">${V.selMode?`<input type="checkbox" class="ck" ${on?'checked':''} tabindex="-1">`:''}${rowHTML(k,o)}${V.selMode?'':`<button class="btn ghost sm ebtn" data-e="${o.id}" aria-label="تعديل">${ic('edit',18)}</button>`}</div>`}).join('')||(ARCHN?'<p class="empty">ما في شي حالي. السجلات القديمة بزر «المؤرشف».</p>':'<p class="empty">ما في سجلات بعد</p>')}</div>`;
 {const bad=integrityKeys();if(bad.size)document.querySelectorAll('#view .row[data-id]').forEach(r=>{if(bad.has(k+':'+r.dataset.id))r.classList.add('bad')})}
 document.querySelectorAll('#view .row[data-id]').forEach(r=>{const id=r.dataset.id,why=[...AR].find(([i])=>String(i)===id);if(why)r.querySelector('.main')?.insertAdjacentHTML('beforeend','<div class="meta"><span class="pill">أرشيف · '+esc(why[1])+'</span></div>')});
 {const h=document.querySelector('header#top');document.documentElement.style.setProperty('--hdr',(h?h.offsetHeight:64)+'px');if(V.selMode)$('.srch').style.position='static'}
 $('#q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
 $('#q').oninput=e=>{V.query=e.target.value;const p=e.target.selectionStart;listView(k);const q=$('#q');q.focus();q.setSelectionRange(p,p)};
 $('#add').onclick=()=>openForm(k);
 document.querySelectorAll('[data-pfk]').forEach(b=>b.onclick=openProfit);bindKpis($('#view'));
 const cwl=document.getElementById('cwl');if(cwl)cwl.onclick=()=>openCows();
 const prl=document.getElementById('prl');if(prl)prl.onclick=()=>openPayroll();
 document.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>{if(V.tab===b.dataset.bk)return;V.tab=b.dataset.bk;V.query='';render()});
 document.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{V.tFilter=b.dataset.tf;listView(k)});
 document.querySelectorAll('[data-ff]').forEach(b=>b.onclick=()=>{V.fFilter=b.dataset.ff;listView(k)});
 document.querySelectorAll('[data-af]').forEach(b=>b.onclick=()=>{V.aFilter=b.dataset.af;V.aSub='all';sel.clear();listView(k)});
 document.querySelectorAll('[data-as]').forEach(b=>b.onclick=()=>{V.aSub=b.dataset.as;sel.clear();listView(k)});
 if($('#tar'))$('#tar').onclick=()=>{V.arch={...V.arch,[k]:!showA};listView(k)};
 if($('#ph'))$('#ph').onclick=()=>openPharm();
 if($('#pay'))$('#pay').onclick=()=>openPay();
 if($('#fst'))$('#fst').onclick=()=>openFeedStmt();if($('#fpay'))$('#fpay').onclick=()=>openFeedPay();
 if($('#ngv'))$('#ngv').onclick=()=>{V.negOnly=!V.negOnly;listView(k)};if($('#ngabs'))$('#ngabs').onclick=async()=>{const ng=negRows(k);const K=k==='feed'?'totalUSD':'costUSD';if(!confirm('تحويل '+ng.length+' سجل لقيمة موجبة؟\n'+ng.slice(0,12).map(r=>fmtD(r.date)+' | '+(r.tag||r.supplier||'')+' | '+(r.name||r.item||'')+' : '+num(r[K])+' ← '+Math.abs(num(r[K]))).join('\n')+(ng.length>12?'\n...':'')+'\n(بتقدر ترجّع بزر «تراجع»)'))return;for(const r of ng){r[K]=Math.abs(num(r[K]));await dbPut(k,r)}D[k]=await dbAll(k);V.negOnly=false;toast('تم');render()};if($('#stmb'))$('#stmb').onclick=()=>k==='feed'?openFeedStmt('*'):openPharm('*');
 if($('#fxr'))$('#fxr').onclick=async()=>{const fx=badBuyRates();const tot=fx.reduce((m,x)=>m+buyUSD(x.a),0),tot2=fx.reduce((m,x)=>m+(num(x.a.buyPriceSYP)/x.ri.rate||0),0);if(!confirm('بدّل سعر الصرف لـ '+fx.length+' حيوان بسعر يوم شرائهم من الجدول؟\n'+fx.slice(0,12).map(x=>x.a.tag+': '+(num(x.a.buyRate)||'فاضي')+' ← '+x.ri.rate).join('\n')+(fx.length>12?'\n...':'')+'\nإجمالي قيمة الشراء: '+usd(tot)+' ← '+usd(tot2)+'\n(بتقدر ترجّع بزر «تراجع»)'))return;for(const x of fx){const o=await req(tx('animals').get(x.a.id));o.buyRate=x.ri.rate;await dbPut('animals',o)}D.animals=await dbAll('animals');toast('تم تصحيح '+fx.length+' حيوان');render()};
 if($('#qsh'))$('#qsh').onclick=()=>openQRSheet();if($('#qsc'))$('#qsc').onclick=()=>openScan();
 if($('#st'))$('#st').onclick=()=>{V.selMode=true;sel.clear();listView(k)};
 if(V.selMode){
  $('#sa').onclick=()=>{items.forEach(o=>sel.add(String(o.id)));listView(k)};
  $('#sn').onclick=()=>{sel.clear();listView(k)};
  $('#sx').onclick=()=>{V.selMode=false;sel.clear();listView(k)};
  $('#sb').onclick=()=>openBulk(k);
  $('#sd').onclick=async()=>{if(!sel.size)return;let cas=false;
   if(k==='animals'){const bad=[...sel].map(id=>D.animals.find(x=>String(x.id)===id)).filter(a=>a&&animalHistory(a).total);
    if(bad.length){bad.forEach(a=>sel.delete(String(a.id)));alert('ما بينحذف: '+bad.map(a=>a.tag).join('، ')+'\nلأنو إلهم سجل (علاجات/علف/بيع…). حذفهم بيمسح تكاليفهم من حسابات المزرعة وبيرجّع أدويتهم للمخزون.\nالمباع والنافق بالأرشيف أصلاً.'+(sel.size?'\n\nرح يكمل حذف الباقي ('+sel.size+') اللي بدون سجل.':''));if(!sel.size){listView(k);return}}}
   if(k==='animals'){const tg=new Set([...sel].map(id=>(D.animals.find(x=>String(x.id)===id)||{}).tag));const nw=D.weights.filter(w=>tg.has(w.tag)).length,nt=D.treatments.filter(t=>tg.has(t.tag)).length;
    cas=(nw+nt>0)&&confirm('كمان احذف سجلاتها: '+nw+' وزنة و '+nt+' علاج؟\n\nموافق = احذفها كمان (بتنقص من التكاليف الإجمالية)\nإلغاء = خلّي الأوزان والعلاجات'); if(cas){for(const w of D.weights.filter(w=>tg.has(w.tag)))await dbDel('weights',w.id);for(const t of D.treatments.filter(t=>tg.has(t.tag)))await dbDel('treatments',t.id);D.weights=await dbAll('weights');D.treatments=await dbAll('treatments')}}
   for(const id of [...sel]){const r=D[k].find(x=>String(x.id)===id);if(r)await dbDel(k,r.id)}
   D[k]=await dbAll(k);const c=sel.size;sel.clear();V.selMode=false;toast('تم حذف '+c);render()}}
 let lp=null;const lpx=()=>{if(lp){clearTimeout(lp.t);lp=null}};
 $('#view').onpointerdown=e=>{const r=e.target.closest('.row');if(!r||!r.dataset.id||V.selMode||e.target.closest('[data-e]')||e.target.closest('[data-inv]')||e.target.closest('[data-cert]'))return;lpx();const id=r.dataset.id;
  lp={x:e.clientX,y:e.clientY,t:setTimeout(()=>{lp=null;V.longTap=1;V.selMode=true;sel.clear();sel.add(id);if(navigator.vibrate)navigator.vibrate(25);listView(k)},450)}};
 $('#view').onpointermove=e=>{if(lp&&(Math.abs(e.clientX-lp.x)>10||Math.abs(e.clientY-lp.y)>10))lpx()};
 const lpe=()=>{lpx();if(V.longTap)setTimeout(()=>{V.longTap=0},80)};$('#view').onpointerup=lpe;$('#view').onpointercancel=lpe;$('#view').oncontextmenu=e=>{if(e.target.closest('.row'))e.preventDefault()};
 $('#view').onclick=e=>{const r=e.target.closest('.row');
  const ct=e.target.closest('[data-cert]');if(ct&&!V.selMode){openCertificate(ct.dataset.cert);return}
  const iv=e.target.closest('[data-inv]');if(iv&&!V.selMode){openSaleInvoice(iv.dataset.inv);return}
  if(V.longTap)return;
  if(V.selMode){if(r&&r.dataset.id){const id=r.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);listView(k)}return}
  const b=e.target.closest('[data-e]');
  if(b)return openForm(k,D[k].find(x=>x.id==b.dataset.e));
  if(r&&k==='animals')return openAnimal(D.animals.find(x=>x.id==r.dataset.id))}}
