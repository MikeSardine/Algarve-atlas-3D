import * as THREE from '../vendor/three.js';
import {mergeGeometries} from '../vendor/core.js';
import {PROJECT} from './project.js';
import {tex,pbr,uTime,uSunDir,uSunCol,uNight} from './materials.js';
import {Kit,bevel} from './building.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c),PI=Math.PI;
export const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// terreno: desce de norte para o mar, a sul (+z)
export const H=(x,z)=>{const m=Math.max(smooth(70,110,Math.abs(x)),smooth(60,100,-z));return 9*(1-smooth(-45,70,z))+16*smooth(60,260,-z)-7*smooth(72,115,z+6*Math.sin(x*.035))+m*(Math.sin(x*.05)*Math.cos(z*.045)*1.4+Math.sin(x*.017+2)*Math.cos(z*.013)*3.5*smooth(70,200,Math.hypot(x,z)))};
const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
export const POOL={x:-1,z:47,w:25,d:6,y:H(-1,46)+.5};
const PAD=[34,13],podium=(x,z,m=0)=>PROJECT.blocks.some(b=>{const c=Math.cos(b.r),s=Math.sin(b.r),dx=x-b.x,dz=z-b.z,X=dx*c-dz*s,Z=dx*s+dz*c;return Math.abs(X)<17.6+m&&Z>-12.3-m&&Z<13.4+m});
// caminhos: [pontos, largura, material]
const PATHS=[[[[24,-46],[25,-20],[25,3]],2.4,'paving'],[[[-46,1],[-20,2.5],[-1,3],[25,3],[44,1]],2.4,'paving'],[[[-1,3],[-1,20],[-1,41]],3,'paving'],[[[-120,-46.4],[120,-46.4]],2.2,'paving'],[[[-160,-55.5],[160,-55.5]],6.6,'asphalt'],[[[-44,-50],[44,-50]],5.2,'asphalt'],[[[-24,2.4],[-23,9.8]],2,'paving'],[[[22,3],[20.4,6]],2,'paving']];
const distSeg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
const onPath=(x,z,m=0)=>PATHS.some(([p,w])=>p.slice(1).some((q,i)=>distSeg(x,z,p[i],q)<w/2+m));
const onPad=(x,z,m=0)=>Math.abs(x-POOL.x)<PAD[0]/2+m&&Math.abs(z-POOL.z)<PAD[1]/2+m;
const lawnAt=(x,z)=>Math.max(0,1-Math.hypot(Math.max(0,Math.abs(x+1)-46),Math.max(0,Math.abs(z-14)-42))/9);

export function terrain(sc,Q){
  const mat=new THREE.MeshStandardMaterial({roughness:1,vertexColors:true});
  const u={tG:{value:tex('grass_d',true)},tD:{value:tex('dry_d',true)},tS:{value:tex('sand_d',true)},nG:{value:tex('grassd_n')},nD:{value:tex('dry_n')}};
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform sampler2D tG,tD,tS,nG,nD;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.13+7.)*.3+vn(p*4.7+3.)*.2;}
vec3 two(sampler2D t,vec2 p,float n){return mix(texture2D(t,p).rgb,texture2D(t,mat2(.8,.6,-.6,.8)*p*.37+.3).rgb,n);}`)
    .replace('#include <color_fragment>',`float n1=fbm(vW.xz*.045),n2=fbm(vW.xz*.31+20.);vec3 g=two(tG,vW.xz*.22,.35+.3*n2);g=mix(vec3(dot(g,vec3(.3,.6,.1))),g,.62)*vec3(1.12,1.12,1.);
