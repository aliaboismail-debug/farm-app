/* رسم شهادة الميلاد والنسب كصورة بقياس A4 (للمشاركة والحفظ والطباعة) */
const FONT='Tajawal,system-ui,"Segoe UI",Tahoma,Arial,sans-serif';
const W=1240,H=1754,G='#1B4332',GOLD='#B68D40',MUT='#6b6b6b',LINE='#d9d2bf';
const img=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
/* o: {farm,owner,phone,no,date,title,photo,qr,idRows:[[l,v]],birthRows:[[l,v]],warn,tree,nodeText(node)->[a,b],pen,damMilk} */
export async function renderCertificate(o){
 try{if(document.fonts&&document.fonts.load){await document.fonts.load('800 40px Tajawal');await document.fonts.load('400 24px Tajawal')}}catch{}
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.direction='rtl';c.textBaseline='middle';
 const [logo,photo]=await Promise.all([img('icons/logo.png'),img(o.photo)]);
 const text=(t,x,y,f,col,al,max)=>{c.font=f+' '+FONT;c.fillStyle=col||'#111';c.textAlign=al||'right';c.fillText(t,x,y,max)};
 c.fillStyle='#fff';c.fillRect(0,0,W,H);
 if(logo){c.globalAlpha=.05;c.drawImage(logo,W/2-380,H/2-380,760,760);c.globalAlpha=1}
 c.strokeStyle=G;c.lineWidth=8;c.strokeRect(24,24,W-48,H-48);c.lineWidth=2;c.strokeRect(40,40,W-80,H-80);
 /* الترويسة */
 if(logo)c.drawImage(logo,W-210,66,140,140);
 if(o.qr)c.drawImage(o.qr,74,64,150,o.qr.height*150/o.qr.width);
 text(o.farm,W/2,92,'800 46px',G,'center',700);
 text('شهادة ميلاد ونسب',W/2,152,'800 40px',GOLD,'center');
 text('Birth & Pedigree Certificate',W/2,196,'500 24px',MUT,'center');
 text('رقم الشهادة: '+o.no+'   •   تاريخ الإصدار: '+o.date,W/2,238,'500 22px',MUT,'center');
 let y=282;
 const bar=t=>{c.fillStyle=G;c.fillRect(70,y,W-140,48);text(t,W-92,y+25,'700 26px','#fff');y+=66};
 let num=1;
 const fields=(rows,right,width,cols)=>{const cw=width/cols;rows.forEach((r,i)=>{const col=i%cols,row=Math.floor(i/cols),x=right-col*cw,yy=y+row*74;
   text(num+++'. '+r[0],x,yy+12,'500 20px',MUT,'right',cw-16);text(String(r[1]),x,yy+44,'700 27px','#111','right',cw-16);
   c.strokeStyle=LINE;c.lineWidth=1;c.beginPath();c.moveTo(x,yy+66);c.lineTo(x-cw+18,yy+66);c.stroke()});
  return Math.ceil(rows.length/cols)*74};
 bar('التعريف');
 const PW=270,PH=300,h1=fields(o.idRows,W-80,W-160-PW-30,2);
 c.strokeStyle=GOLD;c.lineWidth=3;c.strokeRect(80,y,PW,PH);
 if(photo){const s=Math.min((PW-12)/photo.width,(PH-12)/photo.height),w=photo.width*s,h=photo.height*s;c.drawImage(photo,80+(PW-w)/2,y+(PH-h)/2,w,h)}
 else text('بدون صورة',80+PW/2,y+PH/2,'500 24px',MUT,'center');
 y+=Math.max(h1,PH)+26;
 if(o.birthRows.length){bar('الولادة');y+=fields(o.birthRows,W-80,W-160,4)+10;
  if(o.warn){c.fillStyle='#b3261e';c.fillRect(70,y,W-140,46);text(o.warn,W/2,y+24,'700 22px','#fff','center',W-180);y+=62}}
 /* شجرة النسب: الحيوان يمين، أهلو بالنص، أجدادو يسار */
 bar('شجرة النسب');
 const T=o.tree,bw=330,xs=[W-80-bw,W-80-bw-50-bw,80],TH=520,top=y;
 const box=(node,label,col,mid)=>{const h=col===2?112:128,x=xs[col],yy=mid-h/2,[a,b]=o.nodeText(node);
  c.fillStyle=col===0?'#eef4f0':'#fff';c.fillRect(x,yy,bw,h);c.strokeStyle=col===0?G:GOLD;c.lineWidth=2;c.strokeRect(x,yy,bw,h);
  text(label,x+bw/2,yy+22,'500 19px',MUT,'center');text(a,x+bw/2,yy+58,'800 28px','#111','center',bw-16);if(b)text(b,x+bw/2,yy+94,'500 19px',MUT,'center',bw-16)};
 const link=(col,from,to)=>{const x1=xs[col],x2=xs[col+1]+bw,mx=(x1+x2)/2;c.strokeStyle=GOLD;c.lineWidth=2;c.beginPath();c.moveTo(x1,from);c.lineTo(mx,from);c.lineTo(mx,to);c.lineTo(x2,to);c.stroke()};
 const m0=top+TH/2,m1=[top+TH*.25,top+TH*.75],m2=[top+TH*.125,top+TH*.375,top+TH*.625,top+TH*.875];
 m1.forEach(m=>link(0,m0,m));m2.forEach((m,i)=>link(1,m1[i>>1],m));
 box(T,'الحيوان',0,m0);box(T.sire,'الأب',1,m1[0]);box(T.dam,'الأم',1,m1[1]);
 box(T.sire.sire,'أبو الأب',2,m2[0]);box(T.sire.dam,'أم الأب',2,m2[1]);box(T.dam.sire,'أبو الأم',2,m2[2]);box(T.dam.dam,'أم الأم',2,m2[3]);
 y=top+TH+34;
 if(o.damMilk)text(o.damMilk,W-80,y,'700 24px',G,'right',W-160);
 /* الذيل */
 const fy=H-205;c.strokeStyle=LINE;c.lineWidth=1;c.beginPath();c.moveTo(70,fy);c.lineTo(W-70,fy);c.stroke();
 text('المربي: '+(o.owner||'—')+(o.phone?'   •   '+o.phone:''),W-80,fy+36,'700 24px','#111','right',700);
 text('الحضيرة: '+(o.pen||'—'),W-80,fy+76,'500 22px','#111');
 text('التوقيع: ______________',430,fy+36,'500 22px','#111');text('الختم:',430,fy+84,'500 22px','#111');
 text('صدرت هذه الشهادة إلكترونياً من سجل قطيع المزرعة',W/2,H-72,'500 20px',MUT,'center');
 return cv}
