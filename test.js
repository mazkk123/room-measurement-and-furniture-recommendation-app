// node test.js
const g=require('./geometry.js'),assert=require('assert'),near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
// phone upright faces the horizon; flat on a table the camera looks straight down
near(g.pose(0,90,0).d[2],0);near(g.pose(0,90,0).d[1],1);near(g.pose(0,0,0).d[2],-1);
near(g.floorHit(g.pose(0,45,0).d,1.4).D,1.4);               // 45 degrees down: distance = lens height
for(const[a,b,c]of[[30,50,10],[200,70,-20],[310,20,40]]){const p=g.pose(a,b,c),dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);near(dot(p.r,p.u),0);near(dot(p.r,p.d),0);near(dot(p.u,p.d),0);near(dot(p.d,p.d),1)}
// scanning four true corners from inside a 4.4 x 3.8 room gives the room back, sensors and practice alike
const cs=[[-2,-1.5],[2.4,-1.5],[2.4,2.3],[-2,2.3]],h=1.4;
const aim=([x,y])=>g.look(Math.atan2(x,y),-Math.atan2(h,Math.hypot(x,y))).d;
let pts=cs.map(c=>{const f=g.floorHit(aim(c),h);return[f.x,-f.y]});near(g.area(g.tidy(pts)),4.4*3.8,1e-6);
const sensor=cs.map(([x,y])=>{const f=g.floorHit(g.pose(-Math.atan2(x,y)*180/Math.PI,90-Math.atan2(h,Math.hypot(x,y))*180/Math.PI,0).d,h);return[f.x,-f.y]});near(g.area(g.tidy(sensor)),16.72,1e-6);
near(g.heightAt(g.look(0,Math.atan2(1.1,2.3)).d,h,2.3),2.5); // ceiling
const L=g.tidy([[0,0],[5,0],[5,3],[2,3],[2,5],[0,5]]);near(g.area(L),19);assert(!g.crosses(L));assert(g.crosses([[0,0],[2,2],[2,0],[0,2]]));
// photo mapping: known perspective recovers a length on the wall
const proj=([X,Y])=>{const k=1+.15*X+.05*Y;return[(100*X+20)/k,(90*Y+30)/k]},H=g.homography([[0,0],[.8,0],[.8,2],[0,2]].map(proj),.8,2);near(g.dist(H(proj([1.5,.3])),H(proj([2.7,.3]))),1.2,1e-6);
// fit: sofa in a room, too wide for a room, second item avoids the first, L-shape notch respected
const sofa={w:89.75,d:37.4,h:32},room={pts:g.rect(4.4,3.8),h:2.5,placed:[]};let s=g.findSpot(room,sofa);assert.equal(s.level,'roomy');
assert.equal(g.findSpot({pts:g.rect(2,2),h:2.5},sofa).level,'no');assert.equal(g.findSpot({pts:g.rect(2.4,1.2),h:2.5},sofa).level,'tight');
room.placed=[{x:s.x,y:s.y,a:s.a,w:sofa.w*g.IN,d:sofa.d*g.IN}];const s2=g.findSpot(room,sofa);assert(s2.level!=='no'&&!g.overlap(g.foot(s.x,s.y,s.a,2.28,.95),g.foot(s2.x,s2.y,s2.a,2.28,.95)));
assert(!g.polyIn(g.foot(3.5,4,0,1,1),L));assert(!g.polyIn(g.foot(2,3,0,3.9,3.9),L));
assert.equal(g.findSpot({pts:g.rect(4,4),h:2},{w:31,d:11,h:79.5}).level,'no');
// live gaps: 2 x 1 piece centred in a 6 x 4 room, then a second piece 0.7 to its right, caught off-centre
const o1={x:3,y:2,a:0,w:2,d:1},G={pts:g.rect(6,4),placed:[o1]};assert.deepEqual(g.gaps(G,o1).map(x=>+x.v.toFixed(4)),[2,2,1.5,1.5]);
G.placed.push({x:5,y:2.6,a:0,w:.6,d:.5});near(g.gaps(G,o1)[0].v,.7,1e-6);near(g.rayPlan(G,1,1,-1,0),1);
o1.a=Math.PI/2;near(g.gaps(G,o1)[0].v,1,1e-6);
// doors and windows
{const r={pts:g.rect(4,3),h:2.5,placed:[],openings:[{id:'d',type:'door',wall:0,t:2,w:.8,h:2,sill:0,hinge:'left',swing:'in'}]},z=g.openZone(r,r.openings[0]);
near(z[0][0],1.6);near(z[1][0],2.4);near(z[9][0],1.6);near(z[9][1],.8);                       // hinge, closed edge, fully open edge
r.openings[0].hinge='right';const y=g.openZone(r,r.openings[0]);near(y[0][0],2.4);near(y[1][0],1.6);near(y[9][1],.8);
const pc={id:'a',x:2,y:.4,a:0,w:.5,d:.5};assert.deepEqual(g.problems(r,pc,1),['door']);pc.y=2;assert.deepEqual(g.problems(r,pc,1),[]);
const sp=g.findSpot(r,{w:60,d:30,h:30});assert(sp.level!=='no');assert.equal(g.blocks(r,g.foot(sp.x,sp.y,sp.a,60*g.IN,30*g.IN),.8).length,0);
r.openings=[{id:'w',type:'window',wall:0,t:2,w:3.6,h:1,sill:.9}];assert.equal(g.blocks(r,g.foot(2,.3,0,.8,.4),2).length,1);assert.equal(g.blocks(r,g.foot(2,.3,0,.8,.4),.8).length,0);
assert.deepEqual([g.snapWall(r,3.8,1.4,.8).wall,g.snapWall(r,3.8,1.4,.8).t],[1,1.4]);near(g.snapWall(r,.1,-.2,.8).t,.4);
assert(g.clashes(r,{id:'q',wall:0,t:3,w:.8}));assert(!g.clashes(r,{id:'q',wall:1,t:1,w:.8}));}
console.log('all geometry checks passed');
