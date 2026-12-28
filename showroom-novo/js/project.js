// ---------- Um projeto = este bloco. Para um cliente novo, muda-se só isto. ----------
export const PROJECT={
  id:'demo-alfarrobeira',name:'Quinta da Alfarrobeira',lat:37.1,lon:-8.1,tz:'Europe/Lisbon',
  demo:true, // projeto fictício: a interface avisa sempre
  sub:{pt:'33 casas viradas ao mar. Projeto fictício de demonstração.',en:'33 homes facing the sea. Fictional demo project.',fr:'33 logements face à la mer. Projet fictif de démonstration.',es:'33 viviendas frente al mar. Proyecto ficticio de demostración.',de:'33 Wohnungen mit Blick aufs Meer. Fiktives Demoprojekt.'},
  whatsapp:'', // número do comercial, só algarismos com indicativo
  blocks:[{k:'A',x:-24,z:22,r:.16},{k:'B',x:22,z:18,r:-.14},{k:'C',x:-2,z:-22,r:0}],
  // [tipologia, largura m] por piso; o último piso é recuado
  floors:[[['T3',12],['T1',7],['T2',10]],[['T3',12],['T1',7],['T2',10]],[['T3',12],['T1',7],['T2',10]],[['T3',12],['T4',17]]],
  eurM2:4200,vendido:['A-0.1','A-1.1','A-1.2','A-3.2','B-0.3','B-1.2','B-2.1','C-0.2','C-3.1'],reservado:['A-2.3','B-3.1','C-1.1','C-2.2'],
  // Dados opcionais por fração (energia, estacionamento, arrecadação, vista, conclusão). Só aparece na ficha o que existir aqui.
  extra:{},
  // Modelos profissionais GLB por bloco, em metros, com a origem no centro da base: {A:'assets/models/bloco-a.glb'}
  models:{},
  // Conteúdo real por casa, exportado do estúdio: {'A-3.2':'media/A-3.2/'}
  media:{},
  // Página da sala de demonstração fotorrealista, fictícia, em relação a esta página: '../sala/'. Vazio: o botão não aparece
  sala:'../sala/'
};
export const FH=3.15,DEP=11,BAL=2.4,STATES=['livre','reservado','vendido','indisponivel'];
const KEY=PROJECT.id+'-edits';
export const units=[];
for(const b of PROJECT.blocks)PROJECT.floors.forEach((f,fl)=>{const top=fl===PROJECT.floors.length-1;let x=-f.reduce((s,u)=>s+u[1],0)/2;f.forEach(([t,w],i)=>{const d=top?DEP-1.5:DEP,id=`${b.k}-${fl}.${i+1}`,area=Math.round(w*d);
  units.push({i:units.length,id,b,t,fl,w,d,top,x:x+w/2,zc:top?-.75:0,bd:top?BAL+1.5:BAL,area,bal:Math.round((w-.6)*(top?BAL+1.5:BAL)),price:Math.round(area*PROJECT.eurM2*(1+fl*.06+(b.k==='C'?-.05:0))/5000)*5000,st:PROJECT.vendido.includes(id)?'vendido':PROJECT.reservado.includes(id)?'reservado':'livre',...PROJECT.extra[id]});x+=w})});