vec3 lawn=g*mix(vec3(1.75,1.95,1.25),vec3(2.35,2.3,1.4),n2*.8);vec3 wild=mix(two(tD,vW.xz*.17,.4)*vec3(1.75,1.7,1.5),g*vec3(2.5,2.35,1.5),smoothstep(.3,.6,n1*.65+n2*.35)*.85);
vec3 sand=two(tS,vW.xz*.12,.5)*vec3(1.75,1.75,1.8);vec3 col=mix(wild,lawn,smoothstep(.25,.75,vColor.r+(n2-.5)*.5));col=mix(col,sand,smoothstep(.3,.7,vColor.g+(n2-.5)*.35));col*=.82+.36*n1;diffuseColor.rgb*=col*(1.-.45*vColor.b);`)
    .replace('#include <normal_fragment_maps>',`vec3 mn=mix(texture2D(nD,vW.xz*.17).xyz,texture2D(nG,vW.xz*.3).xyz,vColor.r)*2.-1.;normal=normalize(normal+mat3(viewMatrix)*vec3(mn.x,0.,-mn.y)*.7);`)};
  const make=(w,d,cx,cz,nx,nz,hole)=>{const g=new THREE.PlaneGeometry(w,d,nx,nz);g.rotateX(-PI/2);g.translate(cx,0,cz);const p=g.attributes.position,c=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),dry=onPath(x,z,.5)?1:0;p.setY(i,H(x,z)-(onPad(x,z,-.6)||podium(x,z,-1.2)?2.2:0)-(hole&&Math.abs(x)<hole[0]&&z>hole[1]&&z<hole[2]?1.2:0));c[i*3]=lawnAt(x,z)*(dry?.6:1);c[i*3+1]=smooth(66,92,z+6*Math.sin(x*.035));c[i*3+2]=podium(x,z,.6)||onPad(x,z,.5)?1:0}
    g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;sc.add(m);return m};
  make(200,190,0,25,Q.low?100:200,Q.low?95:190);make(1500,640,0,-170,150,64,[96,-66,116]);
  // caminhos, estrada, lancis
  const M={paving:pbr('paving',2.4,{color:'#d3c5ad'}),asphalt:pbr('asphalt',4,{color:'#6f6e6c'}),curb:pbr('concrete',2,{color:'#cfcabf'}),stone:pbr('stone',2.4,{color:'#e8d9bd'}),white:new THREE.MeshStandardMaterial({color:'#e9e6de',roughness:.8}),metal:new THREE.MeshStandardMaterial({color:'#35312d',roughness:.5,metalness:.6})};
  M.asphalt.polygonOffset=M.paving.polygonOffset=true;M.paving.polygonOffsetFactor=-2;M.asphalt.polygonOffsetFactor=-1;
  const ribbon=(pts,w,y,mat,off=0,th=0)=>{const crv=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],0,p[1])),false,'centripetal'),L=crv.getLength(),n=Math.ceil(L/1),pos=[],uv=[],ix=[],K=Math.max(1,Math.round(w/1));let c=0;for(let i=0;i<=n;i++){const p=crv.getPointAt(i/n),t=crv.getTangentAt(i/n),N=V(-t.z,0,t.x);for(let j=0;j<=K;j++){const o=(j/K-.5)*w+off,x=p.x+N.x*o,z=p.z+N.z*o;pos.push(x,H(x,z)+y,z);uv.push(x,z);if(i&&j){const a=(i-1)*(K+1)+j-1,b=a+1,d=a+K+1,e=d+1;ix.push(a,b,d,b,e,d)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,mat);o.receiveShadow=true;sc.add(o)};
  PATHS.forEach(([p,w,m],i)=>ribbon(p,w,m==='asphalt'?.05:.09+i*.003,M[m]));
  const K=new Kit(),bar=(x0,z0,x1,z1,w,h,m,seg=2)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/seg));for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;K.box(m,L/n-.012,h,w,x,H(x,z)+h/2-.12,z,{ry:-Math.atan2(z1-z0,x1-x0),b:.02})}};
  bar(-120,-47.55,120,-47.55,.16,.3,'curb');bar(-160,-58.9,160,-58.9,.16,.3,'curb');for(let i=0;i<=16;i++)if(i%8)K.box('white',.1,.012,4.6,-42+i*5.25/2+0,H(0,-50)+.07,-50.1,{b:.002});else bar(-42+i*5.25/2,-52.6,-42+i*5.25/2,-47.7,1.1,.26,'curb',5);
  for(let x=-156;x<156;x+=8)K.box('white',3,.012,.12,x,H(x,-55.5)+.065,-55.5,{b:.002});
  // muros baixos de pedra que delimitam o jardim
  for(const s of[-1,1]){bar(s*47,-43,s*47,38,.4,.95,'stone',1.4);bar(s*47,-43,s*28,-43,.4,.95,'stone',1.4)}
  // iluminação exterior: balizadores ao longo dos caminhos
  const bol=[];for(const [p,w,m] of PATHS.slice(0,3)){const crv=new THREE.CatmullRomCurve3(p.map(q=>V(q[0],0,q[1])),false,'centripetal'),n=Math.floor(crv.getLength()/6);for(let i=0;i<=n;i++){const q=crv.getPointAt(i/n),t=crv.getTangentAt(i/n),s=i%2?1:-1;bol.push([q.x-t.z*s*(w/2+.3),q.z+t.x*s*(w/2+.3)])}}
  for(let x=-36;x<=36;x+=18)bol.push([x,-45]);
  const lampM=new THREE.MeshStandardMaterial({color:'#efe6d6'}),glowM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{n:uNight},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float n;void main(){float d=length(q);gl_FragColor=vec4(vec3(1.,.62,.3)*pow(max(0.,1.-d),2.4)*n*.5,1.);}'});
  lampM.onBeforeCompile=s=>{s.uniforms.uNight=uNight;s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(1.,.66,.36)*uNight*6.;')};
  const glow=new THREE.InstancedMesh(new THREE.PlaneGeometry(5,5).rotateX(-PI/2),glowM,bol.length),lamp=new THREE.InstancedMesh(bevel(.13,.09,.13,.01),lampM,bol.length),O=new THREE.Object3D();
  bol.forEach(([x,z],i)=>{const y=H(x,z);K.box('metal',.12,.62,.12,x,y+.3,z,{b:.008});O.position.set(x,y+.66,z);O.updateMatrix();lamp.setMatrixAt(i,O.matrix);O.position.y=y+.17;O.updateMatrix();glow.setMatrixAt(i,O.matrix);K.box('metal',.15,.025,.15,x,y+.72,z,{b:.004})});glow.renderOrder=4;sc.add(lamp,glow);
  K.build(M,sc);return{glow}}

// ---------- mar ----------
const WATERN=`uniform sampler2D nW;uniform float uT;vec3 wn(vec2 p,float s){vec3 a=texture2D(nW,p*.09+vec2(uT*.012,uT*.008)).xyz+texture2D(nW,mat2(.8,.6,-.6,.8)*p*.23-vec2(uT*.021,-uT*.013)).xyz-1.;return normalize(vec3(a.x*s,1.,-a.y*s));}`;
export function sea(sc){const g=new THREE.PlaneGeometry(6000,2600,1,1);g.rotateX(-PI/2);g.translate(0,0,1380);const m=new THREE.MeshStandardMaterial({color:'#0b4a5c',roughness:.16,envMapIntensity:1.1});
  m.onBeforeCompile=s=>{s.uniforms.nW={value:tex('water_n')};s.uniforms.uT=uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+WATERN).replace('#include <color_fragment>',`float sh=vW.z-(91.-6.*sin(vW.x*.035));float dist=length(cameraPosition-vW);diffuseColor.rgb=mix(vec3(.16,.42,.42),mix(vec3(.02,.2,.26),vec3(.01,.075,.13),smoothstep(20.,260.,sh)),smoothstep(0.,26.,sh));
