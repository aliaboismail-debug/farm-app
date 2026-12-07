/* احتياج العجل ووجبته اليومية (نفس معادلات الشيت v30: ورقة «احتياج العجل» + قسم الوجبة بحاسبة الخلطات) */
import {BREEDS,GAINS,FRAMES,DMI,TDNREQ,CPREQ,STAGES} from './feedtables.js';
import {libItem} from './mixcalc.js';
import {num} from './format.js';
import {S} from '../state.js';
export const CLIMATES=['بارد','معتدل','حار'];
/* السلالات = جدول الشيت + تعديلاتك/إضافاتك (S.breedsCustom: [اسم، وزن البالغة، أفضل زيادة، ملاحظة]) بجدول الإعدادات */
export const customBreeds=()=>Array.isArray(S.breedsCustom)?S.breedsCustom:[];
export const breedList=()=>{const c=customBreeds(),m=new Map(c.map(x=>[x[0],x]));return BREEDS.map(b=>m.get(b[0])||b).concat(c.filter(x=>!BREEDS.some(b=>b[0]===x[0])))};
export const isBuiltinBreed=n=>BREEDS.some(b=>b[0]===n);
export const breedNames=()=>breedList().map(b=>b[0]);
const breedRow=n=>breedList().find(b=>b[0]===n);
/* مطابقة أسماء السلالات من سجل الحيوانات مع جدول السلالات */
export function matchBreed(n){const t=String(n||'').trim();if(!t)return '';if(breedRow(t))return t;
 const m=[['هولشتاين','هولشتاين / فريزيان'],['فريزيان','هولشتاين / فريزيان'],['شامي','شامي / بلدي (محلي)'],['بلدي','شامي / بلدي (محلي)'],['محلي','شامي / بلدي (محلي)'],['ليموزين','ليموزين (أوروبي لحم)'],['شاروليه','شاروليه (أوروبي لحم)'],['سمنتال','سمنتال / سيمنتال (أوروبي)'],['سيمنتال','سمنتال / سيمنتال (أوروبي)'],['أنغوس','أنغوس / هيرفورد'],['هيرفورد','أنغوس / هيرفورد'],['براهمن','براهمن / خلطات هندية'],['أجنبي','أجنبي (غير محدد)']].find(([k])=>t.includes(k));return m?m[1]:''}
const bi=(a,x)=>{let i=0;for(let k=0;k<a.length;k++)if(a[k]<=x)i=k;return i}; /* MATCH(...,1) */
function interp(T,i,j,fx,fy){const g=(a,b)=>T[Math.min(a,T.length-1)][Math.min(b,5)];return (1-fx)*(1-fy)*g(i,j)+fx*(1-fy)*g(i+1,j)+(1-fx)*fy*g(i,j+1)+fx*fy*g(i+1,j+1)}
export const stageOf=w=>STAGES[bi(STAGES.map(s=>s[1]),w)];
/* احتياج رأس واحد. p: {breed, weight, gain (اختياري), head, climate} */
export function needs(p){const w=num(p.weight),head=Math.max(1,num(p.head)||1),br=breedRow(p.breed),adult=br?br[1]:635;if(!(w>0))return null;
 const gain=Math.min(1.5,Math.max(0,p.gain===''||p.gain==null?Math.min(br?br[2]:1.1,w<150?1:w<250?1.2:1.5):num(p.gain)));
 const eq=Math.min(650,Math.max(100,w*635/adult)),i=Math.min(11,bi(FRAMES,eq)),fx=(eq-FRAMES[i])/50,j=Math.min(5,bi(GAINS,gain)),fy=j>=5?0:(gain-GAINS[j])/(GAINS[j+1]-GAINS[j]);
 const k=Math.pow(adult/635,0.75),dmi=interp(DMI,i,j,fx,fy)*k,tdn=interp(TDNREQ,i,j,fx,fy),cpg=interp(CPREQ,i,j,fx,fy)*k;
 let cp=cpg/(dmi*1000)*100;if(w<100)cp=Math.min(20,cp);
 const me=tdn/100*4.409*0.82,st=stageOf(w),conc=Math.min(0.9,Math.max(0.2,(tdn-50)/32)),rdp=0.13*tdn/100*dmi*1000/0.9,mult=p.climate==='بارد'?4:p.climate==='حار'?6.5:5;
 const concKg=dmi*conc/0.88,roughKg=dmi*(1-conc)/0.9;
 return{breed:p.breed,weight:w,head,adult,gain,dmi,dmiPct:dmi/w*100,tdn,me,nem:1.37*me-0.138*me**2+0.0105*me**3-1.12,neg:1.42*me-0.174*me**2+0.0122*me**3-1.65,cpg,cp,rdp,rup:Math.max(0,cpg-rdp),
  ca:st[6],ph:st[7],ndfMin:st[4],ndfMax:st[5],conc,concRange:[st[2],st[3]],water:dmi*mult,concKg,roughKg,greenKg:roughKg*0.9/0.2,beetKg:dmi*0.15/0.12,potatoKg:dmi*0.12/0.2,
  yeastTxt:w<100?'حسب بيطري':'خميرة حية: 2 إلى 5 غ | مزرعة خميرة: 10 إلى 20 غ',molasses:[dmi*0.03/0.75,dmi*0.08/0.75],salt:dmi*1000*0.0035,bicarb:w>=250?dmi*1000*0.007:null,premix:dmi*1000*0.01,
  group:{conc:concKg*head,rough:roughKg*head,water:dmi*mult*head,concMonth:concKg*head*30,roughMonth:roughKg*head*30},stage:st[0],tips:st[8],safety:st[9]}}
