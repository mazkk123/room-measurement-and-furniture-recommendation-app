// Pure maths: no page access, so test.js can check it.
const IN=.0254;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
const area=p=>Math.abs(signed(p)), perim=p=>p.reduce((s,a,i)=>s+dist(a,p[(i+1)%p.length]),0);
const rect=(w,l)=>[[0,0],[w,0],[w,l],[0,l]];
const walls=p=>p.map((a,i)=>{const b=p[(i+1)%p.length];return{i,a,b,len:dist(a,b),ang:Math.atan2(b[1]-a[1],b[0]-a[0])}});
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function crosses(p){ // true if the outline crosses itself
  const n=p.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;
    const a=p[i],b=p[i+1],c=p[j],d=p[(j+1)%n];if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return true}return false}
// Turn scanned corners into a tidy plan: longest wall level, origin top left, consistent winding.
function tidy(p){
  p=p.map(q=>[...q]);if(signed(p)<0)p.reverse();
  const a=-walls(p).sort((x,y)=>y.len-x.len)[0].ang;p=p.map(([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]);
  if(p.length===4){const w=walls(p),sq=w.every((s,i)=>{let d=Math.abs(w[(i+1)%4].ang-s.ang)%Math.PI;return Math.abs(d-Math.PI/2)<.26});
    if(sq){const flat=Math.abs(Math.cos(w[0].ang))>.7,A=(w[0].len+w[2].len)/2,B=(w[1].len+w[3].len)/2;return flat?rect(A,B):rect(B,A)}}
  const mx=Math.min(...p.map(q=>q[0])),my=Math.min(...p.map(q=>q[1]));return p.map(([x,y])=>[x-mx,y-my]);
}
// Footprint corners of an item centred on x,y. Local v points into the room; front adds space on that side.
function foot(x,y,ang,w,d,front=0,side=0){const c=Math.cos(ang),s=Math.sin(ang);
  return[[-w/2-side,-d/2],[w/2+side,-d/2],[w/2+side,d/2+front],[-w/2-side,d/2+front]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c])}
function inside(q,p){let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[c,d]=p[j];if((b>q[1])!==(d>q[1])&&q[0]<(c-a)*(q[1]-b)/(d-b)+a)r=!r}return r}
function polyIn(f,p){const cx=(f[0][0]+f[2][0])/2,cy=(f[0][1]+f[2][1])/2,g=f.map(([x,y])=>[x+(cx-x)*.004,y+(cy-y)*.004]);
  return g.every(q=>inside(q,p))&&!g.some((a,i)=>p.some((c,j)=>{const b=g[(i+1)%4],d=p[(j+1)%p.length];return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0}))}
function overlap(a,b){return![a,b].some(P=>P.some((p,i)=>{const q=P[(i+1)%P.length],n=[q[1]-p[1],p[0]-q[0]],f=S=>S.map(v=>v[0]*n[0]+v[1]*n[1]),A=f(a),B=f(b),e=1e-3;
  return Math.max(...A)<=Math.min(...B)+e||Math.max(...B)<=Math.min(...A)+e}))}
// Doors and windows: wall index, t = centre along that wall, w wide. Local v points into the room.
const onWall=(r,o,u,v)=>{const w=walls(r.pts)[o.wall],c=Math.cos(w.ang),s=Math.sin(w.ang),k=o.t+u;return[w.a[0]+k*c-v*s,w.a[1]+k*s+v*c]};
const openEnds=(r,o)=>[onWall(r,o,-o.w/2,0),onWall(r,o,o.w/2,0)];
// Floor a door needs: the quarter circle it sweeps, or a step's depth when it opens out or slides. For a window, the strip in front.
function openZone(r,o){
  if(o.type==='door'&&o.swing==='in'){const s=o.hinge==='right'?1:-1,q=[onWall(r,o,s*o.w/2,0)];for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;q.push(onWall(r,o,s*(o.w/2-o.w*Math.cos(a)),o.w*Math.sin(a)))}return q}
  const d=o.type==='door'?.6:.3;return[onWall(r,o,-o.w/2,0),onWall(r,o,o.w/2,0),onWall(r,o,o.w/2,d),onWall(r,o,-o.w/2,d)]}
