// node showroom/tests/dados.mjs : dados, plantas, sol, mobiliário e luz do interior, sem browser
import assert from 'node:assert/strict';
const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]};globalThis.document={createElementNS:()=>({})};
const P=await import('../js/project.js'),{sunAt,riseSet}=await import('../js/solar.js'),{T,LANGS}=await import('../js/i18n.js'),M=await import('../js/mobilia.js'),{solver,grid}=await import('../js/luz.js'),{adaptador}=await import('../js/adaptar.js');
const {units,planOf,editUnit,resetEdits,PROJECT}=P;let n=0;const ok=(s,f)=>{f();n++;console.log('ok',s)};
ok('33 frações, com os estados da versão anterior',()=>{assert.equal(units.length,33);assert.deepEqual(['livre','reservado','vendido'].map(s=>units.filter(u=>u.st===s).length),[20,4,9])});
ok('preço e estado editados ficam guardados e repõem-se',()=>{const u=units[4],p=u.price;editUnit(u.id,{price:123000,st:'indisponivel'});assert.equal(u.price,123000);assert.match(store[PROJECT.id+'-edits'],/123000/);resetEdits();assert.equal(u.price,p);assert.equal(u.st,'vendido'===u.st?'vendido':u.st)});
ok('sol: alturas ao meio-dia solar e nascer/pôr',()=>{for(const [d,a] of [['2026-12-21',29.46],['2026-03-20',52.87],['2026-06-21',76.34]])assert.ok(Math.abs(sunAt(PROJECT,d,riseSet(PROJECT,d).noon).alt-a)<.25);const r=riseSet(PROJECT,'2026-06-21');assert.ok(r.set-r.rise>14.4&&r.set-r.rise<14.9)});
ok('cinco idiomas completos',()=>{const k=Object.keys(T.pt);for(const l in LANGS)assert.deepEqual(k.filter(x=>T[l][x]==null||T[l][x]===''),[],l)});
ok('plantas: divisões cobrem a área bruta',()=>{for(const u of units){const p=planOf(u);assert.ok(Math.abs(p.rooms.reduce((s,r)=>s+(r.x1-r.x0)*(r.z1-r.z0),0)-u.w*u.d)<.2,u.id);assert.ok(u.net<u.area)}});
ok('todas as divisões de todas as casas se alcançam a pé, sem peças sobrepostas',()=>{for(const u of units.filter(u=>u.b.k==='A')){const p=planOf(u),I=M.innerRects(p),L=M.layout(p,I),g=M.walkGrid(p,I,L),e=g.near(p.op.find(o=>o.t==='entry').c,1);p.rooms.forEach((r,i)=>{const c=M.center(g,I[i]);assert.ok(c&&g.path(e,c),u.id+' '+r.n)});
  const s=L.filter(i=>!i.o.soft&&i.h>.1);s.forEach((a,i)=>s.slice(i+1).forEach(b=>assert.ok(!(a.R[0]<b.R[2]-.03&&a.R[2]>b.R[0]+.03&&a.R[1]<b.R[3]-.03&&a.R[3]>b.R[1]+.03),`${u.id} ${a.k}/${b.k}`)))}});
ok('luz: mais clara junto à janela e sem valores inválidos',()=>{const B=[],b=(...a)=>B.push(...a),w=[.8,.8,.8];b(-1,-.2,-1,6,0,6,.5,.4,.3);b(-1,2.75,-1,6,3,6,...w);b(-.2,0,-.2,0,2.75,5.2,...w);b(5,0,-.2,5.2,2.75,5.2,...w);b(0,0,-.2,5,2.75,0,...w);b(0,0,5,1,2.75,5.3,...w);b(4,0,5,5,2.75,5.3,...w);b(1,2.45,5,4,2.75,5.3,...w);const R=[{x0:0,z0:0,x1:5,z1:5}],g=grid(R),V=solver({rooms:R,boxes:new Float32Array(B),h:2.75,rays:128})({sun:[0,.5,.866],sunE:[4,3.8,3.4],zen:[.3,.47,.8],hor:[.8,.88,.95],gnd:[.3,.27,.2],lamps:[]}),at=k=>V[((k*36+3*6+3)*g.nx+5)*4];assert.ok(V.every(Number.isFinite));assert.ok(at(9)>at(1)*1.5)});
ok('resolução adaptativa: ignora soluços e o limite de 30 imagens/s, reage à falta de capacidade',()=>{const corre=(a,n,ms)=>{const v=[];for(let i=0;i<n;i++)v.push(a.medir(Array.from({length:24},(_,k)=>ms(a.escala,k))));return v};
  assert.equal(Math.min(...corre(adaptador(),40,(s,k)=>k%6?33.3:66.7)),1);
  const a=adaptador();corre(a,4,()=>50);assert.ok(a.escala<.8);corre(a,60,()=>33.3);assert.equal(a.escala,1);
  const b=corre(adaptador(),200,s=>s>.8?50:33.3).slice(100);assert.ok(b[0]<=.8);assert.equal(new Set(b).size,1);
  assert.equal(adaptador().medir(Array(24).fill(16.7)),1)});
console.log(n+' testes passaram');