float w1=sin(sh*.55-uT*.55+sin(vW.x*.08)*1.6+texture2D(nW,vW.xz*.013).x*6.);float foam=smoothstep(.9,1.,w1)*smoothstep(26.,4.,sh)*texture2D(nW,vW.xz*.16).y*1.3+smoothstep(3.2,.4,sh)*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86),clamp(foam,0.,.85));`)
     .replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*wn(vW.xz*.55,1.15/(1.+dist*.022)));').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.14,.42,smoothstep(40.,420.,length(cameraPosition-vW)));')};
  const o=new THREE.Mesh(g,m);o.position.y=-3.4;o.receiveShadow=true;sc.add(o);return o}

// ---------- piscina: refração analítica até às paredes e fundo, cáusticas e absorção com a profundidade ----------
export function pool(sc,Q){const G=new THREE.Group();G.position.set(POOL.x,POOL.y,POOL.z);sc.add(G);const {w,d}=POOL,[pw,pd]=PAD,K=new Kit(),M={deck:pbr('stone',2.6,{color:'#ecdfc6'}),stone:pbr('stone',2.4,{color:'#e6d6b8'}),wood:pbr('wood',1.4,{color:'#b98f63'}),fabric:new THREE.MeshStandardMaterial({color:'#efe8da',roughness:1,side:THREE.DoubleSide}),concrete:pbr('concrete',2,{color:'#ddd5c6'}),metal:new THREE.MeshStandardMaterial({color:'#3a3530',roughness:.5,metalness:.6})};
  // deck em quatro peças à volta do tanque, com capeamento
  const s=(W,D,x,z)=>{K.box('deck',W,.2,D,x,0,z);K.box('stone',W,2.6,D,x,-1.4,z)},ez=(pd-d)/2,ex=(pw-w)/2;s(pw,ez,0,-(d+ez)/2);s(pw,ez,0,(d+ez)/2);s(ex,d,-(w+ex)/2,0);s(ex,d,(w+ex)/2,0);
  for(const e of[-1,1]){K.box('concrete',w+.7,.06,.35,0,.125,e*(d/2+.175),{b:.015});K.box('concrete',.35,.06,d,e*(w/2+.175),.125,0,{b:.015})}
  // espreguiçadeiras e chapéus de sol
  for(let i=0;i<8;i++){const x=-12+i*3.4,z=4.95,o={b:.015};K.box('wood',.68,.05,1.95,x,.36,z,o);for(const a of[-.3,.3])for(const b of[-.85,.85])K.box('wood',.05,.3,.05,x+a,.2,z+b,o);K.box('fabric',.64,.09,1.35,x,.43,z-.28,{b:.035});K.box('fabric',.64,.09,.72,x,.6,z+.66,{b:.035,rx:-.55});K.box('fabric',.42,.09,.2,x,.79,z+.8,{b:.035,rx:-.55});
    if(i%2){const X=-10.3+i*3.4,c=new THREE.ConeGeometry(1.55,.42,8,3,true),p=c.attributes.position;for(let j=0;j<p.count;j++){const r=Math.hypot(p.getX(j),p.getZ(j));p.setY(j,p.getY(j)-Math.sin(r*2)*.05)}c.computeVertexNormals();K.add('fabric',c,X,2.42,4.7);K.add('wood',new THREE.CylinderGeometry(.03,.03,2.5,12),X,1.32,4.7);K.add('concrete',new THREE.CylinderGeometry(.26,.3,.12,24),X,.16,4.7)}
    else if(i%4===0){K.add('concrete',new THREE.CylinderGeometry(.19,.16,.36,24),x+1.05,.29,5.2)}}
  // duche exterior e floreiras
  K.box('stone',.5,2.2,.18,-15.4,1.2,-4.6);K.box('metal',.03,.03,.42,-15.4,2.1,-4.32,{b:.004});for(const x of[-15.6,15.6])K.box('concrete',1.1,.62,4.4,x,.4,3.6,{b:.03});
  K.build(M,G);
  const m=new THREE.MeshPhysicalMaterial({color:'#000',roughness:.045,ior:1.33});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{nW:{value:tex('water_n')},uT:uTime,uSD:uSunDir,uSC:uSunCol,uN:uNight,uB:{value:new THREE.Vector3(w/2,1.45,d/2)}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;varying vec3 vWp;uniform vec3 uSD,uSC,uB;uniform float uN;${WATERN}
float caus(vec2 p){float c=0.;vec2 q=p*1.5;float t=uT*.55;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*1.3+t+f),cos(q.x*1.2-t*.8+f*1.7))*.62;c+=1./(1.+22.*abs(sin(q.x+f)*cos(q.y-f)));}return pow(c/3.,1.5)*3.;}
vec3 tileC(vec2 p){vec2 g=abs(fract(p/.15)-.5);float j=smoothstep(.5,.455,max(g.x,g.y));vec2 id=floor(p/.15);float r=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);return mix(vec3(.62,.66,.62),mix(vec3(.52,.68,.68),vec3(.66,.78,.75),r),mix(j,.9,smoothstep(.0,.06,fwidth(p.x))));}`)
     .replace('#include <normal_fragment_maps>','vec3 wN=wn(vP.xz*1.9,.62);normal=normalize(mat3(viewMatrix)*wN);')
     .replace('#include <emissivemap_fragment>',`vec3 I=normalize(vWp-cameraPosition),T=refract(I,wN,.75);vec3 tt=(sign(T)*uB-vec3(vP.x,0.,vP.z))/T;tt.y=(-uB.y-.0)/min(T.y,-.001);float tm=min(tt.y,min(tt.x,tt.z));vec3 hp=vec3(vP.x,0.,vP.z)+T*tm;vec2 tuv=tm==tt.y?hp.xz:tm==tt.x?hp.zy:hp.xy;
float dep=-hp.y;vec3 sl=refract(-uSD,vec3(0.,1.,0.),.75);vec2 cp=hp.xz-sl.xz/min(sl.y,-.2)*(-hp.y);float cs=caus(cp);vec3 lit=uSC*max(uSD.y,0.)*(tm==tt.y?.62:.4)*(.5+cs*1.05)+vec3(.55,.75,.9)*(.12+.3*smoothstep(-.05,.5,uSD.y))+vec3(.55,.95,1.)*uN*.9*(.7+.5*cs);
vec3 ab=exp(-vec3(.42,.085,.07)*(tm+dep*.8));totalEmissiveRadiance+=tileC(tuv)*lit*ab*.42;`)};
  const g=new THREE.PlaneGeometry(w,d);g.rotateX(-PI/2);const o=new THREE.Mesh(g,m);o.position.y=.03;G.add(o);return o}

