/* رسم كشف الخلطة للجاروشة كصورة (بدون أسعار): المادة | الكمية | النسبة | السعر (فاضي) | ملاحظات */
const FONT='Tajawal,system-ui,"Segoe UI",Tahoma,Arial,sans-serif';
const W=1080,PAD=40;
const f=(n,d=1)=>{const v=Math.round(n*Math.pow(10,d))/Math.pow(10,d);return String(v)};
function logo(){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='icons/logo.png'})}
/* لف النص حسب العرض */
function wrap(ctx,t,w){const out=[];for(const para of String(t||'').split('\n')){let line='';for(const wd of para.split(/\s+/)){const tr=line?line+' '+wd:wd;if(ctx.measureText(tr).width>w&&line){out.push(line);line=wd}else line=tr}out.push(line)}return out.length?out:['']}
/* o: {farm,owner,phone,name,date,total,rows:[{name,kg,pct,note}],note} */
export async function renderSheet(o){
 try{if(document.fonts&&document.fonts.load){await document.fonts.load('700 28px Tajawal');await document.fonts.load('400 24px Tajawal')}}catch{}
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
 const cols=[{k:'name',l:'المادة',w:300},{k:'kg',l:'الكمية (كغ)',w:150},{k:'pct',l:'النسبة %',w:110},{k:'price',l:'السعر',w:150},{k:'note',l:'ملاحظات',w:W-2*PAD-300-150-110-150}];
 ctx.direction='rtl';ctx.font='500 24px '+FONT;
 const prep=o.rows.map(r=>({r,nl:wrap(ctx,r.note,cols[4].w-24),ml:wrap(ctx,r.name,cols[0].w-24)}));
 const rowH=p=>Math.max(1,p.nl.length,p.ml.length)*34+22;
 const noteLines=o.note?wrap(ctx,o.note,W-2*PAD-40):[];
 const H=PAD+120+90+70+prep.reduce((s,p)=>s+rowH(p),0)+80+(noteLines.length?noteLines.length*34+70:0)+110+PAD;
 cv.width=W;cv.height=H;
 const c=cv.getContext('2d');c.direction='rtl';
 c.fillStyle='#fff';c.fillRect(0,0,W,H);
 const G='#1d4b34',L='#e9f1ec',B='#cfd8d2';
 /* الرأس */
 c.fillStyle=G;c.fillRect(0,0,W,150);
 const lg=await logo();let tx=W-PAD;
 if(lg){const s=96;c.save();c.fillStyle='#fff';c.beginPath();c.arc(W-PAD-s/2,75,s/2+4,0,7);c.fill();c.clip();const k=s*0.9;c.drawImage(lg,W-PAD-s/2-k/2,75-k/2,k,k);c.restore();tx=W-PAD-s-22}
 c.textAlign='right';c.textBaseline='middle';c.fillStyle='#fff';
 c.font='800 40px '+FONT;c.fillText(o.farm||'',tx,58);
 c.font='500 24px '+FONT;
 const meta=[o.owner,o.phone].filter(Boolean).join('  •  ');
 if(meta)c.fillText(meta,tx,106);
 /* عنوان الخلطة */
 let y=150+PAD;
 c.fillStyle='#111';c.font='800 38px '+FONT;c.fillText(o.name?'طلب خلطة علف: '+o.name:'طلب خلطة علف',W-PAD,y+10);
 c.textAlign='left';c.font='500 24px '+FONT;c.fillStyle='#555';c.fillText(o.date||'',PAD,y+10);
 c.textAlign='right';y+=50;
 c.fillStyle='#555';c.font='500 26px '+FONT;c.fillText('الكمية الكلية المطلوبة: ',W-PAD,y+16);
 c.fillStyle='#111';c.font='800 30px '+FONT;
 const lw=(c.font='500 26px '+FONT,c.measureText('الكمية الكلية المطلوبة: ').width);
 c.font='800 30px '+FONT;c.fillText(f(o.total,1)+' كغ',W-PAD-lw,y+16);
 y+=50;
 /* ترويسة الجدول */
 const x0=W-PAD;let cx=x0;const xs=cols.map(cl=>{const r=cx;cx-=cl.w;return r});
 c.fillStyle=G;c.fillRect(PAD,y,W-2*PAD,56);c.fillStyle='#fff';c.font='700 24px '+FONT;c.textAlign='center';
 cols.forEach((cl,i)=>c.fillText(cl.l,xs[i]-cl.w/2,y+30));
 y+=56;
 /* الصفوف */
 prep.forEach((p,i)=>{const h=rowH(p);
  c.fillStyle=i%2?L:'#fff';c.fillRect(PAD,y,W-2*PAD,h);
  c.fillStyle='#111';c.font='500 26px '+FONT;
  const mid=y+h/2;
  c.textAlign='right';p.ml.forEach((t,j)=>c.fillText(t,xs[0]-12,y+17+11+j*34));
  c.textAlign='center';c.font='700 26px '+FONT;c.fillText(f(p.r.kg,1),xs[1]-cols[1].w/2,mid);
  c.font='500 26px '+FONT;c.fillText(f(p.r.pct,1)+'%',xs[2]-cols[2].w/2,mid);
  c.textAlign='right';c.font='500 24px '+FONT;p.nl.forEach((t,j)=>c.fillText(t,xs[4]-12,y+17+11+j*34));
  c.strokeStyle=B;c.lineWidth=1;c.strokeRect(PAD+.5,y+.5,W-2*PAD-1,h-1);
  y+=h});
 /* المجموع */
 c.fillStyle=L;c.fillRect(PAD,y,W-2*PAD,60);c.fillStyle='#111';c.font='800 26px '+FONT;c.textAlign='right';c.fillText('المجموع',xs[0]-12,y+31);
 c.textAlign='center';c.fillText(f(o.total,1),xs[1]-cols[1].w/2,y+31);c.fillText('100%',xs[2]-cols[2].w/2,y+31);
 /* خطوط الأعمدة */
 c.strokeStyle=B;const top=y-prep.reduce((s,p)=>s+rowH(p),0)-56;
 let lx=x0;cols.forEach(cl=>{lx-=cl.w;c.beginPath();c.moveTo(lx,top);c.lineTo(lx,y+60);c.stroke()});
 c.strokeRect(PAD+.5,top+.5,W-2*PAD-1,y+60-top-1);
 y+=60+30;
 if(noteLines.length){c.textAlign='right';c.fillStyle='#111';c.font='700 26px '+FONT;c.fillText('ملاحظات للجاروشة',W-PAD,y+14);y+=40;c.font='500 24px '+FONT;c.fillStyle='#333';noteLines.forEach(t=>{c.fillText(t,W-PAD,y+14);y+=34});y+=20}
 c.textAlign='center';c.fillStyle='#777';c.font='500 22px '+FONT;
 c.fillText('عمود السعر متروك فاضي لتعبئته بخط اليد',W/2,y+10);
 if(o.owner||o.phone)c.fillText([o.owner,o.phone].filter(Boolean).join('  •  '),W/2,y+46);
 return cv;
}
