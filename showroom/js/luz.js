// Luz indireta do interior: por cada divisão, uma grelha de sondas recebe a luz do céu que entra pelos vãos
// e o sol refletido em paredes, chão e móveis (três ressaltos, por traçado de raios em caixas).
// Corre num Worker; também se importa diretamente nos testes. Unidades: irradiância, na escala das luzes do three.
const NY=6,PI=Math.PI;
export function grid(rooms,step=.55){let off=0,nx=0;const R=rooms.map(r=>{const a=Math.max(3,Math.ceil((r.x1-r.x0)/step)+1),b=Math.max(3,Math.ceil((r.z1-r.z0)/step)+1),o={nx:a,nz:b,off};off+=b;nx=Math.max(nx,a);return o});return{R,nx,nz:off,ny:NY}}
export function solver({rooms,boxes,h,rays=192}){
  const g=grid(rooms),n=boxes.length/9,P=[],L=.07,cell=(r,i,j,k)=>{const q=g.R[r];return((q.off+k)*NY+j)*g.nx+i};
  rooms.forEach((r,ri)=>{const q=g.R[ri];for(let k=0;k<q.nz;k++)for(let j=0;j<NY;j++)for(let i=0;i<q.nx;i++)P.push({r:ri,i,j,k,x:r.x0+L+(r.x1-r.x0-2*L)*i/(q.nx-1),y:.08+(h-.16)*j/(NY-1),z:r.z0+L+(r.z1-r.z0-2*L)*k/(q.nz-1)})});
  const inside=(x,y,z)=>{for(let i=0,o=0;i<n;i++,o+=9)if(x>boxes[o]&&x<boxes[o+3]&&y>boxes[o+1]&&y<boxes[o+4]&&z>boxes[o+2]&&z<boxes[o+5])return true;return false};P.forEach(p=>p.ok=!inside(p.x,p.y,p.z));
  let hA=0;const trace=(x,y,z,dx,dy,dz)=>{const ix=1/dx,iy=1/dy,iz=1/dz;let best=1e9,b=-1;for(let i=0,o=0;i<n;i++,o+=9){let a=(boxes[o]-x)*ix,c=(boxes[o+3]-x)*ix,ax=0;if(a>c){const t=a;a=c;c=t}let e=(boxes[o+1]-y)*iy,f=(boxes[o+4]-y)*iy;if(e>f){const t=e;e=f;f=t}if(e>a){a=e;ax=1}if(f<c)c=f;if(a>c)continue;e=(boxes[o+2]-z)*iz;f=(boxes[o+5]-z)*iz;if(e>f){const t=e;e=f;f=t}if(e>a){a=e;ax=2}if(f<c)c=f;if(a<=c&&a>1e-4&&a<best){best=a;b=i;hA=ax}}return b<0?-1:(trace.b=b,best)};
  const roomAt=(x,z)=>rooms.findIndex(r=>x>=r.x0-.13&&x<=r.x1+.13&&z>=r.z0-.35&&z<=r.z1+.35);
  // direções uniformes na esfera, com uma rotação diferente por sonda
  const D=[];for(let i=0;i<rays;i++){const y=1-2*(i+.5)/rays,s=Math.sqrt(1-y*y),a=i*2.399963;D.push([Math.cos(a)*s,y,Math.sin(a)*s])}
  const N=P.length*rays,hit=new Int32Array(N),nor=new Int8Array(N),pos=new Float32Array(N*3),dir=new Float32Array(N*3),alb=new Uint16Array(N);let c=0,seed=9;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const p of P){const a=rnd()*2*PI,ca=Math.cos(a),sa=Math.sin(a);for(const d of D){const dx=d[0]*ca-d[2]*sa||1e-9,dz=d[0]*sa+d[2]*ca||1e-9,dy=d[1]||1e-9;dir[c*3]=dx;dir[c*3+1]=dy;dir[c*3+2]=dz;if(p.ok){const t=trace(p.x,p.y,p.z,dx,dy,dz);if(t<0)hit[c]=-1;else{const x=p.x+dx*t,y=p.y+dy*t,z=p.z+dz*t;alb[c]=trace.b;nor[c]=hA===0?(dx>0?-1:1):hA===1?(dy>0?-2:2):dz>0?-3:3;pos[c*3]=x;pos[c*3+1]=y;pos[c*3+2]=z;const r=roomAt(x,z);hit[c]=r<0?-2:r+1}}c++}}
  // luz: {sun:[x,y,z] (local), sunE:[r,g,b], zen, hor, gnd, lamps:[{r,x,y,z,e:[r,g,b]}]}
  return function light(l){const size=g.nx*NY*g.nz,V=new Float32Array(size*6*3),face=n=>n>0?(n-1)*2:(-n-1)*2+1,direct=new Float32Array(N*3),up=l.sun[1]>.01;
    for(let i=0;i<N;i++){if(hit[i]===0)continue;const o=i*3;if(hit[i]===-1){const y=dir[o+1],k=Math.pow(Math.max(0,y),.5);for(let q=0;q<3;q++)direct[o+q]=y<0?l.gnd[q]:(l.hor[q]*(1-k)+l.zen[q]*k)*.86;continue}
      const nn=nor[i],ax=Math.abs(nn)-1,s=Math.sign(nn),x=pos[o]+(ax===0?s*.004:0),y=pos[o+1]+(ax===1?s*.004:0),z=pos[o+2]+(ax===2?s*.004:0),out=hit[i]===-2,co=s*l.sun[ax];let E0=0,E1=0,E2=0;
      if(up&&co>0&&trace(x,y,z,l.sun[0],l.sun[1],l.sun[2])<0){const w=co*(out?1:.86);E0=l.sunE[0]*w;E1=l.sunE[1]*w;E2=l.sunE[2]*w}
      if(out){const w=PI*(nn===2?.5:.35);E0+=l.hor[0]*w;E1+=l.hor[1]*w;E2+=l.hor[2]*w}
      for(const m of l.lamps){if(m.r!==hit[i]-1)continue;const vx=m.x-x,vy=m.y-y,vz=m.z-z,d2=vx*vx+vy*vy+vz*vz+.05,cs=s*(ax===0?vx:ax===1?vy:vz)/Math.sqrt(d2);if(cs>0){const w=cs/d2;E0+=m.e[0]*w;E1+=m.e[1]*w;E2+=m.e[2]*w}}
      const q=alb[i]*9;direct[o]=E0*boxes[q+6]/PI;direct[o+1]=E1*boxes[q+7]/PI;direct[o+2]=E2*boxes[q+8]/PI}
    const look=(i)=>{const r=hit[i]-1,q=g.R[r],R=rooms[r],o=i*3,a=Math.min(q.nx-1,Math.max(0,Math.round((pos[o]-R.x0)/(R.x1-R.x0)*(q.nx-1)))),b=Math.min(NY-1,Math.max(0,Math.round(pos[o+1]/h*(NY-1)))),k=Math.min(q.nz-1,Math.max(0,Math.round((pos[o+2]-R.z0)/(R.z1-R.z0)*(q.nz-1))));return(cell(r,a,b,k)*6+face(nor[i]))*3};
    const spread=()=>{ // sondas dentro de móveis copiam as vizinhas; depois um alisamento leve dentro da divisão
      for(let pass=0;pass<3;pass++){const W=V.slice(),okv=P.map(p=>p.ok||p.f);P.forEach((p,pi)=>{const q=g.R[p.r];let n=0;const s=new Float32Array(18),self=okv[pi];if(self&&pass<2)return;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++){const i=p.i+a,j=p.j+b,k=p.k+e;if(i<0||j<0||k<0||i>=q.nx||j>=NY||k>=q.nz)continue;const id=pi+a+b*q.nx+e*q.nx*NY;if(!okv[id])continue;const w=a||b||e?.5/(a*a+b*b+e*e):1.6,o=cell(p.r,i,j,k)*18;n+=w;for(let f=0;f<18;f++)s[f]+=W[o+f]*w}if(!n)return;if(!self)p.f=1;const o=cell(p.r,p.i,p.j,p.k)*18;for(let f=0;f<18;f++)V[o+f]=s[f]/n})}};
    const lampD=(p,o)=>{for(const m of l.lamps){if(m.r!==p.r)continue;const vx=m.x-p.x,vy=m.y-p.y,vz=m.z-p.z,d2=vx*vx+vy*vy+vz*vz+.12,d=Math.sqrt(d2);[vx,-vx,vy,-vy,vz,-vz].forEach((v,f)=>{if(v>0)for(let q=0;q<3;q++)V[o+f*3+q]+=m.e[q]*v/d/d2})}};
    const bounce=(last)=>{const S=new Float32Array(18),old=V.slice(),w=4*PI/rays;let c=0;for(const p of P){S.fill(0);for(let i=0;i<rays;i++,c++){if(!hit[c])continue;const o=c*3;let a=direct[o],b=direct[o+1],e=direct[o+2];if(hit[c]>0){const v=look(c),q=alb[c]*9;a+=old[v]*boxes[q+6]/PI;b+=old[v+1]*boxes[q+7]/PI;e+=old[v+2]*boxes[q+8]/PI}
        for(let ax=0;ax<3;ax++){const d=dir[o+ax],f=(ax*2+(d<0?1:0))*3,m=Math.abs(d)*w;S[f]+=a*m;S[f+1]+=b*m;S[f+2]+=e*m}}
        const o=cell(p.r,p.i,p.j,p.k)*18;for(let f=0;f<18;f++)V[o+f]=S[f];if(last)lampD(p,o)}P.forEach(p=>p.f=0);spread()};
    bounce();bounce();bounce();bounce(true);
    // textura 3D: x, (6 faces × altura), z
    const T=new Float32Array(g.nx*NY*6*g.nz*4);for(let k=0;k<g.nz;k++)for(let j=0;j<NY;j++)for(let i=0;i<g.nx;i++){const s=((k*NY+j)*g.nx+i)*18;for(let f=0;f<6;f++){const t=((k*NY*6+f*NY+j)*g.nx+i)*4;T[t]=V[s+f*3];T[t+1]=V[s+f*3+1];T[t+2]=V[s+f*3+2];T[t+3]=1}}return T}}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){let s=null;self.onmessage=({data:d})=>{if(d.scene)s=solver(d.scene);const t0=performance.now(),T=s(d.light);self.postMessage({id:d.id,T,ms:performance.now()-t0},[T.buffer])}}
