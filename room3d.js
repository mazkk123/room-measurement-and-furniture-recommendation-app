// 3D room: the saved plan with furniture at true size. Overview orbits, Walk is a camera at eye height.
// Plan x,y becomes 3D x,z; height is y. Three.js loads only when the view is first opened.
const Room3D=(()=>{
  let T,ren,scene,cam,cv,ov,cx,raf=0,open=false,dirty=true,mode='over',tape=false,pend=null,tapes=[],R=null,H=2.4,items={},solid=[],eye=1.6,read={};
  let orb={yaw:.6,pit:.85,r:8},wk={x:0,y:0,yaw:0,pit:-.12,go:null},keys={},stick=[0,0],last=0,ptr=new Map(),drag=null;
  const el=id=>document.getElementById(id),tick=()=>dirty=true;
  const load=()=>window.THREE?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/three.min.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
  const mat=(c,o)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.85,...o});
  const shade=(c,k)=>new T.Color(c).multiplyScalar(k);

  /* ---- furniture, built inside its exact w x h x d. Back is at -d/2, front at +d/2. ---- */
  function model(p,w,d){
    const g=new T.Group(),h=p.h*IN,c=p.color,m=mat(c),dk=mat(shade(c,.72)),wood=mat('#a87b4f'),wh=mat('#f6f4ee');
    const put=(o,x,y,z)=>{o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
    const box=(W,Hh,D,x,y,z,M=m)=>put(new T.Mesh(new T.BoxGeometry(W,Hh,D),M),x,y+Hh/2,z);
    const soft=(W,Hh,D,x,y,z,M=m,r=.05)=>{r=Math.min(r,W/3,Hh/3,D/3);const s=new T.Shape(),a=W/2-r,b=Hh/2-r;s.moveTo(-a,-b-0);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const e=new T.ExtrudeGeometry(s,{depth:D-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4});e.translate(0,0,-(D-2*r)/2);return put(new T.Mesh(e,M),x,y+Hh/2,z)};
    const leg=(x,z,hh,r=.02,M=wood)=>put(new T.Mesh(new T.CylinderGeometry(r,r*.7,hh,10),M),x,hh/2,z),four=(i,j,hh,r,M)=>[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>leg(a*(w/2-i),b*(d/2-j),hh,r,M));
    if(p.kind==='sofa'){const a=Math.min(.2,w*.1),b=d*.24,n=w>2?3:2,cw=(w-2*a)/n,sh=.44;four(.08,.08,.1);soft(w-.02,.2,d-.02,0,.1,0,dk);soft(w-2*a+.02,h-.12,b*.7,0,.12,-d/2+b*.35);soft(a,.5,d,-w/2+a/2,.12,0);soft(a,.5,d,w/2-a/2,.12,0);
      for(let i=0;i<n;i++){const x=-w/2+a+cw*(i+.5);soft(cw-.01,.17,d-b*.7,x,sh-.17,b*.35);soft(cw-.02,h-sh-.02,b*.55,x,sh,-d/2+b*.9)}}
    else if(p.kind==='chair'){for(const s of[-1,1]){const x=s*(w/2-.03),q=[[d/2-.03,.03],[-d/2+.2,.03],[-d/2+.12,.12],[d*.1,h*.5],[d/2-.08,h*.52],[d/2-.03,h*.42],[d/2-.05,.04]].map(([z,y])=>new T.Vector3(x,y,z));put(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q),40,.022,8),mat('#d3ac78')),0,0,0)}
      const seat=soft(w-.12,.1,d*.62,0,h*.36,d*.1);seat.rotation.x=-.16;const bk=soft(w-.12,h*.66,.1,0,h*.345,-d*.29);bk.rotation.x=-.27}
    else if(p.kind==='bed'){const f=Math.min(.38,h*.36);box(w,h,.05,0,0,-d/2+.025);box(w,f,.04,0,0,d/2-.02);for(const s of[-1,1]){box(.04,f,d-.09,s*(w/2-.02),0,0);for(const k of[-1,1])box(.012,f*.7,d*.42,s*(w/2-.004),f*.12,k*d*.225,dk)}
      soft(w-.1,.24,d-.12,0,f-.08,0,wh);soft(w-.06,.1,d*.66,0,f+.1,d*.14,mat('#b9cbd2'));for(const s of[-1,1])soft(w*.4,.13,.42,s*w*.225,f+.14,-d/2+.32,wh,.06)}
    else if(p.kind==='table'){box(w,.025,d,0,h-.025,0);box(w-.2,.06,d-.16,0,h-.085,0,dk);four(.06,.06,h-.025,.03,m)}
    else if(p.kind==='coffee'){box(w,.05,d,0,h-.05,0);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>box(.05,h-.05,.05,a*(w/2-.025),0,b*(d/2-.025)));box(w-.1,.02,d-.1,0,h*.3,0)}
    else if(p.kind==='desk'){box(w,.035,d,0,h-.035,0);four(.06,.06,h-.035,.02,mat('#77736c'))}
    else if(p.kind==='dresser'){box(w-.02,h-.1,d-.04,0,.08,-.01);box(w,.025,d,0,h-.025,0);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>box(.05,.08,.05,a*(w/2-.03),0,b*(d/2-.04),dk));
      const row=(y,hh,n)=>{for(let i=0;i<n;i++){const W=(w-.06)/n,x=-w/2+.03+W*(i+.5);box(W-.012,hh-.012,.015,x,y,d/2-.022,mat(shade(c,.9)));put(new T.Mesh(new T.SphereGeometry(.014,10,8),mat('#4a3d31')),x,y+hh/2,d/2-.014)}},S=h-.13;
      if(p.wide)for(let i=0;i<3;i++)row(.09+i*S/3,S/3,2);else{for(let i=0;i<4;i++)row(.09+i*S*.21,S*.21,1);row(.09+S*.84,S*.16,2)}}
    else if(p.kind==='shelf'){const t=.02,C=p.cols||1,N=p.rows||5;box(w,h,.008,0,0,-d/2+.004,dk);for(let i=0;i<=C;i++)box(t,h,d,-w/2+t/2+i*(w-t)/C,0,0);for(let j=0;j<=N;j++)box(w,t,d-.004,0,j*(h-t)/N,0)}
    else if(p.kind==='tv'){const n=w>2?4:3;box(w,h-.04,d-.02,0,.04,-.01);for(let i=0;i<n;i++)box(w/n-.008,h-.05,.018,-w/2+w/n*(i+.5),.045,d/2-.01,mat(shade(c,.93)));four(.08,.06,.04,.02,mat('#555'))}
    else box(w,h,d,0,0,0);
    return g}

  function wood(){const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');for(let i=0;i<8;i++){for(let j=0;j<2;j++){q.fillStyle=['#c69c6d','#bd9262','#cda577','#b88c5c'][(i*3+j*2)%4];q.fillRect(i*64,(j*256+i*96)%512,64,256);q.fillRect(i*64,(j*256+i*96)%512-512,64,256)}q.fillStyle='#0002';q.fillRect(i*64,0,2,512);q.fillRect(i*64,(i*96)%512,64,2);q.fillRect(i*64,(256+i*96)%512,64,2)}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/1.2,1/1.2);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t}
  let extras=[]; // door and window parts, hidden while their wall is seen from behind
  function opening(w,o,top){const g=new T.Group(),h=top-o.sill,white=mat('#fbfaf6'),W=o.w,bx=(a,b,c,x,y,z,m=white,p=g)=>{const q=new T.Mesh(new T.BoxGeometry(a,b,c),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;p.add(q);return q},[x,z]=onWall(R,o,0,0),t=.06;
    g.position.set(x,o.sill,z);g.rotation.y=-w.ang;g.userData={n:o.type,nx:-Math.sin(w.ang),nz:Math.cos(w.ang),x,z};
    bx(t,h+t,.03,-W/2-t/2,(h+t)/2,.012);bx(t,h+t,.03,W/2+t/2,(h+t)/2,.012);bx(W+2*t,t,.03,0,h+t/2,.012);for(const s of[-1,1])bx(.01,h,.12,s*(W/2-.005),h/2,-.055);bx(W,.01,.12,0,h-.005,-.055);
    const back=(c,z)=>{const q=new T.Mesh(new T.PlaneGeometry(W,h),new T.MeshBasicMaterial({color:new T.Color(c).convertSRGBToLinear()}));q.position.set(0,h/2,z);g.add(q)};
    if(o.type==='window'){back('#a9d6ea',-.1);bx(W+2*t+.04,.03,.12,0,-.015,.045);for(const s of[-1,1]){bx(.045,h,.04,s*(W/2-.03),h/2,-.05);bx(W,.045,.04,0,s<0?.025:h-.03,-.05)}for(let i=1,n=Math.max(1,Math.round(W/.65));i<n;i++)bx(.045,h,.04,-W/2+W*i/n,h/2,-.05)}
    else{back('#8f8676',-.11);if(o.swing!=='slide'){const s=o.hinge==='right'?1:-1,p=new T.Group();p.position.set(s*(W/2-.01),0,o.swing==='in'?.02:-.06);const L=W-.02,leaf=mat('#efe9dc'),inset=mat('#e0d8c6');bx(L,h-.015,.038,-s*L/2,h/2,0,leaf,p);
        for(const f of[-1,1]){for(const[b,y]of[[.36,.27],[.42,.72]])bx(L*.7,h*b,.004,-s*L/2,h*y,f*.02,inset,p);bx(.11,.018,.018,-s*(L-.1),h*.49,f*.045,mat('#55504a'),p)}if(o.swing==='in')p.rotation.y=s*1.35;g.add(p)}
      const q=openZone(R,o),sh=new T.ShapeGeometry(new T.Shape(q.map(v=>new T.Vector2(...v))));sh.rotateX(Math.PI/2);const arc=new T.Mesh(sh,new T.MeshBasicMaterial({color:'#1d1b17',transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));arc.position.y=.006;arc.userData={n:'floor',arc:o};scene.add(arc);extras.push(arc)}
    scene.add(g);extras.push(g);solid.push(g)}
  function build(){extras=[];
    scene?.traverse(o=>{o.geometry?.dispose();[].concat(o.material||[]).forEach(m=>{m.map?.dispose();m.dispose()})});
    scene=new T.Scene();solid=[];items={};H=R.h||2.4;const xs=R.pts.map(p=>p[0]),ys=R.pts.map(p=>p[1]),W=Math.max(...xs),L=Math.max(...ys);
    scene.add(new T.HemisphereLight('#ffffff','#c9b79c',.95));const sun=new T.DirectionalLight('#fff3dc',.75);sun.position.set(W/2+W*.45,H+5,L/2+L*.6);sun.target.position.set(W/2,0,L/2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const s=Math.max(W,L)*.8+1;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:.5,far:20});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
    const sh=new T.Shape(R.pts.map(p=>new T.Vector2(...p))),flat=(y,m,n)=>{const g=new T.ShapeGeometry(sh);g.rotateX(Math.PI/2);const o=new T.Mesh(g,m);o.position.y=y;o.userData.n=n;o.receiveShadow=true;scene.add(o);solid.push(o)};
    flat(0,mat('#fff',{map:wood(),side:T.DoubleSide}),'floor');flat(H,mat('#fbf9f3',{emissive:'#fbf9f3',emissiveIntensity:.25}),'ceiling');
    for(const w of walls(R.pts)){const mine=(R.openings||[]).filter(o=>o.wall===w.i),add=(hh,y,off,m,n)=>{const o=new T.Mesh(new T.PlaneGeometry(w.len,hh),m);o.position.set((w.a[0]+w.b[0])/2-Math.sin(w.ang)*off,y+hh/2,(w.a[1]+w.b[1])/2+Math.cos(w.ang)*off);o.rotation.y=-w.ang;o.receiveShadow=true;o.userData.n=n;scene.add(o);return o};
      const wm=add(H,0,0,mat('#dfe5dc',{emissive:'#dfe5dc',emissiveIntensity:.12}),'wall '+(w.i+1));solid.push(wm);
      if(!mine.length){add(.09,0,.006,mat('#fff'),'');continue}
      const X=o=>o.t-w.len/2,out=new T.Shape(),Y=y=>y-H/2,top=o=>Math.min(H-.03,o.sill+o.h);out.moveTo(-w.len/2,Y(0)); // cut the openings out of the wall
      for(const o of mine.filter(o=>o.type==='door').sort((a,b)=>a.t-b.t)){out.lineTo(X(o)-o.w/2,Y(0));out.lineTo(X(o)-o.w/2,Y(top(o)));out.lineTo(X(o)+o.w/2,Y(top(o)));out.lineTo(X(o)+o.w/2,Y(0))}
      out.lineTo(w.len/2,Y(0));out.lineTo(w.len/2,Y(H));out.lineTo(-w.len/2,Y(H));out.closePath();
      for(const o of mine.filter(o=>o.type==='window')){const h=new T.Path(),a=X(o)-o.w/2+.002,b=X(o)+o.w/2-.002,c=Y(Math.max(.01,o.sill)),d=Y(top(o));h.moveTo(a,c);h.lineTo(a,d);h.lineTo(b,d);h.lineTo(b,c);h.closePath();out.holes.push(h)}
      wm.geometry.dispose();wm.geometry=new T.ShapeGeometry(out);mine.forEach(o=>opening(w,o,top(o)))}
    for(const o of R.placed||[]){const p=prod(o.pid);if(!p)continue;const g=model(p,o.w,o.d);g.userData={id:o.id,n:p.name};scene.add(g);items[o.id]=g;solid.push(g)}
    pose3();tick()}
  const why=o=>problems(R,o,(prod(o.pid)?.h||0)*IN),bad=o=>why(o).some(x=>x!=='window');
  function pose3(){for(const o of R.placed||[]){const g=items[o.id];if(!g)continue;g.position.set(o.x,0,o.y);g.rotation.y=-o.a;const b=bad(o);if(g.userData.b!==b){g.userData.b=b;g.traverse(m=>{if(m.material){m.material.emissive.set(b?'#c8321f':'#000');m.material.emissiveIntensity=b?.55:0}})}}
    for(const a of extras)if(a.userData.arc){const o=a.userData.arc,hit=(R.placed||[]).some(p=>overlap(foot(p.x,p.y,p.a,p.w,p.d),openZone(R,o)));a.material.color.set(hit?'#c8321f':'#1d1b17');a.material.opacity=hit?.5:.16}tick()}

  /* ---- cameras ---- */
  const mid=()=>{const xs=R.pts.map(p=>p[0]),ys=R.pts.map(p=>p[1]);return[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2,Math.hypot(Math.max(...xs),Math.max(...ys))]};
  const free=(x,y)=>inside([x,y],R.pts)&&rays(R,x,y,8).every(v=>v>.2)&&!(R.placed||[]).some(o=>inside([x,y],foot(o.x,o.y,o.a,o.w+.3,o.d+.3)));
  function rays(r,x,y,n){const q=[];for(let i=0;i<n;i++)q.push(rayPlan(r,x,y,Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n),1));return q}
  function step(dt){const f=(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0)-stick[1],s=(keys.d?1:0)-(keys.a?1:0)+stick[0],t=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
    if(t){wk.yaw+=t*1.6*dt;tick()}let vx=0,vy=0;const dx=Math.sin(wk.yaw),dy=-Math.cos(wk.yaw);
    if(f||s){wk.go=null;vx=(dx*f-dy*s)*1.4;vy=(dy*f+dx*s)*1.4}else if(wk.go){const a=wk.go[0]-wk.x,b=wk.go[1]-wk.y,D=Math.hypot(a,b);if(D<.04)wk.go=null;else{const v=Math.min(1.8,D*4);vx=a/D*v;vy=b/D*v}}
    if(!vx&&!vy)return;const stuck=!free(wk.x,wk.y),nx=wk.x+vx*dt,ny=wk.y+vy*dt,ok=(x,y)=>stuck?inside([x,y],R.pts):free(x,y);if(ok(nx,ny)){wk.x=nx;wk.y=ny}else if(ok(nx,wk.y))wk.x=nx;else if(ok(wk.x,ny))wk.y=ny;else wk.go=null;tick()}
  function aimCam(){const w=cv.clientWidth,h=cv.clientHeight,a=w/h;cam.aspect=a;
    if(mode==='walk'){cam.fov=a<1?78:60;cam.position.set(wk.x,Math.min(eye,H-.1),wk.y);cam.rotation.set(wk.pit,-wk.yaw,0,'YXZ')}
    else{cam.fov=45;const[x,z]=mid();const y=H*.2,cp=Math.cos(orb.pit);cam.position.set(x+orb.r*cp*Math.sin(orb.yaw),y+orb.r*Math.sin(orb.pit),z+orb.r*cp*Math.cos(orb.yaw));cam.lookAt(x,y-H*(a<1?.35:.45),z)}
    for(const g of extras)if(g.userData.nx!==undefined)g.visible=(cam.position.x-g.userData.x)*g.userData.nx+(cam.position.z-g.userData.z)*g.userData.nz>0;
    cam.updateProjectionMatrix();cam.updateMatrixWorld()}
  const fit=()=>{const a=cv.clientWidth/cv.clientHeight,half=Math.atan(Math.tan(22.5*Math.PI/180)*Math.min(1,a));orb.r=Math.max(3,mid()[2]/2/Math.sin(half)*(a<1?1.06:1.22))};

  /* ---- what is under a screen point ---- */
  function hit(px,py){const r=new T.Raycaster();r.setFromCamera({x:px/cv.clientWidth*2-1,y:1-py/cv.clientHeight*2},cam);for(const h of r.intersectObjects(solid.filter(o=>o.visible),true)){let o=h.object;while(o.parent&&!o.userData.n)o=o.parent;return{d:h.distance,p:h.point,id:o.userData.id,n:o.userData.n}}return null}
  function floorAt(px,py){const r=new T.Raycaster();r.setFromCamera({x:px/cv.clientWidth*2-1,y:1-py/cv.clientHeight*2},cam);const v=new T.Vector3;return r.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v)?[v.x,v.z]:null}

  /* ---- live measurements, drawn over the picture ---- */
  function line(a,b,txt,col='#ffd21f'){const A=new T.Vector3(...a).applyMatrix4(cam.matrixWorldInverse),B=new T.Vector3(...b).applyMatrix4(cam.matrixWorldInverse),n=-.08;if(A.z>n&&B.z>n)return;
    if(A.z>n)A.lerp(B,(A.z-n)/(A.z-B.z));if(B.z>n)B.lerp(A,(B.z-n)/(B.z-A.z));const S=v=>{v.applyMatrix4(cam.projectionMatrix);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]},p=S(A),q=S(B);
    for(const[c,l]of[['#1d1b17',6],[col,3]]){cx.strokeStyle=c;cx.lineWidth=l;cx.beginPath();cx.moveTo(...p);cx.lineTo(...q);cx.stroke()}
    if(txt){const L=Math.hypot(p[0]-q[0],p[1]-q[1]);if(L>8)labels.push([(p[0]+q[0])/2,(p[1]+q[1])/2,txt,col])}}
  let labels=[];
  function pills(){const done=[];cx.font='600 14px Barlow,sans-serif';cx.textAlign='center';for(let[x,y,t,c]of labels){const w=cx.measureText(t).width+12;for(let k=0;k<6&&done.some(b=>Math.abs(b[0]-x)<(b[2]+w)/2+2&&Math.abs(b[1]-y)<25);k++)y+=26;done.push([x,y,w]);cx.fillStyle=c==='#ffd21f'?'#ffd21f':'#1d1b17';cx.fillRect(x-w/2,y-12,w,24);cx.fillStyle=c==='#ffd21f'?'#1d1b17':'#fff';cx.fillText(t,x,y+5)}labels=[]}
  function overlay(){const w=cv.clientWidth,h=cv.clientHeight,d=devicePixelRatio||1;if(ov.width!==Math.round(w*d)||ov.height!==Math.round(h*d)){ov.width=Math.round(w*d);ov.height=Math.round(h*d)}cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,w,h);read={};
    const o=(R.placed||[]).find(x=>x.id===sel),p=o&&prod(o.pid);
    if(p){const hh=p.h*IN,f=foot(o.x,o.y,o.a,o.w,o.d),P=(i,y)=>[f[i][0],y,f[i][1]];
      read.gaps=gaps(R,o);for(const g of read.gaps)if(g.v>.02)line([g.a[0],.02,g.a[1]],[g.b[0],.02,g.b[1]],fmt(g.v));
      line(P(3,hh),P(2,hh),fmt(o.w)+' wide','#fff');line(P(2,hh),P(1,hh),fmt(o.d)+' deep','#fff');line(P(2,.01),P(2,hh),fmt(hh)+' high','#fff')}
    else if(mode==='over'&&!tapes.length&&!pend)for(const s of walls(R.pts)){const nx=-Math.sin(s.ang),nz=Math.cos(s.ang);if((cam.position.x-s.a[0])*nx+(cam.position.z-s.a[1])*nz>0)line([s.a[0]+nx*.03,H,s.a[1]+nz*.03],[s.b[0]+nx*.03,H,s.b[1]+nz*.03],fmt(s.len))}
    for(const[a,b]of tapes)line(a,b,fmt(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])));
    const X=w/2,Y=h/2;let main='',sub='';
    if(mode==='walk'){const t=hit(X,Y);if(t){read.ahead=t.d;main=fmt(t.d);sub='to '+(t.id?t.n:'the '+t.n.split(' ')[0])}
      const c=Math.cos(wk.yaw),s=Math.sin(wk.yaw);read.pass=rayPlan(R,wk.x,wk.y,c,s)+rayPlan(R,wk.x,wk.y,-c,-s);sub+=(sub?'. ':'')+`Clear width here ${fmt(read.pass)}`;
      for(const[c,l]of[['#1d1b17',5],['#ffd21f',2.5]]){cx.strokeStyle=c;cx.lineWidth=l;cx.beginPath();cx.moveTo(X-12,Y);cx.lineTo(X+12,Y);cx.moveTo(X,Y-12);cx.lineTo(X,Y+12);cx.stroke()}
      mini()}
    else if(p){const g=Math.min(...read.gaps.filter(g=>g.v>.02).map(g=>g.v));main=bad(o)?'Does not fit':isFinite(g)?fmt(g):fmt(o.w);const y=why(o);sub=y.includes('door')?'Blocks a door':bad(o)?'Overlaps something or leaves the room':(isFinite(g)?'tightest gap around it':'')+(y.includes('window')?'. Covers part of a window':'')}
    else{main=fmtA(area(R.pts));sub=R.h?`Ceiling ${fmt(R.h)}`:`Ceiling not set, drawn at ${fmt(H)}`}
    if(tape){const T=tapes[tapes.length-1];if(pend){line(pend,pend.map((v,i)=>i===1?v+.001:v));const v=new T3(...pend).project(cam);cx.beginPath();cx.arc((v.x+1)/2*w,(1-v.y)/2*h,8,0,7);cx.fillStyle='#fff';cx.fill();cx.lineWidth=4;cx.strokeStyle='#c8321f';cx.stroke();main='Point 1';sub='Tap the second point'}else if(T){main=fmt(Math.hypot(T[0][0]-T[1][0],T[0][1]-T[1][1],T[0][2]-T[1][2]));sub='between your two points'}}
    pills();el('d3read').textContent=main;el('d3sub').textContent=sub}
  const T3=function(...a){return new T.Vector3(...a)};
  function mini(){const B=112,x0=cv.clientWidth-B-14,y0=el('d3x').getBoundingClientRect().bottom+12,m=mid(),mx=Math.max(...R.pts.map(p=>p[0])),my=Math.max(...R.pts.map(p=>p[1])),k=(B-20)/Math.max(mx,my),at=([x,y])=>[x0+B/2+(x-m[0])*k,y0+B/2+(y-m[1])*k],poly=(q,f,s)=>{cx.beginPath();q.map(at).forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();if(f){cx.fillStyle=f;cx.fill()}if(s){cx.strokeStyle=s;cx.lineWidth=3;cx.stroke()}};
    cx.fillStyle='#ffd21f';cx.fillRect(x0,y0,B,B);poly(R.pts,'#fffdf4','#1d1b17');for(const o of R.placed||[])poly(foot(o.x,o.y,o.a,o.w,o.d),bad(o)?'#c8321f':'#2f5d62');
    const[a,b]=at([wk.x,wk.y]),v=cam.fov*cam.aspect*Math.PI/360;cx.beginPath();cx.moveTo(a,b);cx.arc(a,b,30,wk.yaw-Math.PI/2-v,wk.yaw-Math.PI/2+v);cx.closePath();cx.fillStyle='#c8321f55';cx.fill();cx.beginPath();cx.arc(a,b,5,0,7);cx.fillStyle='#c8321f';cx.fill()}

  function ui(){const o=(R.placed||[]).find(x=>x.id===sel);el('d3over').setAttribute('aria-pressed',mode==='over');el('d3walk').setAttribute('aria-pressed',mode==='walk');el('d3tape').setAttribute('aria-pressed',tape);
    el('d3stick').hidden=mode!=='walk';el('d3eye').hidden=mode!=='walk';el('d3eye').textContent=(eye>1.3?'Standing ':'Sitting ')+fmt(eye);el('d3sel').hidden=!o||tape;el('d3stick').classList.toggle('up',!!o&&!tape);el('d3clear').hidden=!tapes.length&&!pend;el('d3undo').hidden=!past.some(q=>q[0]===R.id);
    el('d3hint').textContent=tape?'Tap two points on any wall, floor or piece.':o?`${prod(o.pid)?.name}. Drag to move it. Yellow is the space around it, black is its size.`:mode==='walk'?'Drag to look. Use the pad, or tap the floor to walk there. Tap a piece to select it.':(R.placed?.length?'Drag to turn, pinch to zoom. Tap a piece to select it.':'This room is empty. Tap Add to furnish it.');tick()}
  function setMode(m){mode=m;stick=[0,0];wk.go=null;scene.background=new T.Color(m==='walk'?'#dfe5dc':'#ffd21f');ui()}
  function spawn(){const[cx0,cy0]=mid(),xs=R.pts.map(p=>p[0]),ys=R.pts.map(p=>p[1]);let best=null;for(let i=1;i<16;i++)for(let j=1;j<16;j++){const x=Math.max(...xs)*i/16,y=Math.max(...ys)*j/16;if(!free(x,y))continue;const s=(R.placed||[]).reduce((t,o)=>t+Math.min(3.2,dist([x,y],[o.x,o.y])),0)+dist([x,y],[cx0,cy0])*.5;if(!best||s>best[2])best=[x,y,s]}
    if(!best)best=[cx0,cy0];const P=R.placed||[],t=P.length?[P.reduce((s,o)=>s+o.x,0)/P.length,P.reduce((s,o)=>s+o.y,0)/P.length]:[cx0,cy0];Object.assign(wk,{x:best[0],y:best[1],yaw:Math.atan2(t[0]-best[0],-(t[1]-best[1])),pit:-.2,go:null})}
  function loop(t){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000);last=t;if(mode==='walk')step(dt);const w=cv.clientWidth,h=cv.clientHeight,q=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.floor(w*q)||cv.height!==Math.floor(h*q)){ren.setPixelRatio(q);ren.setSize(w,h,false);if(mode==='over')fit();dirty=true}
    if(!dirty)return;dirty=false;aimCam();ren.render(scene,cam);overlay()}

  async function show(){
    if(!room())return;toast('Building the room');try{await load();T=window.THREE;cv=el('d3cv');ov=el('d3ov');cx=ov.getContext('2d');if(!ren){ren=new T.WebGLRenderer({canvas:cv,antialias:true});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.outputEncoding=T.sRGBEncoding;cam=new T.PerspectiveCamera(45,1,.05,60);bind()}}
    catch{ren=null;return toast('3D is not available in this browser')}
    R=room();open=true;tape=false;pend=null;tapes=[];el('d3').hidden=false;document.body.classList.add('noscroll');build();spawn();const w=walls(R.pts)[0];orb.yaw=-.55;orb.pit=.8;fit();setMode('over');el('toast').className='';cancelAnimationFrame(raf);last=performance.now();loop(last);cv.focus()}
  function close(){if(!open)return;open=false;cancelAnimationFrame(raf);keys={};ptr.clear();drag=null;el('d3').hidden=true;document.body.classList.remove('noscroll');render()}
  function sync(id){R=room();if(id!==undefined)sel=id;build();setMode(mode)}
  const edit=f=>{const o=R.placed.find(x=>x.id===sel);if(!o)return;mark();f(o);save();sync(sel)};
  function bind(){
    const at=e=>[e.clientX,e.clientY];
    cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,at(e));cv.focus({preventScroll:true});if(ptr.size>1){drag=drag?.o?drag:null;return}const h=hit(...at(e)),f=floorAt(...at(e)),o=!tape&&h?.id&&h.id===sel&&R.placed.find(x=>x.id===sel);drag={s:at(e),h,moved:0};if(o&&f){mark();Object.assign(drag,{o,dx:o.x-f[0],dy:o.y-f[1]})}});
    cv.addEventListener('pointermove',e=>{const a=ptr.get(e.pointerId);if(!a)return;const b=at(e);
      if(ptr.size===2&&!drag?.o){const z=[...ptr].find(([k])=>k!==e.pointerId)[1],k=Math.hypot(a[0]-z[0],a[1]-z[1])/Math.max(20,Math.hypot(b[0]-z[0],b[1]-z[1]));if(mode==='over')orb.r=Math.max(2,Math.min(25,orb.r*k));ptr.set(e.pointerId,b);return tick()}
      ptr.set(e.pointerId,b);if(!drag)return;drag.moved=Math.max(drag.moved,Math.hypot(b[0]-drag.s[0],b[1]-drag.s[1]));if(drag.moved<6)return;
      if(drag.o){const f=floorAt(...b);if(f){const c=mid();drag.o.x=Math.max(-1,Math.min(c[0]*2+1,f[0]+drag.dx));drag.o.y=Math.max(-1,Math.min(c[1]*2+1,f[1]+drag.dy));pose3()}return}
      const x=(b[0]-a[0])/cv.clientWidth,y=(b[1]-a[1])/cv.clientHeight;if(mode==='walk'){wk.yaw-=x*1.7;wk.pit=Math.max(-1.3,Math.min(1.3,wk.pit+y*1.7))}else{orb.yaw-=x*3.4;orb.pit=Math.max(.12,Math.min(1.5,orb.pit+y*2))}tick()});
    const up=e=>{ptr.delete(e.pointerId);const d=drag;if(!d||ptr.size)return;drag=null;if(d.o){if(d.moved<6)past.pop();else{save();ui()}return}if(d.moved>=6||e.type==='pointercancel')return;
      if(tape){if(!d.h)return;const p=[d.h.p.x,d.h.p.y,d.h.p.z];if(pend){tapes.push([pend,p]);pend=null}else pend=p;return ui()}
      if(d.h?.id){sel=d.h.id;return ui()}if(sel){sel='';return ui()}if(mode==='walk'&&d.h?.n==='floor')wk.go=[d.h.p.x,d.h.p.z]};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('wheel',e=>{e.preventDefault();if(mode==='over'){orb.r=Math.max(2,Math.min(25,orb.r*Math.exp(e.deltaY*.001)));tick()}},{passive:false});
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();close();toast('3D stopped to save memory. Open it again.')});cv.addEventListener('webglcontextrestored',tick);
    const st=el('d3stick'),mv=e=>{const b=st.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width/2),y=(e.clientY-b.top-b.height/2)/(b.height/2),k=Math.max(1,Math.hypot(x,y));stick=[x/k,y/k];st.style.setProperty('--x',stick[0]*32+'px');st.style.setProperty('--y2',stick[1]*32+'px')},off=()=>{stick=[0,0];st.style.setProperty('--x','0px');st.style.setProperty('--y2','0px')};let on=false;
    st.addEventListener('pointerdown',e=>{on=true;st.setPointerCapture(e.pointerId);mv(e)});st.addEventListener('pointermove',e=>on&&mv(e));for(const t of['pointerup','pointercancel'])st.addEventListener(t,()=>{on=false;off()});
    addEventListener('keydown',e=>{if(!open||sheet.open)return;if(e.key==='Escape')return close();if(/^(Arrow|[wasd]$)/i.test(e.key)&&!e.metaKey&&!e.ctrlKey){const k=e.key.length===1?e.key.toLowerCase():e.key;e.preventDefault();if(mode==='walk')keys[k]=1;else{orb.yaw+=(k==='ArrowRight')*.08-(k==='ArrowLeft')*.08;orb.pit=Math.max(.12,Math.min(1.5,orb.pit+(k==='ArrowUp')*.06-(k==='ArrowDown')*.06));tick()}}});
    addEventListener('keyup',e=>delete keys[e.key.length===1?e.key.toLowerCase():e.key]);addEventListener('blur',()=>keys={});
    el('d3x').onclick=close;el('d3over').onclick=()=>setMode('over');el('d3walk').onclick=()=>{if(!free(wk.x,wk.y))spawn();setMode('walk')};el('d3tape').onclick=()=>{tape=!tape;pend=null;if(tape)sel='';ui()};el('d3clear').onclick=()=>{tapes=[];pend=null;ui()};el('d3eye').onclick=()=>{eye=eye>1.3?1.15:1.6;ui()};
    el('d3turn').onclick=()=>edit(o=>o.a+=Math.PI/2);el('d3del').onclick=()=>edit(o=>{R.placed=R.placed.filter(x=>x!==o);sel=''});el('d3info').onclick=()=>{const o=R.placed.find(x=>x.id===sel);if(o)prodSheet(prod(o.pid))};
    el('d3undo').onclick=()=>{DO.undo();sync('')};el('d3add').onclick=()=>{const l=CATALOG().map(p=>({p,s:findSpot(R,p)})).filter(x=>x.s.level!=='no').sort((a,b)=>b.p.rooms.includes(R.type)-a.p.rooms.includes(R.type));openSheet(`<h2>Add furniture</h2><div class="grid">${l.map(card).join('')||'<p class="note">Nothing else fits this room.</p>'}</div>`,()=>{})}}
  return{show,close,sync,get open(){return open},get read(){return read},test:{wk,orb,tick,hit:(x,y)=>hit(x,y),px:v=>{const q=new T.Vector3(...v).project(cam);return[(q.x+1)/2*cv.clientWidth,(1-q.y)/2*cv.clientHeight]}}};
})();
