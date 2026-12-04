/* رسوم بيانية SVG خفيفة */
export const monLbl=m=>m.slice(5)+'/'+m.slice(2,4);
export function barChart(o){
 const W=320,H=156,pl=6,pr=6,pt=10,pb=26,n=o.labels.length,ph=H-pb-pt;
 const tot=i=>o.stack?o.series.reduce((s,x)=>s+x.v[i],0):Math.max(0,...o.series.map(x=>x.v[i]));
 const mx=Math.max(1e-9,...o.labels.map((_,i)=>tot(i))),bw=(W-pl-pr)/n,gap=Math.min(10,bw*0.28),w=bw-gap;
 const fmt=o.fmt||(v=>v.toFixed(2));let s='';
 [0.5,1].forEach(f=>{const y=pt+ph*(1-f);s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" class="gl"/>'});
 o.labels.forEach((lb,i)=>{const x0=W-pr-(i+1)*bw+gap/2;
  if(o.stack){let y=H-pb;o.series.forEach(sr=>{const h=ph*sr.v[i]/mx;if(h<=0)return;y-=h;s+='<rect class="bar" x="'+x0.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+sr.c+'" data-tip="'+lb+' · '+sr.n+': '+fmt(sr.v[i])+'"/>'})}
  else{const m=o.series.length,w2=w/m;o.series.forEach((sr,j)=>{const h=ph*sr.v[i]/mx;if(h<=0)return;s+='<rect class="bar" x="'+(x0+(m-1-j)*w2).toFixed(1)+'" y="'+(H-pb-h).toFixed(1)+'" width="'+(w2-1).toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+sr.c+'" data-tip="'+lb+' · '+sr.n+': '+fmt(sr.v[i])+'"/>'})}
  if(n<=7||i%2===0)s+='<text x="'+(x0+w/2).toFixed(1)+'" y="'+(H-9)+'" class="axl">'+lb+'</text>'});
 return '<svg class="cv" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(o.title||'')+'">'+s+'</svg>'}
export function lineChart(o){
 const W=320,H=156,pl=14,pr=14,pt=14,pb=26,n=o.labels.length,ph=H-pb-pt,mx=Math.max(1,...o.values),mn=0;
 const step=n>1?(W-pl-pr)/(n-1):0,X=i=>W-pr-i*step,Y=v=>pt+ph*(1-(v-mn)/(mx-mn));
 const pts=o.values.map((v,i)=>[X(i),Y(v)]);let s='';
 [0.5,1].forEach(f=>{const y=pt+ph*(1-f);s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" class="gl"/>'});
 if(n>1){s+='<path class="area" d="M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')+' L'+pts[n-1][0].toFixed(1)+','+(H-pb)+' L'+pts[0][0].toFixed(1)+','+(H-pb)+' Z"/>';
  s+='<polyline class="ln" points="'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'"/>'}
 pts.forEach((p,i)=>{s+='<circle class="pt" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4.500" data-tip="'+o.labels[i]+' · '+o.values[i]+' '+(o.unit||'')+'"/>';if(n<=7||i%2===0)s+='<text x="'+p[0].toFixed(1)+'" y="'+(H-9)+'" class="axl">'+o.labels[i]+'</text>'});
 return '<svg class="cv" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(o.title||'')+'">'+s+'</svg>'}
