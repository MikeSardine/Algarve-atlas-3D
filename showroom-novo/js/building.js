import * as THREE from '../vendor/three.js';
import {mergeGeometries} from '../vendor/core.js';
import {PROJECT,FH,DEP,BAL,units,planOf,paredes,VOID} from './project.js';
import {buildingMats,Slots,slotDepth} from './materials.js';
// Caixa com chanfro: 24 vértices com a normal da face, para a aresta apanhar luz sem somar geometria.
export function bevel(w,h,d,b=.012){b=Math.min(b,w/4,h/4,d/4);const p=[],n=[],uv=[],ix=[],H=[w/2,h/2,d/2],id=new Map();
  for(let a=0;a<3;a++)for(const s of[-1,1]){const u=(a+1)%3,v=(a+2)%3,q=[];for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]]){const P=[0,0,0],N=[0,0,0];P[a]=s*H[a];P[u]=i*(H[u]-b);P[v]=j*(H[v]-b);N[a]=s;q.push(p.length/3);const g=[0,0,0];g[a]=s;g[u]=i;g[v]=j;id.set(a+':'+g,p.length/3);p.push(...P);n.push(...N);uv.push(0,0)}
    s>0?ix.push(q[0],q[1],q[2],q[0],q[2],q[3]):ix.push(q[0],q[2],q[1],q[0],q[3],q[2])}
  const V=k=>id.get(k),tri=(a,b2,c)=>{const g=i=>new THREE.Vector3(p[i*3],p[i*3+1],p[i*3+2]),A=g(a),nn=g(b2).sub(A).cross(g(c).sub(A));nn.dot(A.add(g(b2)).add(g(c)))>0?ix.push(a,b2,c):ix.push(a,c,b2)};
  for(let a=0;a<3;a++){const u=(a+1)%3,v=(a+2)%3;for(const i of[-1,1])for(const j of[-1,1]){const g=s=>{const q=[0,0,0];q[a]=s;q[u]=i;q[v]=j;return q},A=V(u+':'+g(-1)),B=V(u+':'+g(1)),C=V(v+':'+g(1)),D=V(v+':'+g(-1));tri(A,B,C);tri(A,C,D)}}
  for(const i of[-1,1])for(const j of[-1,1])for(const k of[-1,1]){const g=[i,j,k];tri(V('0:'+g),V('1:'+g),V('2:'+g))}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(ix);return G}
// Junta geometria por material; as UV são planares em metros, a partir da posição final
export class Kit{constructor(){this.m={}}
  add(mat,g,x=0,y=0,z=0,{slot=0,ry=0,rx=0,rz=0,grain}={}){if(rx||ry||rz)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));g.translate(x,y,z);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv||g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(p.count*2),2)).attributes.uv;
    for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),X=p.getX(i)+slot*.37,Y=p.getY(i),Z=p.getZ(i)+slot*.61;let U=b>a&&b>c?[X,Z]:a>c?[Z,Y]:[X,Y];if(grain)U=[U[1],U[0]];uv.setXY(i,U[0],U[1])}
    g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(p.count).fill(slot),1));(this.m[mat]??=[]).push(g.index?g.toNonIndexed():g);return g}
  box(mat,w,h,d,x,y,z,o={}){return this.add(mat,bevel(w,h,d,o.b),x,y,z,o)}
  build(M,par,depth,cast={}){for(const k in this.m){const g=mergeGeometries(this.m[k]);this.m[k].forEach(q=>q.dispose());const o=new THREE.Mesh(g,M[k]);o.name=k;o.castShadow=!['glass','rail','curtain','inner','lamp','floor','fabric','skin'].includes(k)&&cast[k]!==false;o.receiveShadow=true;if(M[k].transparent)o.renderOrder=k==='curtain'?1:k==='glass'?2:3;if(depth)o.customDepthMaterial=depth;par.add(o)}this.m={}}}
const R=s=>()=>(s=s*16807%2147483647)/2147483647;