/* تقييم وجبة (مركز + خشن) مقابل الاحتياج. A: نتيجة analyze للخلطة المركزة، rough: اسم الخشن بالمكتبة، conc/rough: كغ/يوم (فاضي = المحسوب) */
export function meal(N,A,rough,concIn,roughIn){if(!N||!A||!A.rows.length)return null;const f=libItem(rough),fdm=f?f[2]:0,ftdn=f?f[5]:0,mixDM=A.dmPct/100;
 const c49=(!A.tdnPct||!ftdn)?(N.concRange[0]+N.concRange[1])/2:Math.min(0.9,Math.max(0.2,(N.tdn-ftdn)/(A.tdnPct-ftdn)));
 const cCalc=mixDM?N.dmi*c49/mixDM:0,rCalc=fdm?N.dmi*(1-c49)/(fdm/100):0,c=concIn===''||concIn==null?cCalc:num(concIn),r=roughIn===''||roughIn==null?rCalc:num(roughIn);
 const cd=c*mixDM,rd=r*fdm/100,dm=cd+rd;if(!dm)return null;
 const cp=(cd*A.cpPct*10+rd*(f?f[3]:0)*10)/(dm*10),cpg=cd*A.cpPct*10+rd*(f?f[3]:0)*10,rdpg=cd*A.rdpPct*10+rd*(f?f[3]:0)*10*(f?f[4]:0)/100,
  tdn=(cd*A.tdnPct/100+rd*ftdn/100)/dm*100,me=tdn/100*4.409*0.82,ndf=(cd*A.ndfPct/100+rd*(f?f[6]:0)/100)/dm*100,
  ca=(cd*A.caPct*10+rd*(f?f[8]:0)*10)/(dm*10),p=(cd*A.pPct*10+rd*(f?f[9]:0)*10)/(dm*10),caP=(cd*A.pPct*10+rd*(f?f[9]:0)*10)?(cd*A.caPct*10+rd*(f?f[8]:0)*10)/(cd*A.pPct*10+rd*(f?f[9]:0)*10):0;
 const nem=1.37*me-0.138*me**2+0.0105*me**3-1.12,neg=Math.max(0,1.42*me-0.174*me**2+0.0122*me**3-1.65),
  adg=me?13.91*Math.pow(Math.max(0,neg*(dm-0.077*Math.pow(0.96*N.weight,0.75)/nem)),0.9116)*Math.pow(0.96*N.weight*478/N.adult,-0.6837):0,
  mid=(N.concRange[0]+N.concRange[1])/2,rs=dm?rd/dm:0;
 const st=[];const S=(c,t)=>st.push([c,t]);
 S(dm<N.dmi*0.9?'warn':dm>N.dmi*1.1?'warn':'ok',dm<N.dmi*0.9?'المادة الجافة ناقصة: العجل ممكن ما يشبع أو الزيادة أقل':dm>N.dmi*1.1?'المادة الجافة زائدة عن الاستهلاك المتوقع: هدر':'المادة الجافة تمام');
 S(cp<N.cp-0.7?'warn':cp>N.cp+1.5?'warn':'ok',cp<N.cp-0.7?'البروتين ناقص عن حاجة العجل':cp>N.cp+1.5?'البروتين زائد: هدر مال (أغلى مكوّن)':'البروتين تمام');
 S(rdpg<N.rdp*0.8?'warn':'ok',rdpg<N.rdp*0.8?'RDP أقل من حاجة بكتيريا الكرش (زيد كسبة أو مصدر RDP)':'RDP تمام');
 S(tdn<N.tdn-2?'warn':tdn>N.tdn+4?'warn':'ok',tdn<N.tdn-2?'الطاقة ناقصة: الزيادة اليومية حتكون أقل من الهدف':tdn>N.tdn+4?'الطاقة أعلى من المطلوب (خطر دهن زائد/حموضة)':'الطاقة تمام');
 S(ndf<N.ndfMin?'bad':'ok',ndf<N.ndfMin?'ألياف قليلة: خطر حموضة الكرش، زيد التبن':'الألياف تمام (فوق الأدنى المطلوب)');
 S(rs<0.1?'bad':rs<1-mid-0.08?'warn':rs>1-mid+0.08?'warn':'ok',rs<0.1?'خشن قليل جداً: خطر حموضة، لازم 10% على الأقل':rs<1-mid-0.08?'الخشن أقل من المعتاد بهالطاقة: زيد التبن شوي':rs>1-mid+0.08?'خشن كتير: الطاقة أقل والزيادة أبطأ':'نسبة الخشن تمام');
 S(ca<N.ca*0.9?'warn':ca>N.ca*2.5?'warn':'ok',ca<N.ca*0.9?'الكالسيوم ناقص: أضف حجر كلسي للمركز':ca>N.ca*2.5?'الكالسيوم زائد':'الكالسيوم تمام');
 S(caP<1.2?'bad':caP>3?'warn':'ok',caP<1.2?'Ca:P أقل من 1.2: خطر حصى بالمجاري البولية':caP>3?'Ca:P أعلى من 3':'Ca:P تمام');
 S(adg<N.gain*0.9?'warn':adg>N.gain*1.1?'warn':'ok',adg<N.gain*0.9?'الزيادة المتوقعة أقل من هدف السلالة بحدود '+(N.gain-adg).toFixed(2)+' كغ/يوم':adg>N.gain*1.1?'الزيادة المتوقعة أعلى من المستهدف':'الزيادة المتوقعة قريبة من الهدف');
 return{c49,conc:c,rough:r,concCalc:cCalc,roughCalc:rCalc,dm,cp,cpg,rdpg,rup:Math.max(0,cpg-rdpg),tdn,me,nem,neg,ndf,ca,p,caP,adg,roughShare:rs,ratio:(c+r)?c/(c+r):0,status:st}}
