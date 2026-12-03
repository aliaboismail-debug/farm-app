'use strict';
/* مكونات الواجهة المشتركة: أيقونات SVG موحدة + رسوم بيانية خفيفة (بدون مكتبات) */
const ICONS={
 home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h4.5v-5h4v5h4.5V10"/>',
 cow:'<path d="M3.5 5c.3 2.6 1.3 3.8 3.3 4M20.5 5c-.3 2.6-1.3 3.8-3.3 4"/><path d="M7 9.5c0-1 .9-2 2-2h6c1.1 0 2 1 2 2v5.2c0 3-2.2 5.3-5 5.3s-5-2.300-5-5.300z"/><path d="M9.5 16.5h5"/><circle cx="9.800" cy="12" r=".7" fill="currentColor"/><circle cx="14.200" cy="12" r=".7" fill="currentColor"/>',
 scale:'<path d="M12 4v16M7 20h10M5 7.500h14"/><path d="M5 7.500 2.500 14a2.700 2.700 0 0 0 5 0zM19 7.500 16.500 14a2.700 2.700 0 0 0 5 0z"/>',
 flask:'<path d="M9.500 3h5M10.500 3v4.500L6.800 14.500A3.800 3.800 0 0 0 10.200 20h3.600a3.800 3.800 0 0 0 3.400-5.500L13.500 7.500V3"/><path d="M8.300 14h7.400"/><circle cx="11" cy="16.500" r=".6" fill="currentColor"/><circle cx="13.500" cy="15.800" r=".6" fill="currentColor"/>',
 wheat:'<path d="M12 21.500V9"/><path d="M12 9c-2.200 0-3.800-1.600-3.800-3.800 2.200 0 3.800 1.600 3.800 3.800zM12 9c2.200 0 3.800-1.600 3.800-3.800-2.200 0-3.800 1.600-3.800 3.800zM12 14c-2.200 0-3.800-1.600-3.800-3.800 2.200 0 3.800 1.600 3.800 3.800zM12 14c2.200 0 3.800-1.600 3.800-3.800-2.200 0-3.800 1.600-3.800 3.800zM12 19c-2.200 0-3.800-1.600-3.800-3.800 2.200 0 3.800 1.600 3.800 3.800zM12 19c2.200 0 3.800-1.600 3.800-3.800-2.200 0-3.800 1.600-3.800 3.800zM12 4.500v.01"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/>',
 arrow:'<path d="M4.500 12h15M13.500 6l6 6-6 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 search:'<circle cx="11" cy="11" r="6.500"/><path d="m20 20-4.200-4.200"/>',
 qr:'<rect x="3.500" y="3.500" width="6.500" height="6.500" rx="1"/><rect x="14" y="3.500" width="6.500" height="6.500" rx="1"/><rect x="3.500" y="14" width="6.500" height="6.500" rx="1"/><path d="M14 14h3v3h-3zM20.500 14v6.500H17.500M14 20.500h.01"/>',
 camera:'<path d="M4 8.500h3l1.500-2.500h7L17 8.500h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.500a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.500" r="3.500"/>',
 dollar:'<circle cx="12" cy="12" r="9"/><path d="M12 6.500v11M14.800 9.600c0-1.300-1.200-2-2.800-2s-2.800.7-2.800 2 1.200 1.800 2.800 2.200 2.800.9 2.800 2.200-1.200 2-2.800 2-2.800-.7-2.800-2"/>',
 alert:'<path d="M12 4 2.500 19.500h19z"/><path d="M12 10v4.500M12 17.200h.01"/>',
 check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.500h10L18 7M9 7V4h6v3"/>',
 edit:'<path d="m4 20 1-4L16.500 4.500a2 2 0 0 1 3 3L8 19z"/>',
 share:'<circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="m8.200 10.800 7.600-3.600M8.200 13.200l7.600 3.600"/>',
 print:'<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.800h.01"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 wallet:'<path d="M4 7.500A2.500 2.500 0 0 1 6.500 5H18v3"/><path d="M4 7.500V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H6.500A2.500 2.500 0 0 1 4 7.500z"/><circle cx="16" cy="13.500" r="1.100" fill="currentColor"/>',
 trend:'<path d="m3.500 16.500 5.500-5.500 4 4 7.500-8"/><path d="M15 7h5.500v5.500"/>',
 chart:'<path d="M4 20V5M4 20h16"/><path d="M8.500 16v-4M12.500 16V8M16.500 16v-6"/>',
 pill:'<rect x="3" y="8.500" width="18" height="7" rx="3.500" transform="rotate(-35 12 12)"/><path d="m9.200 14.800 5.600-5.600" />',
 tag:'<path d="M3.500 12.200V4.500a1 1 0 0 1 1-1h7.700l8.300 8.300a1.500 1.500 0 0 1 0 2.100l-6.600 6.600a1.500 1.500 0 0 1-2.100 0z"/><circle cx="8" cy="8" r="1.200" fill="currentColor"/>',
 bell:'<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15z"/><path d="M10 21h4"/>',
 download:'<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>',
 upload:'<path d="M12 16V5M7.500 9 12 4.500 16.500 9M5 20h14"/>',
 filter:'<path d="M4 5h16l-6 7.500V19l-4-2v-4.500z"/>',
 calendar:'<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
 chevron:'<path d="m14 6-6 6 6 6"/>'
};
const ic=(n,s=22,cls='')=>'<svg class="ic '+cls+'" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]||'')+'</svg>';
/* رقم/مبلغ معزول الاتجاه حتى ما يتلخبط مع النص العربي (مثلاً -$103.27) */
const ltr=v=>'<bdi dir="ltr">'+v+'</bdi>';

/* رسوم بيانية SVG: الأقدم يمين والأحدث يسار (اتجاه عربي). الضغط على عمود يعرض قيمته */
const monLbl=m=>m.slice(5)+'/'+m.slice(2,4);
function barChart(o){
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
function lineChart(o){
 const W=320,H=156,pl=14,pr=14,pt=14,pb=26,n=o.labels.length,ph=H-pb-pt,mx=Math.max(1,...o.values),mn=0;
 const step=n>1?(W-pl-pr)/(n-1):0,X=i=>W-pr-i*step,Y=v=>pt+ph*(1-(v-mn)/(mx-mn));
 const pts=o.values.map((v,i)=>[X(i),Y(v)]);let s='';
 [0.5,1].forEach(f=>{const y=pt+ph*(1-f);s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" class="gl"/>'});
 if(n>1){s+='<path class="area" d="M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')+' L'+pts[n-1][0].toFixed(1)+','+(H-pb)+' L'+pts[0][0].toFixed(1)+','+(H-pb)+' Z"/>';
  s+='<polyline class="ln" points="'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'"/>'}
 pts.forEach((p,i)=>{s+='<circle class="pt" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4.500" data-tip="'+o.labels[i]+' · '+o.values[i]+' '+(o.unit||'')+'"/>';if(n<=7||i%2===0)s+='<text x="'+p[0].toFixed(1)+'" y="'+(H-9)+'" class="axl">'+o.labels[i]+'</text>'});
 return '<svg class="cv" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(o.title||'')+'">'+s+'</svg>'}
