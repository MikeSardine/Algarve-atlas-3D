import * as THREE from '../vendor/three.js';
import {engine} from './engine.js';
import {buildings} from './building.js';
import {terrain,sea,pool,vegetation,cars,H,POOL} from './landscape.js';
import {ready,uDith} from './materials.js';
import {PROJECT,FH,units} from './project.js';
import {sunAt} from './solar.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c),nf=PROJECT.floors.length;
export const COL={livre:'#6f8f5e',reservado:'#c79a4a',vendido:'#8d857c',indisponivel:'#5b5f61'};
const RAMP=['#2f4a55','#5f7f79','#b9b58c','#d9a552','#b9562f'].map(C);
export const ramp=t=>{t=Math.min(.9999,Math.max(0,t))*4;return RAMP[t|0].clone().lerp(RAMP[(t|0)+1],t%1)};
export async function scene(stage,onStep=()=>{}){
  const E=await engine(stage),{sc,Q,cam,ctl}=E;onStep(.15);const B=buildings(sc,H);onStep(.35);await new Promise(r=>setTimeout(r));terrain(sc,Q);sea(sc);pool(sc,Q);onStep(.5);await new Promise(r=>setTimeout(r));vegetation(sc,Q);cars(sc);sc.updateMatrixWorld(true);onStep(.7);await Promise.race([ready(),new Promise(r=>setTimeout(r,9000))]);onStep(.9);
  // ---- estado visual por fração, com transição ----
  const n=B.S.n,cur=B.S.a,tgt=new Float32Array(cur.length),slotInfo=[];units.forEach(u=>{slotInfo[u.i]={b:u.b.i,f:u.fl,u};slotInfo[B.fake+u.i]={b:u.b.i,f:u.fl,k:u}});PROJECT.blocks.forEach((b,i)=>{for(let f=0;f<=nf;f++)slotInfo[B.common(i,f)]={b:i,f}});
  const lit=units.map((u,i)=>{const r=(Math.sin(i*91.7)*43758.5)%1;return Math.abs(r)<.25?.05:.5+Math.abs(r)*.6});
  const line=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:'#e2bd77',transparent:true,opacity:0,toneMapped:false}));line.renderOrder=9;sc.add(line);let hover=null;
  E.ticks.push(dt=>{const k=1-Math.exp(-dt*5);let m=0;for(let i=0;i<cur.length;i++){const d=tgt[i]-cur[i];if(Math.abs(d)>.0008){cur[i]+=d*k;m=1}else cur[i]=tgt[i]}if(m){B.S.push();E.invalidate();place()}
    const y=H(cam.position.x,cam.position.z)+1.1;if(!E.lock&&cam.position.y<y){cam.position.y=y;cam.lookAt(ctl.target)}});
  const ray=new THREE.Raycaster();
  function place(){const u=hover||units.find(u=>u.id===api.S?.sel);if(!u||api.S.balcony||api.inside){line.material.opacity=0;return}const g=u.b.G,dy=cur[u.i*4];line.position.copy(g.localToWorld(V(u.x,u.fl*FH+FH/2-.15+dy,u.zc+u.bd/2)));line.rotation.y=u.b.r;line.scale.set(u.w+.06,FH+.02,u.d+u.bd+.06);line.material.opacity=hover?.55:.95}
  const front=(b,x,y,z)=>b.G.localToWorld(V(x,y,z)),wide=()=>cam.aspect<.8?1.7:cam.aspect<1.25?1.3:1;
  const views={
    home:()=>{const k=wide(),alto=k>1.6;return{to:V(-82*k,(alto?30:25)*k,92*k),at:V(alto?-2:1,alto?13:2,19),fov:alto?29:32}},
    block:b=>{const k=wide();return{to:front(b,-22*k,15,46*k),at:front(b,0,6,2),fov:36}},
    floor:(b,f)=>{const k=wide();return{to:front(b,-15*k,f*(FH+1.1)+9.5,33*k),at:front(b,0,f*(FH+1.1)+2.2,1),fov:42}},
    unit:u=>{const k=wide();return{to:front(u.b,u.x-9*k,u.fl*FH+6.5,u.front+24*k),at:front(u.b,u.x,u.fl*FH+1.4,u.front),fov:36}},
    balcony:u=>({to:front(u.b,u.x+u.w*.12,u.fl*FH+1.62,u.front+u.bd*.45),at:front(u.b,u.x+u.w*.12+.05,u.fl*FH+1.6,u.front+u.bd*.45+1),fov:58})};
  const eyeSun=u=>u.b.G.localToWorld(V(u.x,u.fl*FH+1,u.front+u.bd*.6)),cache=new Map();
  function hours(day,pt){let n=0;for(let h=4;h<22;h+=.25){const s=sunAt(PROJECT,day,h+.125);if(s.y<.02)continue;ray.set(pt,V(s.x,s.y,s.z));ray.far=Infinity;if(!ray.intersectObjects(B.solids,false).length)n++}return n/4}
  const api={E,B,S:null,inside:null,views,
    sunHours(u,day){const k=u.i+day;if(!cache.has(k)){sc.updateMatrixWorld();cache.set(k,hours(day,eyeSun(u)))}return cache.get(k)},
    facade(u,day){const k='f'+u.i+day;if(!cache.has(k))cache.set(k,{s:hours(day,front(u.b,u.x,u.fl*FH+1.4,u.front+.2)),n:hours(day,front(u.b,u.x,u.fl*FH+1.4,u.zc-u.d/2-.2))});return cache.get(k)},
    hoursAt:(day,p)=>hours(day,p),ray,
    light(playing){const S=api.S;E.playing=playing;E.light(S.day,S.hour)},
    paint(match){const S=api.S,sel=units.find(u=>u.id===S.sel),bl=sel?sel.b.k:S.block,bi=PROJECT.blocks.findIndex(b=>b.k===bl),ex=S.floor!=null&&!sel,mx=S.heat?Math.max(1,...units.map(u=>api.sunHours(u,S.day))):0,out=S.balcony||api.inside;
      for(let i=0;i<n;i++){const q=slotInfo[i],on=bi<0||q.b===bi,u=q.u;let dy=0,vis=1,mix=0,clay=0,c=C('#fff');if(ex&&q.b===bi)dy=q.f*1.1+(q.f>S.floor?6.5:0);
        if(!out){if(!on)clay=.6;if(ex&&on&&q.f!==S.floor)clay=.5;if(sel&&on&&u!==sel){clay=.8;vis=.5}}
        const I=api.inside;if(I&&q.b===I.u.b.i&&(q.k===I.u||I.doll&&q.f>I.u.fl))vis=0;if(sel&&q.k===sel&&!out)clay=0,vis=1;
        if(u&&!out){if(S.heat){c=ramp(api.sunHours(u,S.day)/mx);mix=on?1.6:1.3}else if(S.states&&match(u)&&on&&!sel){c=C(COL[u.st]);mix=1}}
        tgt.set([dy,vis,mix,u||q.k?lit[(u||q.k).i]:.6],i*4);tgt.set([c.r,c.g,c.b,clay],(n+i)*4);if(u)u.hit.position.y=u.hit.userData.y+dy}
      uDith.value=sel&&!out?1:0;sc.updateMatrixWorld();place();E.invalidate(3)},
    focus(ms){const S=api.S,u=units.find(u=>u.id===S.sel),b=PROJECT.blocks.find(b=>b.k===S.block),v=u&&S.balcony?views.balcony(u):u?views.unit(u):b&&S.floor!=null?views.floor(b,S.floor):b?views.block(b):views.home(),bal=!!(u&&S.balcony);
      Object.assign(ctl,{minDistance:0,maxDistance:9999,maxPolarAngle:Math.PI});const p=b||u?.b;E.shadow(p?{x:p.x,y:p.y0+4,z:p.z+4,r:bal?70:46}:{x:0,y:4,z:4,r:92});
      E.fly(v.to,v.at,v.fov,ms??(bal?2000:1700),()=>Object.assign(ctl,{minDistance:bal?.6:9,maxDistance:bal?1.4:230,enableZoom:!bal,enablePan:!bal,maxPolarAngle:bal?2.1:1.53,rotateSpeed:bal?-.32:.55}))},
    // apresentação automática: planos compostos, com deriva lenta em cada um
    present(on,step){clearTimeout(api.pt);api.presenting=on;if(!on){E.stop();return}const b=PROJECT.blocks,k=wide(),P=[
        [V(-104*k,30*k,74*k),V(1,2,18),32,V(-84*k,22*k,84*k)],[V(-26*k,6.6+H(-14,60),66*k),V(3,8.5,36),38,V(-12,7.4+H(-14,60),64*k)],[front(b[1],-13,6,34*k),front(b[1],-2,6,3),36,front(b[1],6,8,30*k)],[V(-1,H(-1,30)+1.7,38),V(-1,H(-1,8)+3.4,6),46,V(-1,H(-1,20)+1.7,24)],[V(74*k,34*k,-58*k),V(0,3,14),34,V(96*k,30*k,-20)],[front(b[0],5,13,24*k),front(b[0],-2,10.5,3),38,front(b[0],-9,14,22*k)]];let i=0;
      const go=()=>{if(!api.presenting)return;const [a,t,f,z]=P[i++%P.length];step?.(i-1);E.fly(a,t,f,2600,()=>{if(!api.presenting)return;const p0=cam.position.clone(),t0=performance.now(),T=7500;const tick=()=>{if(!api.presenting)return;const q=(performance.now()-t0)/T,e=q*q*(3-2*q);cam.position.lerpVectors(p0,z,Math.min(1,e));cam.lookAt(t);ctl.target.copy(t);E.invalidate();q<1?requestAnimationFrame(tick):go()};tick()})};go()}};
  let down=null,moved=0;const el=E.R.domElement,at=e=>{const r=el.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);ray.far=1e4;return ray.intersectObjects(B.hits,false)[0]?.object.userData.u||null};
  const blocked=()=>api.S?.balcony||api.inside||api.presenting;
  el.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];api.onTouch?.()});
  el.addEventListener('pointerup',e=>{if(!down||blocked())return down=null;const d=Math.hypot(e.clientX-down[0],e.clientY-down[1]);down=null;if(d<6){hover=null;const u=at(e);u?api.onPick?.(u):api.onMiss?.()}});
  el.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||down||blocked()||E.flying)return;const u=at(e);if(u!==hover){hover=u;el.style.cursor=u?'pointer':'grab';place();E.invalidate();api.onHover?.(u)}});
  el.addEventListener('dblclick',()=>{if(blocked())return;ctl.dollyIn?.(1.4);E.invalidate()});
  // posição no ecrã de cada bloco, para as etiquetas
  api.pins=()=>PROJECT.blocks.map((b,i)=>{const q=front(b,0,nf*FH+3.2+cur[B.common(i,nf)*4],-1).project(cam);return{k:b.k,x:(q.x+1)/2,y:(1-q.y)/2,on:q.z<1}});
  api.project=u=>front(u.b,u.x,u.fl*FH+1.6+cur[u.i*4],u.front+u.bd).project(cam);
  onStep(1);return api}
