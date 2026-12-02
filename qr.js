'use strict';
/* مولّد QR صغير (مستوى تصحيح H، وضع البايت) — بدون مكتبات خارجية */
const QR=(function(){
 const ECC=[-1,17,28,22,16,22,28,26,26,24,28,24],BLK=[-1,1,1,2,4,4,4,5,6,8,8,11],MAXV=11;
 const rawModules=v=>{let r=(16*v+128)*v+64;if(v>=2){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>=7)r-=36}return r};
 const dataCw=v=>Math.floor(rawModules(v)/8)-ECC[v]*BLK[v];
 const gmul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
 function rsDiv(data,deg){const g=new Array(deg).fill(0);g[deg-1]=1;let root=1;
  for(let i=0;i<deg;i++){for(let j=0;j<g.length;j++){g[j]=gmul(g[j],root);if(j+1<g.length)g[j]^=g[j+1]}root=gmul(root,2)}
  const res=new Array(deg).fill(0);for(const b of data){const f=b^res.shift();res.push(0);g.forEach((c,i)=>{res[i]^=gmul(c,f)})}return res}
 const utf8=s=>Array.from(new TextEncoder().encode(s));
 function build(text){
  const bytes=utf8(text);let ver=0;
  for(let v=1;v<=MAXV;v++){const cc=v<10?8:16;if(4+cc+8*bytes.length<=dataCw(v)*8){ver=v;break}}
  if(!ver)throw new Error('النص طويل على الباركود');
  const bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
  put(4,4);put(bytes.length,ver<10?8:16);bytes.forEach(b=>put(b,8));
  const cap=dataCw(ver)*8;put(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);
  for(let p=0xEC;bits.length<cap;p^=0xEC^0x11)put(p,8);
  const data=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];data.push(b)}
  // كتل + تصحيح + تداخل
  const nb=BLK[ver],el=ECC[ver],raw=Math.floor(rawModules(ver)/8),ns=nb-raw%nb,sl=Math.floor(raw/nb);
  const blocks=[];for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+sl-el+(i<ns?0:1));k+=d.length;const e=rsDiv(d,el);if(i<ns)d.push(0);blocks.push(d.concat(e))}
  const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)all.push(b[i])});
  // مصفوفة
  const size=ver*4+17,M=Array.from({length:size},()=>new Array(size).fill(false)),F=Array.from({length:size},()=>new Array(size).fill(false));
  const setF=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
  for(let i=0;i<size;i++){setF(6,i,i%2===0);setF(i,6,i%2===0)}
  const finder=(x,y)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=x+dx,yy=y+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)setF(xx,yy,d!==2&&d!==4)}};
  finder(3,3);finder(size-4,3);finder(3,size-4);
  const na=ver===1?0:Math.floor(ver/7)+2,pos=[];
  if(na){const step=ver===32?26:Math.ceil((ver*4+4)/(na*2-2))*2;pos.push(6);for(let p=size-7;pos.length<na;p-=step)pos.splice(1,0,p)}
  pos.forEach((px,i)=>pos.forEach((py,j)=>{if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)setF(px+dx,py+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
  const drawFmt=mask=>{const d=(2<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const bits=((d<<10)|r)^0x5412,g=i=>((bits>>>i)&1)!==0;
   for(let i=0;i<=5;i++)setF(8,i,g(i));setF(8,7,g(6));setF(8,8,g(7));setF(7,8,g(8));for(let i=9;i<15;i++)setF(14-i,8,g(i));
   for(let i=0;i<8;i++)setF(size-1-i,8,g(i));for(let i=8;i<15;i++)setF(8,size-15+i,g(i));setF(8,size-8,true)};
  drawFmt(0);
  if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const bits=(ver<<12)|r;for(let i=0;i<18;i++){const bt=((bits>>>i)&1)!==0,a=size-11+i%3,b=Math.floor(i/3);setF(a,b,bt);setF(b,a,bt)}}
  // وضع البيانات
  let k=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;
   for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;
    if(!F[y][x]&&k<all.length*8){M[y][x]=((all[k>>>3]>>>(7-(k&7)))&1)!==0;k++}}}
  const MASKS=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&MASKS[m](x,y))M[y][x]=!M[y][x]};
  const penalty=()=>{let p=0;const line=g=>{let run=1;for(let i=1;i<size;i++){if(g(i)===g(i-1)){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}
    const s=[];for(let i=0;i<size;i++)s.push(g(i)?1:0);const t=s.join('');let m;const re=/(?=(10111010000|00001011101))/g;while((m=re.exec(t))){p+=40;re.lastIndex++}};
   for(let y=0;y<size;y++)line(i=>M[y][i]);for(let x=0;x<size;x++)line(i=>M[i][x]);
   for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
   let dark=0;M.forEach(r=>r.forEach(c=>{if(c)dark++}));p+=(Math.ceil(Math.abs(dark*20-size*size*10)/(size*size))-1)*10;return p};
  let best=0,bp=Infinity;for(let m=0;m<8;m++){apply(m);drawFmt(m);const p=penalty();if(p<bp){bp=p;best=m}apply(m)}
  apply(best);drawFmt(best);return{size,M,ver}}
 return{build}})();

