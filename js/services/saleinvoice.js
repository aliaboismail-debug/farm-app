/* رسم فاتورة بيع كصورة (للمشاركة والطباعة) */
const FONT='Tajawal,system-ui,"Segoe UI",Tahoma,Arial,sans-serif';
const W=1080,PAD=40;
const n0=v=>Math.round(v).toLocaleString('en-US'),n1=v=>(Math.round(v*10)/10).toLocaleString('en-US');
const logo=()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='icons/logo.png'});
function wrap(ctx,t,w){const out=[];for(const para of String(t||'').split('\n')){let line='';for(const wd of para.split(/\s+/)){const tr=line?line+' '+wd:wd;if(ctx.measureText(tr).width>w&&line){out.push(line);line=wd}else line=tr}out.push(line)}return out.length?out:['']}
/* o: {farm,owner,phone,no,date,buyer,payText,rows:[{n,tag,kind,kg,syp,usd}],tot:{n,kg,syp,usd},perKg,rate,note} */
export async function renderSaleInvoice(o){
 try{if(document.fonts&&document.fonts.load){await document.fonts.load('700 28px Tajawal');await document.fonts.load('400 24px Tajawal')}}catch{}
 const cv=document.createElement('canvas'),m=cv.getContext('2d');m.direction='rtl';m.font='500 24px '+FONT;
 const cols=[{l:'#',w:60},{l:'الوسم',w:140},{l:'النوع / السلالة',w:230},{l:'الوزن (كغ)',w:140},{l:'السعر (ل.س)',w:260},{l:'السعر ($)',w:170}];
 const noteL=o.note?wrap(m,o.note,W-2*PAD):[];
 const rowH=52,H=150+PAD+60+50+50+56+o.rows.length*rowH+64+80+(noteL.length?noteL.length*34+50:0)+70+PAD;
 cv.width=W;cv.height=H;const c=cv.getContext('2d');c.direction='rtl';
 c.fillStyle='#fff';c.fillRect(0,0,W,H);
 const G='#1d4b34',L='#e9f1ec',B='#cfd8d2';
 c.fillStyle=G;c.fillRect(0,0,W,150);const lg=await logo();let tx=W-PAD;
 if(lg){const s=96;c.save();c.fillStyle='#fff';c.beginPath();c.arc(W-PAD-s/2,75,s/2+4,0,7);c.fill();c.clip();const k=s*0.9;c.drawImage(lg,W-PAD-s/2-k/2,75-k/2,k,k);c.restore();tx=W-PAD-s-22}
 c.textAlign='right';c.textBaseline='middle';c.fillStyle='#fff';c.font='800 40px '+FONT;c.fillText(o.farm||'',tx,58);
 c.font='500 24px '+FONT;const meta=[o.owner,o.phone].filter(Boolean).join('  •  ');if(meta)c.fillText(meta,tx,106);
 let y=150+PAD;
 c.fillStyle='#111';c.font='800 38px '+FONT;c.fillText('فاتورة بيع رقم '+o.no,W-PAD,y+10);
 c.textAlign='left';c.font='500 24px '+FONT;c.fillStyle='#555';c.fillText(o.date||'',PAD,y+10);
 c.textAlign='right';y+=56;c.fillStyle='#111';c.font='700 28px '+FONT;c.fillText('المشتري: '+(o.buyer||'—'),W-PAD,y+10);
 y+=46;c.font='500 26px '+FONT;c.fillStyle='#333';c.fillText(o.payText||'',W-PAD,y+10);
 y+=44;
 const x0=W-PAD;let cx=x0;const xs=cols.map(cl=>{const r=cx;cx-=cl.w;return r});
 c.fillStyle=G;c.fillRect(PAD,y,W-2*PAD,56);c.fillStyle='#fff';c.font='700 24px '+FONT;c.textAlign='center';cols.forEach((cl,i)=>c.fillText(cl.l,xs[i]-cl.w/2,y+30));
 const top=y;y+=56;
 o.rows.forEach((r,i)=>{c.fillStyle=i%2?L:'#fff';c.fillRect(PAD,y,W-2*PAD,rowH);c.fillStyle='#111';c.font='500 25px '+FONT;const mid=y+rowH/2+1;
  c.textAlign='center';c.fillText(String(r.n),xs[0]-cols[0].w/2,mid);c.font='700 25px '+FONT;c.fillText(r.tag,xs[1]-cols[1].w/2,mid);
  c.font='500 22px '+FONT;c.fillText(r.kind||'',xs[2]-cols[2].w/2,mid,cols[2].w-12);c.font='700 25px '+FONT;c.fillText(n1(r.kg),xs[3]-cols[3].w/2,mid,cols[3].w-12);
  c.font='500 25px '+FONT;c.fillText(r.syp?n0(r.syp):'—',xs[4]-cols[4].w/2,mid,cols[4].w-14);c.fillText(r.usd?'$'+(Math.round(r.usd*100)/100).toLocaleString('en-US'):'—',xs[5]-cols[5].w/2,mid,cols[5].w-14);y+=rowH});
 c.fillStyle=L;c.fillRect(PAD,y,W-2*PAD,64);c.fillStyle='#111';c.font='800 26px '+FONT;c.textAlign='center';
 c.fillText('الإجمالي ('+o.tot.n+')',(xs[0]+xs[2]-cols[2].w)/2,y+33);c.fillText(n1(o.tot.kg),xs[3]-cols[3].w/2,y+33,cols[3].w-12);c.fillText(n0(o.tot.syp),xs[4]-cols[4].w/2,y+33,cols[4].w-14);c.fillText('$'+(Math.round(o.tot.usd*100)/100).toLocaleString('en-US'),xs[5]-cols[5].w/2,y+33,cols[5].w-14);
 c.strokeStyle=B;c.lineWidth=1;let lx=x0;cols.forEach(cl=>{lx-=cl.w;c.beginPath();c.moveTo(lx,top);c.lineTo(lx,y+64);c.stroke()});c.strokeRect(PAD+.5,top+.5,W-2*PAD-1,y+64-top-1);
 y+=64+34;c.textAlign='right';c.fillStyle='#333';c.font='500 26px '+FONT;
 if(o.perKg)c.fillText('سعر الكيلو: '+n0(o.perKg)+' ل.س'+(o.rate?'  (سعر الصرف '+(Math.round(o.rate*100)/100)+')':''),W-PAD,y+10);
 y+=46;
 if(noteL.length){c.fillStyle='#111';c.font='700 26px '+FONT;c.fillText('ملاحظات',W-PAD,y+10);y+=38;c.font='500 24px '+FONT;c.fillStyle='#333';noteL.forEach(t=>{c.fillText(t,W-PAD,y+10);y+=34});y+=12}
 c.fillStyle='#555';c.font='500 24px '+FONT;c.textAlign='right';c.fillText('توقيع البائع: ____________',W-PAD,y+50);c.textAlign='left';c.fillText('توقيع المشتري: ____________',PAD,y+50);
 return cv}