// ---------- vegetação mediterrânica ----------
// Cartões de folhagem fotográfica com normais esféricas, para a copa receber luz como um volume.
const CELL={olive:0,carob:1,pine:2,cypress:3,palm:4,bush:5,boug:6,lav:7};
function cards(pts,cell,size,centre,r){const pos=[],nor=[],uv=[],col=[],ix=[],u0=cell%4/4,v0=1-(Math.floor(cell/4)+1)/2,q=new THREE.Quaternion(),m=new THREE.Vector3();
  pts.forEach(({p,out,s=1,ao=1},i)=>{const up=out.clone().normalize(),a=r()*PI*2,side=V(Math.cos(a),0,Math.sin(a)).cross(up).normalize();if(side.lengthSq()<.1)side.set(1,0,0);const S=size*s,b=pos.length/3,base=p.clone().addScaledVector(up,-S*.35);
    for(const [x,y] of[[-.5,0],[.5,0],[.5,1],[-.5,1]]){m.copy(base).addScaledVector(side,x*S).addScaledVector(up,y*S);pos.push(m.x,m.y,m.z);const n=m.clone().sub(centre).normalize().lerp(V(0,1,0),.25).normalize();nor.push(n.x,n.y,n.z);uv.push(u0+(x+.5)*.25*.98+.0025,v0+y*.5*.985+.004);col.push(ao,ao,ao)}ix.push(b,b+1,b+2,b,b+2,b+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);return g}
function limb(a,b,r0,r1,bend=0,seg=5,rad=8){const mid=a.clone().lerp(b,.5).add(V(bend,0,bend*.6)),c=new THREE.QuadraticBezierCurve3(a,mid,b),g=new THREE.TubeGeometry(c,seg,1,rad),p=g.attributes.position;for(let i=0;i<=seg;i++){const q=c.getPointAt(i/seg),r=r0+(r1-r0)*i/seg;for(let j=0;j<=rad;j++){const k=i*(rad+1)+j,w=1+.12*Math.sin(j*2.4+i);p.setXYZ(k,q.x+(p.getX(k)-q.x)*r*w,q.y+(p.getY(k)-q.y)*r*w,q.z+(p.getZ(k)-q.z)*r*w)}}g.computeVertexNormals();return g}
function species(kind,seed,lod){const r=rng(seed*7919+13),L=[],B=[],lo=lod?.22:1;let size,centre;
  const blobs=(cs,n)=>{for(const [c,R] of cs)for(let i=0;i<n*lo;i++){const d=V(r()*2-1,r()*1.7-.7,r()*2-1).normalize(),f=.55+.45*Math.cbrt(r());const p=c.clone().add(d.clone().multiply(R).multiplyScalar(f));L.push({p,out:d.clone().add(V((r()-.5)*.8,.35,(r()-.5)*.8)),s:(.75+r()*.5)*(lod?1.9:1),ao:Math.min(1.1,.62+.3*f*f+.22*(d.y*.5+.5))})}};
  if(kind==='olive'){size=.95;centre=V(0,2.6,0);const h=1.15+r()*.3;B.push(limb(V(0,-.2,0),V(.12,h,0),.27,.19,.12));const cs=[];for(let i=0;i<5;i++){const a=i*1.257+r(),e=V(Math.cos(a)*(.95+r()*.35),2.2+r()*.9,Math.sin(a)*(.95+r()*.35));B.push(limb(V(.1,h-.1,0),e,.13,.035,.15,5,6));cs.push([e.clone().add(V(0,.25,0)),V(1,.8,1)])}cs.push([V(0,3.25,0),V(1.05,.8,1.05)]);blobs(cs,52)}
  if(kind==='carob'){size=1.35;centre=V(0,3,0);B.push(limb(V(0,-.2,0),V(0,1.5,0),.38,.28,.1));const cs=[];for(let i=0;i<7;i++){const a=i*.9+r(),R=1.7+r()*.6,e=V(Math.cos(a)*R,2.6+r()*1,Math.sin(a)*R);B.push(limb(V(0,1.3,0),e,.18,.05,.2,5,6));cs.push([e,V(1.35,1.15,1.35)])}cs.push([V(0,4.1,0),V(1.8,1,1.8)]);blobs(cs,62)}
  if(kind==='pine'){size=1.25;centre=V(0,5.6,0);const h=5.6;B.push(limb(V(0,-.3,0),V(.25,h,.1),.3,.17,.35,8));const cs=[];for(let i=0;i<9;i++){const a=i*.7+r()*.5,R=1.5+r()*1.5,e=V(.25+Math.cos(a)*R,h+1+r()*.4,.1+Math.sin(a)*R);B.push(limb(V(.2,h-.5,.1),e,.1,.03,.1,5,5));cs.push([e.clone().add(V(0,.25,0)),V(1.25,.5,1.25)])}cs.push([V(.2,h+1.7,0),V(2,.5,2)]);blobs(cs,46)}
  if(kind==='cypress'){size=.85;centre=V(0,3.5,0);B.push(limb(V(0,-.2,0),V(0,1.2,0),.12,.1));const h=7.2;for(let i=0;i<430*lo;i++){const t=Math.pow(r(),.85),y=.35+t*h,R=.68*Math.pow(Math.sin(PI*Math.min(1,.12+t*.88)),.6)*(1-.55*t),a=r()*PI*2,f=.75+.3*r();L.push({p:V(Math.cos(a)*R*f,y,Math.sin(a)*R*f),out:V(Math.cos(a)*.42,1,Math.sin(a)*.42),s:(.8+r()*.4)*(1-.35*t)*(lod?1.8:1),ao:.45+.5*f*(.6+.4*r())})}}
  if(kind==='bush'||kind==='boug'||kind==='lav'){size=kind==='lav'?.75:.85;centre=V(0,-.2,0);const n=(kind==='lav'?16:46)*(lod?.4:1);for(let i=0;i<n;i++){const a=r()*PI*2,R=Math.sqrt(r())*(kind==='lav'?.25:.55),t=r();L.push({p:V(Math.cos(a)*R,.28+(kind==='lav'?0:t*.55*(1-R)),Math.sin(a)*R),out:V(Math.cos(a)*R*1.3,.9,Math.sin(a)*R*1.3),s:.8+r()*.45,ao:.5+.5*Math.max(t,R)})}}
  let leaves;
  if(kind==='palm'){const h=5.6;B.push(limb(V(0,-.2,0),V(.35,h,0),.24,.17,.3,14,10));const pos=[],nor=[],uv=[],col=[],ix=[],N=lod?18:34,sg=lod?4:8;for(let i=0;i<N;i++){const a=i*2.39996,el=1.25-1.75*(i/N),Lf=2.6+r()*.5,b0=pos.length/3,dir=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),0,Math.cos(a));let p=V(.35,h,0),an=el;for(let j=0;j<=sg;j++){const t=j/sg,wd=.62*Math.sin(PI*Math.min(1,.2+t*.8));for(const e of[-1,1]){pos.push(p.x+side.x*e*wd,p.y-Math.abs(e)*wd*.28,p.z+side.z*e*wd);const n=V(dir.x*.3+side.x*e*.45,.9,dir.z*.3+side.z*e*.45).normalize();nor.push(n.x,n.y,n.z);uv.push((e*.36*Math.sin(PI*Math.min(1,.2+t*.8))/.95+.5)*.25,.004+t*.485);const c=.6+.4*(1-i/N);col.push(c,c,c)}if(j<sg){const k=b0+j*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}an-=.2*(1+t)*8/sg*.8;p=p.clone().add(V(dir.x*Math.cos(an),Math.sin(an),dir.z*Math.cos(an)).multiplyScalar(Lf/sg))}}
    leaves=new THREE.BufferGeometry();for(const [n,a,s] of[['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])leaves.setAttribute(n,new THREE.Float32BufferAttribute(a,s));leaves.setIndex(ix)}
  else leaves=cards(L,CELL[kind],size,centre,r);
  return{leaves,bark:B.length?mergeGeometries(B):null}}
const windy=(m,depth)=>{const prev=m.onBeforeCompile;m.onBeforeCompile=s=>{prev?.(s);s.uniforms.uT=uTime;s.uniforms.uSD=uSunDir;s.uniforms.uSC=uSunCol;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>',`#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;float wk=min(1.,position.y*.22);transformed.xz+=wk*(vec2(sin(uT*.9+ip.x*.15+position.y*.5),cos(uT*.7+ip.z*.17))*.045+vec2(sin(uT*3.1+position.x*4.+ip.z),cos(uT*2.7+position.z*4.))*.014);\n#endif`);
    if(!depth)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSD,uSC;').replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection[^;]+;/,'float faceDirection=1.;')).replace('#include <emissivemap_fragment>','float tr=pow(max(0.,dot(normalize(vViewPosition),-normalize(mat3(viewMatrix)*uSD))),2.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.15,.5)*uSC*(.018+.11*tr)*max(0.,uSD.y+.1);')};return m};
export function vegetation(sc,Q){const r=rng(7),at={},put=(k,x,z,s=1,dy=0)=>{const near=Math.hypot(x,z-5)<82;(at[k+(near&&!Q.low?'':'~')]??=[]).push([x,z,s*(.85+r()*.32),r()*PI*2,dy,r()])};
  const free=(x,z,m)=>!podium(x,z,m)&&!onPath(x,z,m*.8)&&!onPad(x,z,m);
  // composição do jardim
  for(let i=0;i<7;i++)for(const s of[-1,1])put('cypress',-1+s*2.7,7.5+i*4.7,.72+.1*(i%2));
  for(const [x,z] of[[-10,7],[9,6.5],[13,-3],[-14,-3.5],[32,-8],[-32,-14],[-38,-2],[38,6],[-8,36],[7,37]])put('olive',x,z,1.15);
  for(const [x,z] of[[33,-26],[-31,-30],[43,30],[-46,-6],[60,10]])put('carob',x,z,1.1);
  for(const [x,z] of[[42,-14],[-43,-20],[50,48],[30,58],[-58,64]])put('pine',x,z,1.15);
  for(const [x,z] of[[-20.5,45],[-20.5,50.5],[18.8,44.5],[18.8,50.8],[-15,57],[13,57.4]])put('palm',x,z,1);
  for(let i=0;i<14;i++)put('palm',-45+i*7+r()*2,-61.5+r(),.95);
  // canteiros nas plataformas e na piscina, sebes e floridas
  for(const b of PROJECT.blocks){const c=Math.cos(b.r),s=Math.sin(b.r),w=(X,Z)=>[b.x+X*c+Z*s,b.z-X*s+Z*c];for(let i=0;i<30;i++){const X=-16.6+i*1.14;if(Math.abs(X)<2.2)continue;const [x,z]=w(X,12.7+r()*.4);put(i%7===3?'boug':i%3?'bush':'lav',x,z,1.05+r()*.3)}for(const e of[-1,1])for(let i=0;i<14;i++){const [x,z]=w(e*18.2,-7+i*1.4);put(i%4?'bush':'lav',x,z,1.1)}}
  for(let i=0;i<26;i++)for(const s of[-1,1])put('lav',-1+s*(1.95+r()*.25),6+i*1.28,.8);
  for(const x of[-15.6,15.6])for(let i=0;i<5;i++)put(i%2?'boug':'bush',POOL.x+x,POOL.z+1.8+i*.9,.75,POOL.y+.55-H(POOL.x+x,POOL.z+1.8+i*.9));
  for(let i=0;i<34;i++)put(i%3?'bush':'lav',-19+i*1.1,POOL.z-7.4-r()*.5,1);
  for(let i=0;i<60;i++){const s=i%2?1:-1;put(i%5?'bush':'boug',s*46.1,-42+i*1.35,1.25+r()*.4)}
  for(const b of PROJECT.blocks){const c=Math.cos(b.r),s=Math.sin(b.r);for(const e of[-1,1])for(const [k,Z,z] of[['cypress',-3.4,.8],['cypress',-1.2,.92],['cypress',1,.78],['olive',5.5,.8]]){const X=e*20.2;put(k,b.x+X*c+Z*s,b.z-X*s+Z*c,z)}}
  // envolvente: sequeiro algarvio com alfarrobeiras, oliveiras e pinheiros
  let n=0,g=0;const far=Q.trees;while(n<far&&g++<9000){const near=n<far*.22,fr=r(),x=(r()-.5)*(near?150:fr<.72?430:1000),z=near?r()*128-66:64-r()*(fr<.72?240:460);if(z>66-6*Math.sin(x*.035)||(z>-64&&Math.abs(x)<49&&z<62)||z>-61&&z<-44||x<-46&&z>4&&x>-125||!free(x,z,2.5))continue;const q=r();put(q<.36?'olive':q<.62?'carob':q<.8?'pine':'bush',x,z,q<.8?.95+r()*.5:1.6+r()*1.2);n++}
  const f=tex('foliage',true);f.anisotropy=4;const leafM=windy(new THREE.MeshStandardMaterial({map:f,alphaTest:.42,roughness:.92,side:THREE.DoubleSide,vertexColors:true,envMapIntensity:1.35})),barkM=pbr('bark',1,{color:new THREE.Color(1.9,1.75,1.55)});barkM.map.repeat.set(2,1);
  if(Q.a2c)leafM.alphaToCoverage=true;const dep=windy(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:f,alphaTest:.42,side:THREE.DoubleSide}),true);
  const O=new THREE.Object3D(),tint=new THREE.Color();let tris=0;
  for(const key in at){const lod=key.endsWith('~'),k=key.replace('~',''),nv=lod?1:3;for(let v=0;v<nv;v++){const list=at[key].filter((_,i)=>i%nv===v);if(!list.length)continue;const sp=species(k,v+1+k.length*3,lod);for(const [geo,mat,leaf] of[[sp.leaves,leafM,1],[sp.bark,barkM,0]]){if(!geo)continue;const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(([x,z,s,a,dy,q],i)=>{O.position.set(x,H(x,z)+dy-.03,z);O.rotation.set((q-.5)*.08,a,(q-.5)*.07);O.scale.set(s,s*(.92+q*.18),s);O.updateMatrix();im.setMatrixAt(i,O.matrix);if(leaf)im.setColorAt(i,tint.setRGB(1.02+q*.32,1.06+q*.2,.92+q*.12))});im.castShadow=!lod||k!=='bush';im.receiveShadow=true;if(leaf)im.customDepthMaterial=dep;im.computeBoundingSphere();sc.add(im);tris+=(geo.index.count/3)*list.length}}}
  // relva: tufos junto aos edifícios, só nos níveis altos
  if(Q.grass){const g1=new THREE.PlaneGeometry(.55,.26);g1.translate(0,.12,0);const g2=g1.clone().rotateY(PI/2),gg=mergeGeometries([g1,g2]),n=gg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);gg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n.count*3).fill(1),3));const gm=windy(new THREE.MeshStandardMaterial({map:tex('grass',true),alphaTest:.35,side:THREE.DoubleSide,roughness:1,vertexColors:true,envMapIntensity:.7}));if(Q.a2c)gm.alphaToCoverage=true;const im=new THREE.InstancedMesh(gg,gm,Q.grass);let i=0,t=0;while(i<Q.grass&&t++<Q.grass*5){const wild=r()<.22,x=wild?(r()-.5)*230:(r()-.5)*92-1,z=wild?r()*160-66:r()*84-40;if(!free(x,z,.25)||wild&&(lawnAt(x,z)>.4||z>78||z>-60&&z<-46))continue;O.position.set(x,H(x,z)-.02,z);O.rotation.set(0,r()*PI,0);O.scale.set(.8+r()*.6,.55+r()*.75,.8+r()*.6);if(wild)O.scale.multiplyScalar(1+r()*.6);O.updateMatrix();im.setMatrixAt(i,O.matrix);const q=r();im.setColorAt(i,wild?tint.setRGB(2.3+q*.7,2+q*.5,1.35+q*.4):tint.setRGB(1.05+q*.5,1.15+q*.35,.85+q*.25));i++}im.count=i;im.receiveShadow=true;im.computeBoundingSphere();sc.add(im);tris+=i*4}
  return{tris}}
