// Real products, read from each retailer's own page on 31 December 2026.
// us sizes are inches, gb sizes are cm: w = along the wall, d = into the room, h = height.
// clear = walking space to keep in front (inches); mid = belongs mid-room, not against a wall.
const US='https://www.ikea.com/us/en/',GB='https://www.ikea.com/gb/en/';
const RAW=[
  {id:'glostad2',kind:'sofa',cat:'Sofas',shop:'IKEA',color:'#62666b',rooms:['living','office','bedroom'],
    us:['GLOSTAD loveseat',47.625,30.75,26.75,169,US+'p/glostad-loveseat-knisa-dark-gray-70489011/','glostad-loveseat-knisa-dark-gray__1577178_pe1033002'],
    gb:['GLOSTAD 2-seat sofa',121,78,68,115,GB+'p/glostad-2-seat-sofa-knisa-dark-grey-90489010/','glostad-2-seat-sofa-knisa-dark-grey__1577178_pe1033002']},
  {id:'kivik',kind:'sofa',cat:'Sofas',shop:'IKEA',color:'#8b8d8c',rooms:['living'],
    us:['KIVIK sofa',89.75,37.375,32.625,899,US+'p/kivik-sofa-gunnared-medium-gray-s99499707/','kivik-sofa-gunnared-medium-gray__1577019_pe1032897'],
    gb:['KIVIK 3-seat sofa',228,95,83,449,GB+'p/kivik-3-seat-sofa-tibbleby-beige-grey-s69440596/','kivik-3-seat-sofa-tibbleby-beige-grey__1577303_pe1033081']},
  {id:'sven72',kind:'sofa',cat:'Sofas',shop:'Article',color:'#77787a',tuft:1,rooms:['living'],us:['Sven 72" loveseat',72,38,34,1099,'https://www.article.com/product/27057/sven-72-tufted-loveseat-stone-gray']},
  {id:'sven88',kind:'sofa',cat:'Sofas',shop:'Article',color:'#d9d5ca',tuft:1,rooms:['living'],us:['Sven 88" sofa',88,38,34,null,'https://www.article.com/product/28223/sven-88-tufted-sofa-silver-ivory']},
  {id:'poang',kind:'chair',cat:'Chairs',shop:'IKEA',color:'#3f4348',rooms:['living','bedroom','office'],
    us:['POÄNG armchair',26.75,32.25,39.375,249,US+'p/poaeng-armchair-birch-veneer-hillared-anthracite-s49305924/','poaeng-armchair-birch-veneer-hillared-anthracite__0497120_pe628947'],
    gb:['POÄNG armchair',68,82,100,129,GB+'p/poaeng-armchair-birch-veneer-gunnared-dark-grey-s29502058/','poaeng-armchair-birch-veneer-gunnared-dark-grey__1192239_pe900965']},
  {id:'lack',kind:'coffee',cat:'Tables',shop:'IKEA',color:'#3b2f2a',mid:1,clear:12,rooms:['living'],
    us:['LACK coffee table',35.375,21.625,17.75,29.99,US+'p/lack-coffee-table-black-brown-40104294/','lack-coffee-table-black-brown__57540_pe163122'],
    gb:['LACK coffee table',90,55,45,19,GB+'p/lack-coffee-table-black-brown-40104294/','lack-coffee-table-black-brown__57540_pe163122']},
  {id:'lisabo',kind:'table',cat:'Tables',shop:'IKEA',color:'#d8b98c',mid:1,clear:30,rooms:['dining','kitchen','living'],
    us:['LISABO dining table',55.125,30.75,29.125,299.99,US+'p/lisabo-table-ash-veneer-70294339/','lisabo-table-ash-veneer__0737105_pe740883'],
    gb:['LISABO dining table',140,78,74,129,GB+'p/lisabo-table-ash-veneer-70294339/','lisabo-table-ash-veneer__0737105_pe740883']},
  {id:'linnmon',kind:'desk',cat:'Desks',shop:'IKEA',color:'#8a7a70',rooms:['office','bedroom'],
    us:['LINNMON / ADILS desk',39.375,23.625,29.125,49.99,US+'p/linnmon-adils-desk-black-brown-s09416368/','linnmon-adils-desk-black-brown__0974302_pe812345'],
    gb:['LINNMON / ADILS table',100,60,74,35,GB+'p/linnmon-adils-table-white-s29932181/','linnmon-adils-table-white__0737165_pe740925']},
  {id:'malm',kind:'bed',cat:'Beds',shop:'IKEA',color:'#c79c69',rooms:['bedroom'],us:['MALM queen bed, 4 drawers',66.125,83.125,39.375,499,US+'p/malm-high-bed-frame-4-storage-boxes-oak-veneer-luroey-s89574429/','malm-high-bed-frame-4-storage-boxes-oak-veneer-luroey__1364758_pe956003']},
  {id:'gullaberg',kind:'bed',cat:'Beds',shop:'IKEA',color:'#a9aaa6',rooms:['bedroom'],gb:['GULLABERG double bed, 4 drawers',146,198,113,319,GB+'p/gullaberg-bed-frame-with-4-storage-boxes-grey-luroey-s39614866/','gullaberg-bed-frame-with-4-storage-boxes-grey-luroey__1488530_pe1003370']},
  {id:'hemnes',kind:'dresser',cat:'Storage',shop:'IKEA',color:'#ece9e2',rooms:['bedroom','hall'],us:['HEMNES 6-drawer dresser',42.5,19.625,51.625,399.99,US+'p/hemnes-6-drawer-dresser-white-stain-00576196/','hemnes-6-drawer-dresser-white-stain__1151315_pe886165']},
  {id:'hauga',kind:'dresser',cat:'Storage',shop:'IKEA',color:'#8f9394',wide:1,rooms:['bedroom','hall'],gb:['HAUGA chest of 6 drawers',138,46,84,199,GB+'p/hauga-chest-of-6-drawers-grey-70581533/','hauga-chest-of-6-drawers-grey__1602282_pe1043372']},
  {id:'billy',kind:'shelf',cat:'Storage',shop:'IKEA',cols:1,rows:6,color:'#f3f1ec',rooms:['living','office','bedroom','hall'],
    us:['BILLY bookcase',31.5,11,79.5,79,US+'p/billy-bookcase-white-20522046/','billy-bookcase-white__1590272_pe1038911'],
    gb:['BILLY bookcase',80,28,202,55,GB+'p/billy-bookcase-white-00263850/','billy-bookcase-white__1590272_pe1038911']},
  {id:'kallax',kind:'shelf',cat:'Storage',shop:'IKEA',cols:2,rows:4,color:'#f3f1ec',rooms:['living','office','bedroom','hall','dining'],
    us:['KALLAX shelf unit',30.125,15.375,57.625,79.99,US+'p/kallax-shelf-unit-white-20631663/','kallax-shelf-unit-white__0644757_pe702939'],
    gb:['KALLAX shelving unit',76.5,39,146.5,49,GB+'p/kallax-shelving-unit-white-80275887/','kallax-shelving-unit-white__0644757_pe702939']},
  {id:'besta',kind:'tv',cat:'Storage',shop:'IKEA',color:'#dccbb0',rooms:['living'],
    us:['BESTÅ TV unit with doors',70.875,16.5,15,225,US+'p/besta-tv-unit-with-doors-white-stained-oak-effect-lappviken-white-stained-oak-effect-s29568054/','besta-tv-unit-with-doors-white-stained-oak-effect-lappviken-white-stained-oak-effect__0719192_pe731910'],
    gb:['BESTÅ TV bench with doors',240,42,38,150,GB+'p/besta-tv-bench-with-doors-white-stained-oak-effect-lappviken-white-stained-oak-effect-s19603581/','besta-tv-bench-with-doors-white-stained-oak-effect-lappviken-white-stained-oak-effect__1420496_pe977300']},
  {id:'lackshelf',kind:'shelf',cat:'Storage',shop:'IKEA',cols:1,rows:6,color:'#f3f1ec',rooms:['living','office','hall','kitchen'],us:['LACK wall shelf unit',11.75,11,74.75,99.99,US+'p/lack-wall-shelf-unit-white-60282186/','lack-wall-shelf-unit-white__0246565_pe385541']}
];
// One flat product for a country, sizes always in inches.
function inMarket(p,m){const v=p[m];if(!v)return null;const k=m==='gb'?1/2.54:1;
  return{...p,name:v[0],w:v[1]*k,d:v[2]*k,h:v[3]*k,price:v[4],cur:m==='gb'?'£':'$',url:v[5],img:v[6]?(m==='gb'?GB:US)+'images/products/'+v[6]+'_s5.jpg':''}}