const blocks=(r,f,h)=>(r.openings||[]).filter(o=>(o.type==='door'||h>o.sill+.05)&&overlap(f,openZone(r,o)));
const clashes=(r,o)=>(r.openings||[]).some(q=>q!==o&&q.id!==o.id&&q.wall===o.wall&&Math.abs(q.t-o.t)<(q.w+o.w)/2-1e-6);
// Nearest wall long enough for the opening, and where along it.
function snapWall(r,x,y,w){let m=null;for(const s of walls(r.pts)){if(s.len<w)continue;const c=Math.cos(s.ang),n=Math.sin(s.ang),t=Math.max(w/2,Math.min(s.len-w/2,(x-s.a[0])*c+(y-s.a[1])*n)),d=Math.hypot(x-s.a[0]-t*c,y-s.a[1]-t*n);if(!m||d<m.d)m={wall:s.i,t,d}}return m}
// What is wrong with a piece where it stands.
function problems(r,o,h){const f=foot(o.x,o.y,o.a,o.w,o.d),z=[];if(!polyIn(f,r.pts))z.push('wall');if((r.placed||[]).some(q=>q!==o&&q.id!==o.id&&overlap(f,foot(q.x,q.y,q.a,q.w,q.d))))z.push('piece');for(const b of blocks(r,f,h))if(!z.includes(b.type))z.push(b.type);return z}
const size=p=>({w:p.w*IN,d:p.d*IN,h:p.h*IN,clear:(p.clear??30)*IN});
// Look for a real position: roomy keeps walking space, tight only needs the footprint.
function findSpot(room,p){
  const z=size(p);if(room.h&&z.h>room.h)return{level:'no',why:'taller than the ceiling'};
  const taken=(room.placed||[]).map(o=>foot(o.x,o.y,o.a,o.w,o.d));
  let glass=true;const free=(x,y,a,f,s)=>{if(blocks(room,foot(x,y,a,z.w,z.d),z.h).some(b=>glass||b.type==='door'))return false;const q=foot(x,y,a,z.w,z.d+(p.mid?2*f:0),p.mid?0:f,s);return polyIn(q,room.pts)&&!taken.some(t=>overlap(q,t))};
  const ws=walls(room.pts).sort((a,b)=>b.len-a.len);
  for(const[level,g]of[['roomy',1],['roomy',0],['tight',0]]){glass=!!g;const f=level==='roomy'?z.clear:0;
    if(p.mid){const xs=room.pts.map(q=>q[0]),ys=room.pts.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),c=[(x0+x1)/2,(y0+y1)/2],o=[];
      for(let i=1;i<16;i++)for(let j=1;j<16;j++)o.push([x0+(x1-x0)*i/16,y0+(y1-y0)*j/16]);o.sort((a,b)=>dist(a,c)-dist(b,c));
      for(const[x,y]of o)for(const a of[ws[0].ang,ws[0].ang+Math.PI/2])if(free(x,y,a,f,f))return{level,x,y,a};}
    else for(const w of ws){if(w.len<z.w)continue;const n=Math.max(1,Math.ceil((w.len-z.w)/.1)),ts=[...Array(n+1).keys()].sort((a,b)=>Math.abs(a-n/2)-Math.abs(b-n/2)),c=Math.cos(w.ang),s=Math.sin(w.ang);
      for(const t of ts){const u=z.w/2+(w.len-z.w)*t/n,v=z.d/2+.01,x=w.a[0]+u*c-v*s,y=w.a[1]+u*s+v*c;if(free(x,y,w.ang,f,0))return{level,x,y,a:w.ang,spare:w.len-z.w}}}}
  return{level:'no',why:ws[0].len<z.w&&!p.mid?'wider than your longest wall':'no free spot this size'};
}
// Distance on the plan from x,y along the unit direction dx,dy to the nearest wall or piece (skip leaves one out).
function rayPlan(r,x,y,dx,dy,wallsOnly,skip){let best=Infinity;const seg=(a,b)=>{const ex=b[0]-a[0],ey=b[1]-a[1],k=dx*ey-dy*ex;if(Math.abs(k)<1e-9)return;const t=((a[0]-x)*ey-(a[1]-y)*ex)/k,u=((a[0]-x)*dy-(a[1]-y)*dx)/k;if(t>-1e-6&&t<best&&u>=-1e-6&&u<=1+1e-6)best=Math.max(0,t)},ring=p=>p.forEach((a,i)=>seg(a,p[(i+1)%p.length]));
  ring(r.pts);if(!wallsOnly)for(const o of r.placed||[])if(o!==skip)ring(foot(o.x,o.y,o.a,o.w,o.d));return best}
