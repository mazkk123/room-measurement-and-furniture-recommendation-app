// Live measuring. Real phone: camera picture plus tilt sensors. Practice room: the same maths, drawn aim.
const $=id=>document.getElementById(id);
const Scan=(()=>{
  const MODES={
    distance:['Distance','Aim the cross where the object meets the floor, then tap.'],
    width:['Width','Mark the left end on the floor, turn on the spot, then mark the right end.'],
    height:['Height','Mark the bottom of the wall or object, then tilt up and mark its top.'],
    room:['Room','Stand in one spot. Mark every floor corner in order, going round once.']};
  const PR=[[-2,-1.5],[2.4,-1.5],[2.4,2.3],[-2,2.3]],PH=2.5; // practice room
  let mode='room',pts=[],P=look(.5,-.5),yaw=.5,pitch=-.5,live=false,stream=null,raf=0,got=false,onSave=()=>{},open=false,val=null;
  const cv=$('scene'),cx=cv.getContext('2d'),vid=$('vid'),H=()=>S.lens;

  const cam=p=>{const v=[p[0],p[1],p[2]-H()];const m=a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2];return[m(P.r),m(P.u),m(P.d)]};
  let still=0;const F=()=>{if(still)return still;let long=cv.clientHeight;if(live&&vid.videoWidth){const s=Math.max(cv.clientWidth/vid.videoWidth,cv.clientHeight/vid.videoHeight);long=s*Math.max(vid.videoWidth,vid.videoHeight)}return long/2/Math.tan(32*Math.PI/180)};
  const toPx=(c,f)=>[cv.clientWidth/2+f*c[0]/c[2],cv.clientHeight/2-f*c[1]/c[2]];
  function clip(poly){const o=[],n=.06;poly.map(cam).forEach((a,i,all)=>{const b=all[(i+1)%all.length];if(a[2]>n)o.push(a);if((a[2]>n)!==(b[2]>n)){const t=(n-a[2])/(b[2]-a[2]);o.push(a.map((v,k)=>v+(b[k]-v)*t))}});return o}
  function face(poly,fill,line){const f=F(),c=clip(poly);if(c.length<3)return;cx.beginPath();c.forEach((p,i)=>{const[x,y]=toPx(p,f);i?cx.lineTo(x,y):cx.moveTo(x,y)});cx.closePath();cx.fillStyle=fill;cx.fill();if(line){cx.strokeStyle=line;cx.lineWidth=2;cx.stroke()}}
  function practice(){
    const W=(a,b)=>[[...a,0],[...b,0],[...b,PH],[...a,PH]],N=(x0,x1,z0,z1)=>[[x0,2.3,z0],[x1,2.3,z0],[x1,2.3,z1],[x0,2.3,z1]];
    cx.fillStyle='#d9d3c4';cx.fillRect(0,0,cv.clientWidth,cv.clientHeight);
    face(PR.map(p=>[...p,0]),'#b98f62');for(let x=-2;x<2.4;x+=.44)face([[x,-1.5,0],[x+.22,-1.5,0],[x+.22,2.3,0],[x,2.3,0]],'#c19a6e');
    face(PR.map(p=>[...p,PH]),'#f7f5ee');
    ['#cfd6cf','#c2cbc4','#dde2da','#d3dad2'].forEach((c,i)=>face(W(PR[i],PR[(i+1)%4]),c,'#8f988f'));
    face(N(-1.7,-.887,0,2.032),'#f4efe2','#8b8067');face(N(-1.6,-.99,1.1,1.9),'#e6dfcc');face(N(-1.6,-.99,.15,.95),'#e6dfcc');face(N(-1,-.95,.98,1.03),'#5b5142');
    face(N(.34,1.66,.89,2.11),'#fff','#a7a291');face(N(.4,1.6,.95,2.05),'#9fd0e6');face(N(.4,1.6,.95,1.3),'#7fb08a');face(N(.98,1.02,.95,2.05),'#fff');
    face([[-1.1,-.6,0],[1.1,-.6,0],[1.1,1.3,0],[-1.1,1.3,0]],'#c8321f');face([[-.98,-.48,0],[.98,-.48,0],[.98,1.18,0],[-.98,1.18,0]],'#efe6d2');
    const x=1.5,X=2.4,y=-.9,Y=1.1,z=.45; // sofa against the right wall
    face([[X-.2,y,0],[X-.2,Y,0],[X-.2,Y,.82],[X-.2,y,.82]],'#2f5d62');face([[x,y,0],[x,Y,0],[x,Y,z],[x,y,z]],'#23474b');
    if(0<y)face([[x,y,0],[X,y,0],[X,y,z],[x,y,z]],'#1d3c40');face([[x,y,z],[X-.2,y,z],[X-.2,Y,z],[x,Y,z]],'#3b7077');
  }
  // current reading under the cross
  function reading(){
    const f=floorHit(P.d,H());
    if(mode==='height'&&pts.length){const D=pts[0].D,z=heightAt(P.d,H(),D),q=Math.hypot(P.d[0],P.d[1]);if(q<.15||z<0)return null;
      return{v:pts[1]?pts[1].z:z,err:(pts[0].err*Math.abs(z-H())/D)+(D*D+(z-H())**2)/D*Math.PI/180,z}}
    if(mode==='width'&&pts.length){const b=pts[1]||f;return b&&{v:Math.hypot(b.x-pts[0].x,b.y-pts[0].y),err:Math.hypot(b.err,pts[0].err)}}
    if(mode==='distance'&&pts[0])return{v:pts[0].D,err:pts[0].err};
    return f&&{v:f.D,err:f.err};
  }
  const full=()=>mode==='distance'?pts.length>0:mode==='room'?false:pts.length>1;
  function draw(){
    raf=requestAnimationFrame(draw);const d=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;
    if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,w,h);
    if(!live)practice();
    const f=F(),now=floorHit(P.d,H()),seen=pts.map(p=>[p.x,p.y,p.z||0]),tail=!full()&&pts.length?(mode==='height'?[pts[0].x,pts[0].y,reading()?.z??0]:now&&[now.x,now.y,0]):null;
    const path=tail?[...seen,tail]:seen;
    if(mode!=='distance')for(let i=0;i+1<path.length;i++){const a=cam(path[i]),b=cam(path[i+1]);if(a[2]<.06&&b[2]<.06)continue;
      const m=(p,q)=>p[2]>.06?p:p.map((v,k)=>v+(q[k]-v)*(.06-p[2])/(q[2]-p[2])),A=toPx(m(a,b),f),B=toPx(m(b,a),f);
      for(const[c,l]of[['#1d1b17',9],['#ffd21f',5]]){cx.strokeStyle=c;cx.lineWidth=l;cx.beginPath();cx.moveTo(...A);cx.lineTo(...B);cx.stroke()}
      if(mode==='room'&&i<seen.length-1){const x=(A[0]+B[0])/2,y=(A[1]+B[1])/2,t=fmt(dist(path[i],path[i+1]));cx.font='600 15px Barlow,sans-serif';const tw=cx.measureText(t).width+14;cx.fillStyle='#1d1b17';cx.fillRect(x-tw/2,y-13,tw,26);cx.fillStyle='#fff';cx.textAlign='center';cx.fillText(t,x,y+5)}}
    seen.forEach(p=>{const c=cam(p);if(c[2]<.06)return;const[x,y]=toPx(c,f);cx.beginPath();cx.arc(x,y,9,0,7);cx.fillStyle='#fff';cx.fill();cx.lineWidth=4;cx.strokeStyle='#c8321f';cx.stroke()});
    const r=reading(),X=w/2,Y=h/2;cx.lineWidth=6;cx.strokeStyle='rgba(29,27,23,.6)';const cr=()=>{cx.beginPath();cx.moveTo(X-22,Y);cx.lineTo(X-6,Y);cx.moveTo(X+6,Y);cx.lineTo(X+22,Y);cx.moveTo(X,Y-22);cx.lineTo(X,Y-6);cx.moveTo(X,Y+6);cx.lineTo(X,Y+22);cx.stroke()};cr();cx.lineWidth=3;cx.strokeStyle=r?'#ffd21f':'#fff';cr();
    if(mode==='room'&&pts.length){ // small live plan, so a missed corner shows at once
      const q=[...pts,...(now?[now]:[])].map(p=>[p.x,-p.y]),B=104,x0=14,y0=$('camx').getBoundingClientRect().bottom+12,xs=q.map(p=>p[0]).concat(0),ys=q.map(p=>p[1]).concat(0),a=Math.min(...xs),b=Math.min(...ys),k=(B-28)/Math.max(1,Math.max(...xs)-a,Math.max(...ys)-b),at=p=>[x0+14+(p[0]-a)*k,y0+14+(p[1]-b)*k];
      cx.fillStyle='#fffdf4';cx.fillRect(x0,y0,B,B);cx.beginPath();q.forEach((p,i)=>i?cx.lineTo(...at(p)):cx.moveTo(...at(p)));cx.closePath();cx.fillStyle='#ffd21f88';cx.fill();cx.beginPath();q.slice(0,pts.length).forEach((p,i)=>i?cx.lineTo(...at(p)):cx.moveTo(...at(p)));cx.lineWidth=3;cx.strokeStyle='#1d1b17';cx.stroke();
      const me=at([0,0]);cx.beginPath();cx.arc(...me,4,0,7);cx.fillStyle='#c8321f';cx.fill()}
    val=r;const txt=r?fmt(r.v):'Aim lower',e=r?`give or take ${fmt(Math.max(.02,r.err))}${mode==='room'?', to this point':''}`:mode==='height'&&pts.length?'Step back or tilt less':'The cross must be on the floor';
    if($('read').textContent!==txt)$('read').textContent=txt;if($('err').textContent!==e)$('err').textContent=e;
  }
  function ui(){
    $('modes').innerHTML=Object.entries(MODES).map(([k,v])=>`<button data-m="${k}" aria-pressed="${k===mode}">${v[0]}</button>`).join('');
    $('hint').textContent=(live?'':'Practice room. Drag to look around. ')+(full()?'Tap Save, or Undo to mark it again.':mode==='room'&&pts.length?`${pts.length} corner${pts.length>1?'s':''} marked. ${pts.length<3?'Turn to the next one.':'Save once you have marked them all.'}`:mode==='height'&&pts.length?'Now tilt up to the top and tap.':mode==='width'&&pts.length?'Now turn to the other end and tap.':MODES[mode][1]);
    $('camh').textContent='Lens height '+fmt(H());$('undo').disabled=!pts.length;$('done').disabled=mode==='room'?pts.length<3:!full();$('shoot').disabled=full();
  }
  function shoot(){
    if(full())return;const f=floorHit(P.d,H());
    if(mode==='height'&&pts.length){const r=reading();if(!r)return toast('Tilt towards the top of the wall');pts.push({x:pts[0].x,y:pts[0].y,z:r.z})}
    else{if(!f)return toast('Point the cross at the floor');if(mode==='room'&&pts.some(p=>Math.hypot(p.x-f.x,p.y-f.y)<.15))return toast('That corner is already marked');pts.push(f)}
    navigator.vibrate?.(15);ui();
  }
  function finish(){
    if(mode==='room'){const p=pts.map(q=>[q.x,-q.y]);if(crosses(p))return toast('The outline crosses itself. Undo and mark corners in order.');if(area(p)<.5)return toast('That outline is too small to be a room');close();return onSave({room:tidy(p)})}
    const r=reading();if(!r)return;const m=mode;close();onSave({measure:r.v,err:r.err,kind:m});
  }
  function ori(e){if(e.beta==null||e.gamma==null)return;got=true;const n=pose(e.alpha||0,e.beta,e.gamma);
    if(!P.s)P={...n,s:1};else for(const k of['r','u','d']){const v=P[k].map((a,i)=>a+(n[k][i]-a)*.35),l=Math.hypot(...v);P[k]=v.map(a=>a/l)}}
  let perms=null;window.claude?.use?.('permissions').then(p=>perms=p).catch(()=>{});
  async function real(){
    // Inside claude.ai the page must be granted camera and motion first; saying yes reloads it once.
    if(perms)try{const st=async k=>await perms.state(k);if(await st('camera')==='unavailable'||await st('motion')==='unavailable')return'This app does not pass the camera and tilt sensors to pages.';
      if(await st('camera')!=='granted'||await st('motion')!=='granted')await perms.request(['camera','motion'])}catch{}
    // iOS shows its motion prompt only straight from a tap, so ask for that before anything else.
    let motion='granted';try{const D=window.DeviceOrientationEvent,M=window.DeviceMotionEvent;if(D?.requestPermission)motion=await D.requestPermission();else if(M?.requestPermission)motion=await M.requestPermission()}catch{motion='denied'}
    if(motion!=='granted')return'Motion access was refused. Tilt is what gives the distance, so the live camera needs it.';
    if(!navigator.mediaDevices?.getUserMedia)return'This page cannot open the camera here.';
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false})}catch(e){return e.name==='NotFoundError'?'No camera was found on this device.':'Camera access was refused or is not available here.'}
    got=false;addEventListener('deviceorientation',ori);await new Promise(r=>setTimeout(r,1200));
    if(!got){halt();return'This device sent no tilt readings, so distances cannot be worked out.'}
    vid.srcObject=stream;await vid.play().catch(()=>{});return''}
  function halt(){stream?.getTracks().forEach(t=>t.stop());stream=null;vid.srcObject=null;removeEventListener('deviceorientation',ori)}
  async function start({practice:pr=false,mode:m='room',save}){
    onSave=save;mode=m;pts=[];let why='';if(!pr){toast('Starting camera');P={...P,s:0};why=await real()}
    live=!pr&&!why;if(why)return why;if(!live)P=look(yaw,pitch);
    open=true;$('cam').hidden=false;vid.hidden=!live;document.body.classList.add('noscroll');ui();cancelAnimationFrame(raf);draw();cv.focus();return''}
  function close(){open=false;halt();cancelAnimationFrame(raf);$('cam').hidden=true;document.body.classList.remove('noscroll')}
  const turn=(a,b)=>{if(live)return;yaw+=a;pitch=Math.max(-1.4,Math.min(1.2,pitch+b));P=look(yaw,pitch)};
  let drag=null;cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!drag)return;const f=F();turn(-(e.clientX-drag[0])/f,(e.clientY-drag[1])/f);drag=[e.clientX,e.clientY]};cv.onpointerup=cv.onpointercancel=()=>drag=null;
  addEventListener('keydown',e=>{if(!open||$('sheet').open)return;const k={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,.03],ArrowDown:[0,-.03]}[e.key];if(k){turn(...k);e.preventDefault()}else if(e.key==='Escape')close();else if(e.key===' '&&document.activeElement===cv){shoot();e.preventDefault()}});
  $('modes').onclick=e=>{const m=e.target.dataset.m;if(m){mode=m;pts=[];ui()}};$('shoot').onclick=shoot;$('undo').onclick=()=>{pts.pop();ui()};$('done').onclick=finish;$('camx').onclick=close;$('camh').onclick=()=>lensSheet(ui);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&open&&live){close();toast('Camera stopped')}});
  // A still of the practice room for the photo tool: door is 32 x 80 in, window is 1.2 m wide.
  function sample(){const k=[P,live];live=false;P=look(.08,0);const c=document.createElement('canvas');c.width=1200;c.height=900;return drawTo(c,()=>{[P,live]=k})}
  function drawTo(c,done){ // borrow the scene canvas at a fixed size
    const st=$('cam').hidden;$('cam').hidden=false;cv.style.cssText='position:fixed;width:600px;height:450px;inset:auto;left:-2000px;top:0';cv.width=1200;cv.height=900;cx.setTransform(2,0,0,2,0,0);
    still=290;practice();const f=F(),at=(x,z)=>{const[a,b]=toPx(cam([x,2.3,z]),f);return[a/600,b/450]};
    const out={ref:[at(-1.7,2.032),at(-.887,2.032),at(-.887,0),at(-1.7,0)],line:[at(.4,.95),at(1.6,.95)]};c.getContext('2d').drawImage(cv,0,0);still=0;cv.style.cssText='';$('cam').hidden=st;done();out.url=c.toDataURL('image/jpeg',.85);return out}
  return{start,close,sample,get value(){return val},aim(y,p){yaw=y;pitch=p;P=look(y,p)}};
})();