const catalogFor=m=>RAW.map(p=>inMarket(p,m)).filter(Boolean);
const anyMarket=(id,m)=>{const p=RAW.find(x=>x.id===id);return p&&(inMarket(p,m)||inMarket(p,'us')||inMarket(p,'gb'))};

// Front view of a product, drawn to its true width and height with a tape under it.
function art(p,label){
  const W=p.w,H=p.h,c=p.color,ink='#1d1b17',s=`stroke="${ink}" stroke-opacity=".35" stroke-width=".5"`;
  const r=(x,y,w,h,f=c,q=0,e=s)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${e}/>`;
  const sh=(x,y,w,h,o=.16)=>r(x,y,w,h,`rgba(0,0,0,${o})`,0,''), leg=(x,h,w=1.6)=>r(x,H-h,w,h,'#7a5636',.4);
  let g='';
  if(p.kind==='sofa'){
    const a=W*.09,n=W>80?3:2,cw=(W-2*a)/n;
    g=leg(4,5)+leg(W-5.6,5)+r(a*.6,0,W-a*1.2,H*.7,c,3)+sh(a,H*.45,W-2*a,H*.08);
    for(let i=0;i<n;i++)g+=r(a+i*cw,H*.08,cw,H*.45,c,2.5)+r(a+i*cw,H*.5,cw,H*.2,c,2);
    if(p.tuft)for(let i=1;i<n*4;i++)g+=`<circle cx="${a+(W-2*a)*i/(n*4)}" cy="${H*.28}" r=".7" fill="${ink}" opacity=".45"/>`;
    g+=r(0,H*.24,a,H-5-H*.24,c,2.5)+r(W-a,H*.24,a,H-5-H*.24,c,2.5)+r(a,H*.7,W-2*a,H*.3-5,c,1)+sh(a,H*.7,W-2*a,1.4);
  }
  if(p.kind==='chair')g=`<path d="M1 ${H}V${H*.42}q0-3 4-3h${W-10}q4 0 4 3V${H}" fill="none" stroke="#d3ac78" stroke-width="2.4"/>`+r(4,0,W-8,H*.62,c,5)+r(3,H*.55,W-6,H*.16,c,3)+[.15,.28,.41].map(k=>sh(5,H*k,W-10,.7)).join('')+r(2,H*.88,W-4,1.8,'#d3ac78');
  if(p.kind==='coffee')g=r(0,0,W,2.2)+r(0,2.2,2.2,H-2.2)+r(W-2.2,2.2,2.2,H-2.2)+r(2.2,H*.66,W-4.4,1)+r(W*.3,-2,9,2,'#ffd21f')+r(W*.32,-3.4,8,1.4,'#c8321f');
  if(p.kind==='table')g=r(0,0,W,1.4)+r(4,1.4,W-8,3)+`<path d="M3 1.4h4L5 ${H}H3zM${W-3} 1.4h-4l2 ${H-1.4}h2z" fill="${c}" ${s}/>`+`<path d="M${W*.44} -6h7l-1.4 6h-4.2z" fill="#c8321f"/>`;
  if(p.kind==='desk')g=r(0,0,W,1.5)+r(2,1.5,1.4,H-1.5)+r(W-3.4,1.5,1.4,H-1.5)+r(W*.28,-11,17,10,'#33373b',.6)+r(W*.22,-1,22,1,'#a9adb0');
  if(p.kind==='bed')g=r(0,0,W,H)+r(3,H*.36,W*.42,11,'#fff',4)+r(W-3-W*.42,H*.36,W*.42,11,'#fff',4)+r(1.5,H*.52,W-3,H*.3,'#cfd8dc',3)+r(0,H*.76,W,H*.24)+sh(W/2,H*.78,.5,H*.2)+sh(0,H*.76,W,1);
  if(p.kind==='dresser'){g=r(1,1,W-2,H-5)+r(0,0,W,1.6)+leg(1.2,4,2)+leg(W-3.2,4,2);
    const row=(y,h,n)=>{for(let i=0;i<n;i++){const w=(W-5)/n;g+=r(2.5+i*w+.4,y,w-.8,h)+`<circle cx="${2.5+i*w+w*.5}" cy="${y+h/2}" r=".9" fill="#4a3d31"/>`}};
    if(p.wide){const q=(H-9)/3;[0,1,2].forEach(i=>row(2.8+i*q,q-1,2))}else{row(3,7.5,2);[0,1,2,3].forEach(i=>row(11.5+i*8.7,8,1))}}
  if(p.kind==='shelf'){g=r(0,0,W,H);const t=1,cw=(W-t)/p.cols-t,ch=(H-t)/p.rows-t;
    for(let y=0;y<p.rows;y++)for(let x=0;x<p.cols;x++){const X=t+x*(cw+t),Y=t+y*(ch+t);g+=r(X,Y,cw,ch,'#cfcac0');
      if((x+y)%2===0)for(let i=0;i<Math.min(6,cw/2-1);i++){const bh=ch*(.6+.08*((i*3+y)%4));g+=r(X+.6+i*1.7,Y+ch-bh,1.5,bh,['#c8321f','#2f5d62','#ffd21f','#3f4348','#e9e2d2'][(i+y)%5],0,'')}}}
  if(p.kind==='tv'){g=r(0,0,W,H-2);const n=W>80?4:3;for(let i=0;i<n;i++)g+=r(.6+i*W/n,.8,W/n-1.2,H-3.6);g+=r(3,H-2,2,2,'#555')+r(W-5,H-2,2,2,'#555')+r(W/2-24,-30,48,28,'#22252a',.6)+r(W*.42,-2,W*.16,2,'#33373b')}
  const over={tv:30,desk:11,table:6,coffee:3.4}[p.kind]||0,box=label?Math.max(W*1.5,(H+over+12)*1.45):Math.max(W*1.16,(H+over+12)*1.25),low=label?box*.13:8,top=H+low-box*.8,fs=box*.055;
  let ticks='';for(let i=0;i<=W;i+=W>60?6:3)ticks+=`<path d="M${i} ${H+1.6}v${i%12?1.3:2.6}" stroke="${ink}" stroke-width=".35"/>`;
  return `<svg viewBox="${W/2-box/2} ${top} ${box} ${box*.8}" role="img" aria-label="Drawing of ${p.name.replace(/"/g,'&quot;')}"><rect x="-600" y="-600" width="1300" height="${H+600}" fill="#e9e5da"/><rect x="-600" y="${H}" width="1300" height="600" fill="#c9b28f"/>${g}<rect x="0" y="${H+1.6}" width="${W}" height="3.6" fill="#ffd21f"/>${ticks}${label?`<g font-size="${fs}" font-weight="700" fill="${ink}" font-family="Barlow Semi Condensed,sans-serif"><text x="${W/2}" y="${H+5.2+fs*1.05}" text-anchor="middle">${label(p.w)} wide</text><path d="M${W+fs*.6} 0V${H}M${W+fs*.3} 0h${fs*.6}M${W+fs*.3} ${H}h${fs*.6}" stroke="${ink}" stroke-width="${fs*.09}"/><text x="${W+fs*1.1}" y="${H/2}" dominant-baseline="central">${label(p.h)}</text><text x="${W+fs*1.1}" y="${H/2+fs}" dominant-baseline="central">high</text><text x="${W/2-box/2+fs*.6}" y="${top+fs*1.4}">${label(p.d)} deep</text></g>`:''}</svg>`;
}