// Clear distance on each of a piece's four sides, measured where it is tightest.
function gaps(r,o){const c=Math.cos(o.a),s=Math.sin(o.a);return[[1,0],[-1,0],[0,1],[0,-1]].map(([p,q])=>{const dx=p*c-q*s,dy=p*s+q*c;let m={v:Infinity};
  for(let i=0;i<=16;i++){const k=i===8?0:(i/8-1)*.499,u=p?p*o.w/2:k*o.w,v=q?q*o.d/2:k*o.d,x=o.x+u*c-v*s,y=o.y+u*s+v*c,t=rayPlan(r,x,y,dx,dy,0,o);if(t<m.v-1e-6||(i===8&&t<m.v+1e-6))m={v:t,a:[x,y],b:[x+dx*t,y+dy*t]}}return m}).filter(m=>isFinite(m.v))}
// Phone attitude (degrees, W3C order) to camera axes in world space: r right, u up, d forward. z is up.
function pose(al,be,ga){const k=Math.PI/180,A=al*k,B=be*k,G=ga*k,ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B),cg=Math.cos(G),sg=Math.sin(G);
  return{r:[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],u:[-sa*cb,ca*cb,sb],d:[-(ca*sg+sa*sb*cg),-(sa*sg-ca*sb*cg),-cb*cg]}}
function look(yaw,pitch){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);return{r:[cy,-sy,0],u:[-sp*sy,-sp*cy,cp],d:[cp*sy,cp*cy,sp]}}
// Where the camera axis meets the floor, h metres below the lens. null when aimed too high to trust.
function floorHit(d,h){if(d[2]>-.09)return null;const t=h/-d[2],x=d[0]*t,y=d[1]*t,D=Math.hypot(x,y);return{x,y,D,err:(h*h+D*D)/h*Math.PI/180}}
const heightAt=(d,h,D)=>h+D*d[2]/Math.hypot(d[0],d[1]);
// Flat-surface photo mapping: four image points of a w by h rectangle give real positions on that surface.
function homography(q,w,h){const to=[[0,0],[w,0],[w,h],[0,h]],M=[];
  q.forEach(([x,y],i)=>{const[X,Y]=to[i];M.push([x,y,1,0,0,0,-X*x,-X*y,X],[0,0,0,x,y,1,-Y*x,-Y*y,Y])});
  for(let c=0;c<8;c++){let m=c;for(let r=c;r<8;r++)if(Math.abs(M[r][c])>Math.abs(M[m][c]))m=r;if(Math.abs(M[m][c])<1e-12)return null;[M[c],M[m]]=[M[m],M[c]];
    for(let r=0;r<8;r++)if(r!==c){const f=M[r][c]/M[c][c];for(let k=c;k<9;k++)M[r][k]-=f*M[c][k]}}
  const v=M.map((r,i)=>r[8]/r[i]);return([x,y])=>{const k=v[6]*x+v[7]*y+1;return k>1e-6?[(v[0]*x+v[1]*y+v[2])/k,(v[3]*x+v[4]*y+v[5])/k]:null}}
if(typeof module!=='undefined')module.exports={IN,dist,signed,area,rect,walls,crosses,tidy,foot,polyIn,overlap,findSpot,openZone,openEnds,blocks,clashes,snapWall,problems,rayPlan,gaps,pose,look,floorHit,heightAt,homography};