export function buildings(sc,H){
  const nb=PROJECT.blocks.length,nf=PROJECT.floors.length,common=(b,f)=>units.length+b*(nf+1)+f,fake=units.length+nb*(nf+1),S=new Slots(fake+units.length),M=buildingMats(S),depth=slotDepth(S),solids=[],hits=[],rnd=R(11);
  const hidden=new THREE.MeshBasicMaterial({visible:false});
  const solid=(w,h,d,x,y,z,G)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),hidden);o.position.set(x,y,z);G.add(o);return o};
  PROJECT.blocks.forEach((b,bi)=>{const G=new THREE.Group(),y0=H(b.x,b.z)+.7;G.position.set(b.x,y0,b.z);G.rotation.y=b.r;sc.add(G);b.G=G;b.i=bi;b.y0=y0;
    // volumes simples, iguais aos da versão anterior: servem só para o cálculo de sombras do simulador solar
    solids.push(solid(35,3.4,21,0,-1.72,1.2,G),solid(29.4,.35,DEP+.4,0,(nf-1)*FH-.05,0,G),solid(29.4,.35,DEP-1.1,0,nf*FH,-.75,G));
    const K=new Kit(),mdl=PROJECT.models[b.k];
    // plataforma: muro de pedra, capeamento, pavimento e canteiros
    const c0=common(bi,0);K.box('stone',35,3.2,21.6,0,-1.9,1.2,{slot:c0});K.box('concrete',35.3,.1,21.9,0,-.25,1.2,{slot:c0,b:.02});K.box('deck',34.6,.14,21.2,0,-.13,1.2,{slot:c0});
    for(let i=0;i<4;i++)K.box('concrete',3.4,.17,.36,0,-.34-i*.17,12.2+i*.34,{slot:c0});
    for(const u of units.filter(u=>u.b===b))unit(K,u,G);
    // galeria de acesso a norte, com guarda em barras e núcleo de escadas e elevador
    const zN=-DEP/2;for(let f=0;f<nf;f++){const s=common(bi,f),y=f*FH,z0=f===nf-1?zN:zN;K.box('plaster',29,.26,1.7,0,y-.13,z0-.85,{slot:s});K.box('deck',28.8,.02,1.6,0,y+.01,z0-.85,{slot:s});
      if(f){K.box('metal',29,.05,.05,0,y+1.05,z0-1.62,{slot:s,b:.004});K.box('metal',29,.04,.03,0,y+.1,z0-1.62,{slot:s,b:.004});for(let x=-14.4;x<14.45;x+=.14)K.add('metal',new THREE.BoxGeometry(.014,.95,.03),x,y+.575,z0-1.62,{slot:s})}
      for(let x=-12;x<13;x+=6)K.add('lamp',new THREE.CylinderGeometry(.07,.07,.02,12),x,y+FH-.28,z0-.85,{slot:s});
      K.box('stone',4.6,FH,.3,1.2,y+FH/2-.13,z0-4.5,{slot:s});K.box('stone',.3,FH,2.9,-1,y+FH/2-.13,z0-3.1,{slot:s});K.box('stone',.3,FH,2.9,3.4,y+FH/2-.13,z0-3.1,{slot:s});K.box('concrete',4.2,.2,2.8,1.2,y-.1,z0-3.1,{slot:s});K.add('glass',new THREE.PlaneGeometry(1.7,FH-.4),2.2,y+FH/2-.1,z0-1.72,{slot:s,ry:Math.PI})}
    // cobertura: platibanda, gravilha, painéis solares, máquinas e casa do elevador
    const cr=common(bi,nf),yr=nf*FH;K.box('plaster',29.5,.42,DEP-1,0,yr-.02,-.75,{slot:cr,b:.02});K.box('concrete',28.7,.05,DEP-1.8,0,yr+.2,-.75,{slot:cr});
    K.box('stone',4.9,2.6,3.3,1.2,yr+1.1,zN-3,{slot:cr});K.box('concrete',5.1,.14,3.5,1.2,yr+2.46,zN-3,{slot:cr});
    for(const [x0,n] of[[-12.6,6],[5,6]])for(let r=0;r<2;r++)for(let i=0;i<n;i++){const x=x0+i*1.12,z=-2.9+r*2.3;K.box('solar',1.08,.035,1.72,x,yr+.72,z,{slot:cr,rx:.42,b:.004});K.box('steel',1.1,.02,1.75,x,yr+.695,z,{slot:cr,rx:.42,b:.002});K.box('steel',.04,.75,.04,x,yr+.58,z-.7,{slot:cr,b:.003});K.box('steel',.04,.2,.04,x,yr+.3,z+.7,{slot:cr,b:.003})}
    for(let i=0;i<3;i++){K.box('steel',.95,.8,.36,-2.4-i*1.3,yr+.65,-4,{slot:cr,b:.03});K.add('metal',new THREE.CylinderGeometry(.28,.28,.02,24),-2.4-i*1.3,yr+.65,-3.81,{slot:cr,rx:Math.PI/2})}
    if(mdl)K.m={};K.build(M,G,depth);
    if(mdl)import('./models.js').then(m=>m.loadGLB(new URL('../'+mdl,import.meta.url).href)).then(o=>G.add(o)).catch(e=>console.error('Modelo do bloco '+b.k,e))});
  function unit(K,u,G){const s=u.i,y=u.fl*FH,X=u.x-u.w/2,Z0=u.zc-u.d/2,f=u.front,bd=u.bd,o={slot:s},pl=planOf(u),T=.3,top=u.top,g=!u.fl;
    // laje, varanda e tetos em madeira
    K.box('plaster',u.w-.004,.3,u.d,u.x,y-.15,u.zc,o);K.box('plaster',u.w-.004,.3,bd,u.x,y-.15,f+bd/2,{slot:s,b:.02});K.box('deck',u.w-.24,.03,bd-.16,u.x,y+.012,f+bd/2,o);
    if(!top)K.box('wood',u.w-.3,.03,(u.fl===PROJECT.floors.length-2?3.8:bd)-.25,u.x,y+FH-.315,f+bd/2-.02,o);
    // paredes exteriores com os vãos da planta
    const pr=paredes(pl).filter(w=>w.ext&&w.a==='h'),at=(w,th)=>w.at<.01?Z0+th/2:f-th/2;
    for(const w of pr){const mat=w.at>.01?'stone':'plaster',z=at(w,T),hh=FH-.3;let c=w.s;const seg=(a,b2,ya,yb)=>{if(b2-a>.01&&yb-ya>.01)K.box(mat,b2-a,yb-ya,T,X+(a+b2)/2,y+(ya+yb)/2,z,{slot:s,b:.008})};
      for(const q of w.op){const v=VOID[q.t],a=q.c-q.w/2,b2=q.c+q.w/2;seg(c,a,0,hh);seg(a,b2,v.s+v.h,hh);seg(a,b2,0,v.s);c=b2;win(q,X+q.c,y+v.s,w.at<.01?-1:1,z)}seg(c,w.e,0,hh)}
    // paredes entre frações, prolongadas até à varanda
    for(const e of[-1,1]){K.box('plaster',.1,FH-.3,u.d,u.x+e*(u.w/2-.05),y+(FH-.3)/2,u.zc,o);const l=top?1.5:bd;K.box(g?'stone':'plaster',.12,FH-.3,l,u.x+e*(u.w/2-.06),y+(FH-.3)/2,f+l/2,{slot:s,b:.012})}
    for(const e of[-1,1])if(Math.abs(u.x+e*u.w/2)>14.4)K.add('skin',new THREE.BoxGeometry(.07,FH+.04,u.d+.02),u.x+e*(u.w/2+.03),y+FH/2-.3,u.zc,o);
    function win(q,x,yb,dir,z){const v=VOID[q.t],w=q.w,h=v.h,zo=z+dir*.02,out=z+dir*.17,fr=(W,HH,D,xx,yy,zz)=>K.box('metal',W,HH,D,xx,yy,zz,{slot:s,b:.004});
      if(q.t==='entry'){K.box('wood',w-.06,h-.04,.07,x,yb+h/2,zo,{slot:s,grain:1});fr(w,.05,.12,x,yb+h-.025,zo);fr(.05,h,.12,x-w/2+.025,yb+h/2,zo);fr(.05,h,.12,x+w/2-.025,yb+h/2,zo);K.box('steel',.03,.5,.04,x+w/2-.16,yb+1.05,zo+dir*.07,o);K.add('lamp',new THREE.CylinderGeometry(.05,.05,.16,12),x+w/2+.25,yb+1.9,out+dir*.05,o);return}
      fr(w,.055,.12,x,yb+h-.028,zo);fr(w,.05,.12,x,yb+.025,zo);fr(.055,h,.12,x-w/2+.028,yb+h/2,zo);fr(.055,h,.12,x+w/2-.028,yb+h/2,zo);
      const n=q.t==='slide'?Math.max(2,Math.round(w/1.35)):w>1.2?2:1,pw=(w-.1)/n;for(let i=0;i<n;i++){const cx=x-w/2+.05+pw*(i+.5),dz=i%2*.045-.02;for(const e of[-1,1])fr(.045,h-.09,.04,cx+e*(pw/2-.022),yb+h/2,zo+dz);fr(pw,.05,.04,cx,yb+h-.075,zo+dz);fr(pw,.06,.04,cx,yb+.08,zo+dz);K.add('glass',new THREE.PlaneGeometry(pw-.08,h-.16),cx,yb+h/2,zo+dz,{slot:s,ry:dir<0?Math.PI:0})}
      if(q.t!=='slide')K.box('stone',w+.1,.045,.36,x,yb-.02,z+dir*.05,o);
      if(q.t==='slide'){ // cortinas de linho e persianas de lâminas de madeira
        for(const e of[-1,1]){const cw=w*(.16+rnd()*.12),seg=Math.ceil(cw/.05),cg=new THREE.PlaneGeometry(cw,h-.05,seg,1),p=cg.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*38+u.i)*.045);cg.computeVertexNormals();K.add('curtain',cg,x+e*(w/2-cw/2),yb+h/2,z-dir*.32,o)}
        if(w<2.7&&!top){const sw=w*.5,sx=x+(rnd()<.5?-1:1)*(w/2-sw/2+.05),zz=out+.05;fr(sw,.04,.05,sx,yb+.05,zz);fr(sw,.04,.05,sx,yb+h,zz);for(let i=0;i*.075<sw-.03;i++)K.box('wood',.032,h-.04,.045,sx-sw/2+.03+i*.075,yb+h/2+.02,zz,{slot:s,b:.004,grain:1})}}
      const fs=fake+u.i;
      if(q.t!=='winhi'){ // interior visível atrás do vidro; estado próprio, para desaparecer durante a visita
        const dd=q.t==='slide'?4.6:3,zi=z-dir*(dd/2+.16),W=w+.9,hh=FH-.32,I=(a,b2,c2,r,m='inner')=>{const pg=new THREE.PlaneGeometry(a,b2);K.add(m,pg,...c2,{slot:fs,...r})};
        I(W,hh,[x,y+hh/2,z-dir*(dd+.14)],{ry:dir>0?0:Math.PI});I(dd,hh,[x-W/2,y+hh/2,zi],{ry:Math.PI/2});I(dd,hh,[x+W/2,y+hh/2,zi],{ry:-Math.PI/2});I(W,dd,[x,y+hh,zi],{rx:Math.PI/2});I(W,dd,[x,y+.02,zi],{rx:-Math.PI/2},'floor');
        if(q.t==='slide'){const wide=w>2.8;if(wide){K.box('fabric',Math.min(2.4,w*.6),.4,.9,x-.2,y+.25,z-2.5,{slot:fs,b:.06});K.box('fabric',Math.min(2.4,w*.6),.42,.2,x-.2,y+.62,z-2.9,{slot:fs,b:.06});K.box('wood',1,.32,.6,x-.1,y+.2,z-1.4,{slot:fs,b:.02})}else{K.box('fabric',1.5,.42,2,x,y+.35,z-3.4,{slot:fs,b:.07});K.box('wood',1.6,1,.08,x,y+.6,z-4.45,{slot:fs,b:.02})}
          K.add('lamp',new THREE.CylinderGeometry(.16,.22,.24,20),x+(wide?w*.36:.95),y+(wide?1.5:.8),z-3.6,{slot:fs})}}}
    // guarda de vidro com perfil inferior e corrimão
    const rz=f+bd-.09,rw=u.w-.28,np=Math.round(rw/1.5);K.box('metal',rw,.1,.07,u.x,y+.07,rz,{slot:s,b:.006});K.box('steel',rw,.035,.05,u.x,y+1.1,rz,{slot:s,b:.008});for(let i=0;i<np;i++)K.add('rail',new THREE.PlaneGeometry(rw/np-.02,.98),u.x-rw/2+rw/np*(i+.5),y+.6,rz,o);
    // terraço do último piso: pérgula em madeira
    if(top){const pw=u.w*.5,px=u.x-u.w*.2,py=y+FH-.42;K.box('plaster',u.w-.004,.24,1.7,u.x,y+FH-.12,f+.83,{slot:s,b:.02});K.box('wood',u.w-.3,.03,1.5,u.x,y+FH-.26,f+.8,o);for(const e of[-1,1]){K.box('metal',.09,FH-.5,.09,px+e*pw/2,y+(FH-.5)/2,f+bd-.35,o)}K.box('metal',pw+.09,.14,.09,px,py,f+bd-.35,o);for(let i=0;i<=pw/.24;i++)K.box('wood',.05,.12,bd-1.75,px-pw/2+i*.24,py+.01,f+1.6+(bd-1.75)/2,{slot:s,grain:1,b:.005})}
    // mobiliário e floreiras da varanda
    const lx=u.x+(rnd()-.62)*u.w*.42,lz=f+bd*(.4+rnd()*.1),tw=(rnd()-.5)*.5;K.box('concrete',1.5,.5,.42,u.x+(rnd()<.5?-1:1)*(u.w/2-1.1),y+.26,f+bd-.42,{slot:s,b:.02});
    for(const e of[-.62,.62]){K.box('wood',.62,.05,.6,lx+e,y+.33,lz,{slot:s});K.box('fabric',.56,.13,.54,lx+e,y+.42,lz,{slot:s,b:.04});K.box('fabric',.56,.4,.12,lx+e,y+.64,lz-.26,{slot:s,b:.04,rx:-.15});for(const a of[-1,1]){K.box('wood',.05,.56,.05,lx+e+a*.29,y+.29,lz+.27,o);K.box('wood',.05,.75,.05,lx+e+a*.29,y+.39,lz-.27,o);K.box('wood',.06,.035,.62,lx+e+a*.29,y+.58,lz,o)}}
    K.add('stone',new THREE.CylinderGeometry(.2,.17,.4,28),lx,y+.23,lz+.1,o);
    const gm=new THREE.CylinderGeometry(.035,.035,.012,14);for(const e of[-.3,.3])K.add('lamp',gm.clone(),u.x+e*u.w,y+FH-.335,f+bd*.5,o);
    // seleção: caixa invisível; sombras do simulador: mesmos volumes de antes
    const a=solid(u.w-.12,FH-.12,u.d,u.x,y+FH/2,u.zc,G),sl=solid(u.w-.12,.22,bd,u.x,y+.08,f+bd/2,G),l2=top?1.5:bd;solids.push(a,sl,solid(.2,FH-.1,l2,u.x-u.w/2+.1,y+FH/2,f+l2/2,G),solid(.2,FH-.1,l2,u.x+u.w/2-.1,y+FH/2,f+l2/2,G));
    if(top)solids.push(solid(u.w,.2,1.7,u.x,y+FH,f+.8,G));
    const h=solid(u.w,FH,u.d+bd,u.x,y+FH/2,u.zc+bd/2,G);h.userData={u,y:h.position.y};hits.push(h);u.hit=h}
  return {S,M,common,fake,solids,hits}}