units.forEach(u=>u.front=u.zc+u.d/2);
const base=new Map(units.map(u=>[u.id,{price:u.price,st:u.st}]));
let edits={};try{edits=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
export const applyEdits=()=>units.forEach(u=>Object.assign(u,base.get(u.id),edits[u.id]));applyEdits();
export function editUnit(id,p){edits[id]={...edits[id],...p};try{localStorage.setItem(KEY,JSON.stringify(edits))}catch{}applyEdits()}
export function resetEdits(){edits={};try{localStorage.removeItem(KEY)}catch{}applyEdits()}

// ---------- Plantas ilustrativas por tipologia (x: oeste→este, z: norte→sul, metros) ----------
// divisão: [nome, x0,z0,x1,z1] · vão: [eixo da parede h|v, posição, centro, largura, tipo]
const P={
T1:{d:11,rooms:[['kitchen',4.4,0,7,3.4],['bath',2.2,0,4.4,3.4],['hall',0,0,2.2,3.4],['corridor',0,3.4,3.2,4.7],['bed1',0,4.7,3.2,11],['living',3.2,3.4,7,11]],
 op:[['h',0,1.1,1,'entry'],['h',0,3.3,.7,'winhi'],['h',0,5.7,1.6,'win'],['h',3.4,1.1,1.6,'open'],['h',3.4,5.7,2.3,'open'],['v',2.2,2.6,.8,'door'],['v',3.2,4.05,1,'open'],['h',4.7,2.4,.8,'door'],['h',11,1.6,1.9,'slide'],['h',11,5.1,3.2,'slide']]},
T2:{d:11,rooms:[['kitchen',0,0,3.2,4.2],['hall',3.2,0,5,4.2],['bath',5,0,7.2,2.7],['storage',5,2.7,7.2,4.2],['bath2',7.2,0,10,2.7],['closet',7.2,2.7,10,5.4],['corridor',4.2,4.2,7.2,5.4],['living',0,4.2,4.2,11],['bed2',4.2,5.4,7.2,11],['bed1',7.2,5.4,10,11]],
 op:[['h',0,4.1,1,'entry'],['h',0,1.6,1.8,'win'],['h',0,6.1,.7,'winhi'],['h',0,8.6,.9,'winhi'],['h',4.2,1.6,2.8,'open'],['h',4.2,3.7,.8,'open'],['h',4.2,4.6,.7,'open'],['v',5,1.6,.8,'door'],['h',4.2,6.1,.8,'door'],['v',4.2,4.8,.9,'open'],['v',7.2,4.8,.8,'door'],['h',2.7,8.6,.8,'door'],['h',5.4,9,.9,'open'],['h',5.4,6,.8,'door'],['h',11,2.1,3.3,'slide'],['h',11,5.7,1.8,'slide'],['h',11,8.6,1.8,'slide']]},
T3:{d:11,rooms:[['kitchen',0,0,3.4,4.2],['hall',3.4,0,5,4.2],['bath',5,0,6.9,4.2],['bed3',6.9,0,9.9,4.2],['bath2',9.9,0,12,3.2],['closet',9.9,3.2,12,5.4],['corridor',5,4.2,9.9,5.4],['living',0,4.2,5,11],['bed2',5,5.4,8.2,11],['bed1',8.2,5.4,12,11]],
 op:[['h',0,4.2,1,'entry'],['h',0,1.7,1.9,'win'],['h',0,6,.7,'winhi'],['h',0,8.4,1.6,'win'],['h',0,11,.8,'winhi'],['h',4.2,1.7,3,'open'],['h',4.2,4.2,1.1,'open'],['v',5,4.8,.9,'open'],['h',4.2,6,.8,'door'],['h',4.2,8.4,.8,'door'],['v',9.9,4.8,.8,'door'],['h',3.2,11,.8,'door'],['h',5.4,11,.9,'open'],['h',5.4,6,.8,'door'],['h',11,2.5,4,'slide'],['h',11,6.6,1.9,'slide'],['h',11,10.1,2.5,'slide']]},
T4:{d:9.5,rooms:[['kitchen',0,0,4.4,3.8],['hall',4.4,0,6.6,3.8],['bath',6.6,0,8.8,3.8],['bed4',8.8,0,12,3.8],['bath3',12,0,14,3.8],['bath2',14,0,17,2.4],['closet',14,2.4,17,5],['corridor',7,3.8,14,5],['living',0,3.8,7,9.5],['bed2',7,5,10.2,9.5],['bed3',10.2,5,13.2,9.5],['bed1',13.2,5,17,9.5]],
 op:[['h',0,5.5,1.1,'entry'],['h',0,2.2,2.2,'win'],['h',0,7.7,.7,'winhi'],['h',0,10.4,1.6,'win'],['h',0,13,.7,'winhi'],['h',0,15.5,.9,'winhi'],['h',3.8,2.2,3.8,'open'],['h',3.8,5.5,1.6,'open'],['v',7,4.4,.9,'open'],['h',3.8,7.9,.8,'door'],['h',3.8,10.4,.8,'door'],['h',3.8,13,.8,'door'],['v',14,4.4,.8,'door'],['h',2.4,15.5,.8,'door'],['h',5,15.5,.9,'open'],['h',5,8,.8,'door'],['h',5,11,.8,'door'],['h',9.5,3.5,5.6,'slide'],['h',9.5,8.6,1.9,'slide'],['h',9.5,11.7,1.9,'slide'],['h',9.5,15.1,2.5,'slide']]}};
export function planOf(u){const p=P[u.t],k=u.d/p.d;if(!p)return null;
  const z=v=>+(v*k).toFixed(3);
  return {w:u.w,d:u.d,rooms:p.rooms.map(([n,x0,z0,x1,z1])=>({n,x0,z0:z(z0),x1,z1:z(z1),area:(x1-x0-.14)*(z(z1)-z(z0)-.14)})),op:p.op.map(([a,at,c,w,t])=>({a,at:a==='h'?z(at):at,c:a==='h'?c:z(c),w,t}))}}
for(const u of units){const p=planOf(u);u.beds=+u.t.slice(1);u.baths=p.rooms.filter(r=>r.n.startsWith('bath')).length;u.net=Math.round(p.rooms.reduce((s,r)=>s+r.area,0))}
export const VOID={door:{h:2.05,s:0},entry:{h:2.15,s:0},open:{h:2.45,s:0},win:{h:1.35,s:1},winhi:{h:.6,s:1.75},slide:{h:2.45,s:0}};
export const CEIL=2.75;
export function paredes(p){ // segmentos únicos entre divisões, com os vãos de cada um
  const m=new Map();for(const r of p.rooms)for(const [a,at,s,e] of [['h',r.z0,r.x0,r.x1],['h',r.z1,r.x0,r.x1],['v',r.x0,r.z0,r.z1],['v',r.x1,r.z0,r.z1]]){const k=a+at.toFixed(2);(m.get(k)||m.set(k,{a,at,s:[]}).get(k)).s.push([s,e])}
  const out=[];for(const {a,at,s} of m.values()){s.sort((x,y)=>x[0]-y[0]);let c=null;const run=[];for(const [x,y] of s){if(c&&x<=c[1]+.01)c[1]=Math.max(c[1],y);else run.push(c=[x,y])}
    for(const [x,y] of run){const ext=at<.01||Math.abs(at-(a==='h'?p.d:p.w))<.01;out.push({a,at,s:x,e:y,ext,op:p.op.filter(o=>o.a===a&&Math.abs(o.at-at)<.02&&o.c>x&&o.c<y).sort((q,w)=>q.c-w.c)})}}
  return out}