/* ===== رسم أيقونة رأس (عجل / بكيرة) + بطاقة الباركود ===== */
const GREEN='#1f5d3a',GOLD='#c9971c';
function drawHead(ctx,cx,cy,r,kind,label){
 // kind: 'calf' | 'cow' ؛ المساحة 100×100 مقياسها r/50
 ctx.save();ctx.translate(cx-r,cy-r);const sc=r/50;ctx.scale(sc,sc);
 ctx.beginPath();ctx.arc(50,50,49,0,7);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=GOLD;ctx.stroke();
 const ear=(sx)=>{ctx.save();ctx.translate(50+sx*30,34);ctx.rotate(sx*0.45);ctx.beginPath();ctx.ellipse(0,0,kind==='cow'?15:12,7,0,0,7);ctx.fillStyle='#e8c9a0';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=GREEN;ctx.stroke();ctx.restore()};
 ear(-1);ear(1);
 if(kind==='cow'){[-1,1].forEach(sx=>{ctx.beginPath();ctx.moveTo(50+sx*17,20);ctx.quadraticCurveTo(50+sx*34,16,50+sx*37,3);ctx.quadraticCurveTo(50+sx*26,10,50+sx*10,18);ctx.closePath();ctx.fillStyle='#f3d675';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=GREEN;ctx.stroke()})}
 else{[-1,1].forEach(sx=>{ctx.beginPath();ctx.arc(50+sx*14,19,4,0,7);ctx.fillStyle='#f3d675';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=GREEN;ctx.stroke()})}
 ctx.beginPath();ctx.moveTo(30,22);ctx.quadraticCurveTo(50,13,70,22);ctx.quadraticCurveTo(75,52,67,72);ctx.quadraticCurveTo(60,91,50,91);ctx.quadraticCurveTo(40,91,33,72);ctx.quadraticCurveTo(25,52,30,22);ctx.closePath();
 ctx.fillStyle='#fff7e6';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=GREEN;ctx.stroke();
 ctx.beginPath();ctx.ellipse(50,80,15,9,0,0,7);ctx.fillStyle='#f2b8b0';ctx.fill();ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle=GREEN;[44,56].forEach(x=>{ctx.beginPath();ctx.ellipse(x,80,1.8,2.6,0,0,7);ctx.fill()});
 ctx.fillStyle='#fff7e6';
 const t=String(label==null?'':label);const fs=t.length>=4?19:t.length===3?24:t.length===2?30:36;
 ctx.font='800 '+fs+'px system-ui,"Segoe UI",Tahoma,Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=GREEN;ctx.fillText(t,50,50);
 ctx.restore()}
function drawPhoto(ctx,cx,cy,r,img,label){
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fillStyle='#fff';ctx.fill();
 ctx.beginPath();ctx.arc(cx,cy,r-r*0.07,0,7);ctx.clip();
 const s=Math.min(img.width,img.height),sx=(img.width-s)/2,sy=(img.height-s)/2;ctx.drawImage(img,sx,sy,s,s,cx-r,cy-r,2*r,2*r);ctx.restore();
 ctx.beginPath();ctx.arc(cx,cy,r-r*0.035,0,7);ctx.lineWidth=r*0.07;ctx.strokeStyle=GOLD;ctx.stroke();
 const t=String(label==null?'':label);if(t){const fs=Math.round(r*0.42),w=Math.max(fs*1.5,ctx.measureText(t).width+fs);ctx.font='800 '+fs+'px system-ui,"Segoe UI",Tahoma,Arial,sans-serif';const tw=ctx.measureText(t).width+fs*0.9,bx=cx-tw/2,by=cy+r-fs*0.9;
  ctx.fillStyle=GREEN;ctx.beginPath();ctx.roundRect?ctx.roundRect(bx,by,tw,fs*1.3,fs*0.4):ctx.rect(bx,by,tw,fs*1.3);ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,cx,by+fs*0.68)}}
function qrCanvas(text,opt){
 // opt: {px:كامل العرض, kind, label, caption:[أسطر]}
 const q=QR.build(text),quiet=4,mods=q.size+quiet*2,px=opt.px||720,cell=Math.floor(px/mods),W=cell*mods;
 const lines=opt.caption||[],capH=lines.length?lines.length*Math.round(W*0.075)+Math.round(W*0.05):0;
 const c=document.createElement('canvas');c.width=W;c.height=W+capH;const ctx=c.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#111';
 for(let y=0;y<q.size;y++)for(let x=0;x<q.size;x++)if(q.M[y][x])ctx.fillRect((x+quiet)*cell,(y+quiet)*cell,cell,cell);
 const R=Math.round(q.size*cell*0.14);if(opt.img)drawPhoto(ctx,W/2,W/2,R,opt.img,opt.label);else drawHead(ctx,W/2,W/2,R,opt.kind||'calf',opt.label);
 ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';
 lines.forEach((ln,i)=>{const fs=Math.round(W*(i===0?0.065:0.052));ctx.font=(i===0?'800 ':'600 ')+fs+'px system-ui,"Segoe UI",Tahoma,Arial,sans-serif';ctx.fillStyle=i===0?GREEN:'#333';ctx.fillText(ln,W/2,W+Math.round(W*0.03)+Math.round(W*0.075)*(i+0.5))});
 return c}