// ---------- automóveis: carroçaria por perfil lateral, vidros, rodas ----------
export function cars(sc){const prof=[[-2.2,.32],[-2.24,.62],[-2.1,.86],[-1.35,.96],[-.72,1.36],[.72,1.4],[1.5,1.02],[2.12,.94],[2.2,.6],[2.16,.3]],shape=new THREE.Shape();shape.moveTo(-2.1,.24);shape.splineThru(prof.map(p=>new THREE.Vector2(...p)));shape.lineTo(2.05,.24);for(const x of[1.35,-1.35]){shape.lineTo(x+.38,.24);shape.absarc(x,.33,.385,-.24,PI+.24,false);shape.lineTo(x-.38,.24)}shape.closePath();
  const body=new THREE.ExtrudeGeometry(shape,{depth:1.5,bevelEnabled:true,bevelSize:.09,bevelThickness:.14,bevelSegments:4,curveSegments:14});body.translate(0,0,-.75);const taper=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),t=Math.max(0,y-.85)/.55;p.setZ(i,p.getZ(i)*(1-k*t));}g.computeVertexNormals();return g};taper(body,.24);
  const ws=new THREE.Shape();ws.moveTo(-1.18,.98);ws.quadraticCurveTo(-.8,1.3,-.6,1.33);ws.quadraticCurveTo(.1,1.4,.66,1.35);ws.lineTo(1.3,1.02);ws.closePath();const gl=taper(new THREE.ExtrudeGeometry(ws,{depth:1.83,bevelEnabled:false}).translate(0,0,-.915),.235);
  const wh=new THREE.CylinderGeometry(.325,.325,.22,28).rotateX(PI/2),rim=new THREE.CylinderGeometry(.215,.215,.23,20).rotateX(PI/2),G=new THREE.InstancedMesh(body,new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.42,metalness:.35,clearcoat:1,clearcoatRoughness:.06}),9),W=new THREE.InstancedMesh(gl,new THREE.MeshStandardMaterial({color:'#0b0e10',roughness:.06,envMapIntensity:1.4}),9),T=new THREE.InstancedMesh(wh,new THREE.MeshStandardMaterial({color:'#151515',roughness:.9}),36),Ri=new THREE.InstancedMesh(rim,new THREE.MeshStandardMaterial({color:'#a9acad',roughness:.35,metalness:.9}),36),Li=new THREE.InstancedMesh(bevel(.05,.1,.36,.02),new THREE.MeshStandardMaterial({color:'#e8edf0',roughness:.1}),18);
  const O=new THREE.Object3D(),P=new THREE.Object3D(),cols=['#e7e6e2','#2a2d30','#8b9094','#1f2f38','#d8d3c8','#5b5f61','#3a2b27','#f0efeb','#6f7a74'].map(C);P.add(O);
  [-39.4,-34.1,-28.9,-18.4,-7.9,-2.6,7.9,18.4,31.5].forEach((x,i)=>{P.position.set(x,H(x,-50)+.06,-50.2);P.rotation.y=(i%3?1:-1)*PI/2+.02*(i%4-1.5);P.updateMatrix();G.setMatrixAt(i,P.matrix);W.setMatrixAt(i,P.matrix);G.setColorAt(i,cols[i]);let j=0;for(const a of[-1.35,1.35])for(const b of[-.8,.8]){O.position.set(a,.325,b);O.updateMatrix();const m=P.matrix.clone().multiply(O.matrix);T.setMatrixAt(i*4+j,m);Ri.setMatrixAt(i*4+j++,m)}[-.62,.62].forEach((b,q)=>{O.position.set(2.2,.68,b);O.updateMatrix();Li.setMatrixAt(i*2+q,P.matrix.clone().multiply(O.matrix))})});
  for(const o of[G,W,T,Ri,Li]){o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();sc.add(o)}}
