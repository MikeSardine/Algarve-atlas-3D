import * as THREE from '../vendor/three.js';
import {Sky,OrbitControls} from '../vendor/core.js';
import {PROJECT} from './project.js';
import {sunAt} from './solar.js';
import {uTime,uSunDir,uSunCol,uNight,uDith} from './materials.js';
import {smooth} from './landscape.js';
// Níveis gráficos. O nível inicial depende do dispositivo; a resolução adapta-se depois ao tempo real de cada imagem.
export const TIERS={
  ultra:{dpr:2,parado:2,shadow:4096,post:true,ao:'High',trees:900,grass:52000,far:true},
  high:{dpr:1.6,parado:2,shadow:4096,post:true,ao:'Medium',half:true,trees:720,grass:26000},
  balanced:{dpr:2,parado:3,shadow:2048,post:false,a2c:true,trees:420,grass:9000},
  performance:{dpr:1,parado:2,shadow:1024,post:false,a2c:true,trees:200,grass:0,low:true}};
export function detect(gl){const q=new URLSearchParams(location.search).get('q')||localStorage.getItem('showroom-q');if(TIERS[q])return q;const mob=matchMedia('(pointer:coarse)').matches,x=gl.getExtension('WEBGL_debug_renderer_info'),n=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'',mem=navigator.deviceMemory||8,cpu=navigator.hardwareConcurrency||4;
  if(/swiftshader|llvmpipe|software/i.test(n))return'performance';if(mob)return mem<=3||cpu<=4&&!/apple/i.test(n)?'performance':'balanced';if(/intel|uhd|iris/i.test(n)||cpu<=4)return'balanced';return/rtx|radeon (rx|pro)|apple m\d/i.test(n)?'ultra':'high'}
const ease=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2;
export async function engine(stage){
  const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false}),tier=detect(R.getContext()),Q={...TIERS[tier]};const soft=/swiftshader|llvmpipe/i.test(R.getContext().getParameter(R.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||7937));
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.outputColorSpace=THREE.SRGBColorSpace;stage.prepend(R.domElement);R.domElement.setAttribute('aria-hidden','true');
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.12,5000),ctl=new OrbitControls(cam,R.domElement);Object.assign(ctl,{maxPolarAngle:1.53,enableDamping:true,dampingFactor:.07,rotateSpeed:.55,zoomSpeed:.7,enablePan:true,screenSpacePanning:false});
  sc.fog=new THREE.FogExp2('#cfdde4',.00052);
  const sun=new THREE.DirectionalLight('#fff',4);sun.castShadow=true;sun.shadow.mapSize.set(Q.shadow,Q.shadow);sun.shadow.bias=-.00025;sun.shadow.normalBias=.05;sun.shadow.radius=2.4;sc.add(sun,sun.target);
  const sky=new Sky();sky.scale.setScalar(4500);sky.material.fragmentShader=sky.material.fragmentShader.replace(/gl_FragColor = vec4\( (\w+), 1\.0 \);/,(m,v)=>`${v}=${v}*.82;${v}=${v}/(1.+max(${v}.r,max(${v}.g,${v}.b))*.22);gl_FragColor=vec4(${v},1.);`);sc.add(sky);const su=sky.material.uniforms;su.rayleigh.value=1.15;su.mieCoefficient.value=.0062;su.mieDirectionalG.value=.82;su.cloudCoverage.value=.36;su.cloudDensity.value=.34;su.cloudElevation.value=.55;
  // céu noturno somado por cima do modelo diurno
  const night=new THREE.Mesh(new THREE.SphereGeometry(4000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{n:uNight},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform float n;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}void main(){vec3 c=mix(vec3(.07,.085,.135),vec3(.012,.022,.055),smoothstep(-.02,.55,d.y));vec3 q=floor(d*220.);float s=step(.9978,h(q))*smoothstep(.55,.0,length(fract(d*220.)-.5))*smoothstep(.05,.4,d.y);gl_FragColor=vec4((c+s*.6*h(q+3.))*n,1.);}'}));night.renderOrder=-1;sc.add(night);
  // cena só para o mapa de ambiente: céu + chão + linha de colinas, para o ressalto de luz ter cor
  const es=new THREE.Scene(),es1=new THREE.Mesh(sky.geometry,sky.material),es2=new THREE.Mesh(night.geometry,night.material),gnd=new THREE.Mesh(new THREE.CircleGeometry(900,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#777'})),hill=new THREE.Mesh(new THREE.CylinderGeometry(300,300,46,48,1,true),new THREE.MeshBasicMaterial({color:'#555',side:THREE.DoubleSide}));es1.scale.setScalar(4500);gnd.position.y=-4;hill.position.y=12;es.add(es1,es2,gnd,hill);
  const pm=new THREE.PMREMGenerator(R);let env=null;
  // pós-processamento
  let comp=null,ao=null,P=null;
  if(Q.post){P=await import('../vendor/post.js');comp=new P.EffectComposer(R,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}));ao=new P.N8AOPass(sc,cam,4,4);Object.assign(ao.configuration,{aoRadius:2.2,distanceFalloff:1,intensity:3,gammaCorrection:false,halfRes:!!Q.half});ao.configuration.color=new THREE.Color('#1a1410');ao.setQualityMode(Q.ao);comp.addPass(ao);comp.addPass(new P.UnrealBloomPass(new THREE.Vector2(4,4),.035,.45,1.6));comp.addPass(new P.OutputPass());
    comp.addPass(new P.ShaderPass({uniforms:{tDiffuse:{value:null},t:uTime,k:uDith},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float t,k;void main(){vec3 c=texture2D(tDiffuse,v).rgb;if(k>0.){vec2 p=1./vec2(textureSize(tDiffuse,0));c=mix(c,c*.5+.125*(texture2D(tDiffuse,v+vec2(p.x,0.)).rgb+texture2D(tDiffuse,v-vec2(p.x,0.)).rgb+texture2D(tDiffuse,v+vec2(0.,p.y)).rgb+texture2D(tDiffuse,v-vec2(0.,p.y)).rgb),k);}float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.92);c=mix(c,c*c*(3.-2.*c),.16);c*=mix(vec3(.985,.995,1.02),vec3(1.02,1.004,.975),smoothstep(.15,.85,l));vec2 q=v-.5;c*=1.-dot(q,q)*.24;c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(c,1.);}`}));comp.addPass(new P.SMAAPass())}
  let ox=0,oy=0,w=0,h=0,scale=1,dirty=2,anim=null,busy=0,envKey='',nitido=false,afinar=0,mexeu=0;
  const size=()=>{w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return;const pr=nitido?Math.min(devicePixelRatio,Q.parado):Math.min(devicePixelRatio,Q.dpr)*scale;R.setPixelRatio(pr);R.setSize(w,h,false);comp?.setPixelRatio(pr);comp?.setSize(w,h);cam.aspect=w/h;ox||oy?cam.setViewOffset(w,h,ox,oy,w,h):cam.clearViewOffset();cam.updateProjectionMatrix();dirty=2};new ResizeObserver(size).observe(stage);size();
  const col=c=>new THREE.Color(c),api={R,sc,cam,ctl,sun,tier,Q,THREE,ticks:[],
    offset(x,y){if(x===ox&&y===oy)return;ox=x;oy=y;size()},
    invalidate(n=2){dirty=Math.max(dirty,n)},
    light(day,hour){const s=sunAt(PROJECT,day,hour),y=s.y,k=smooth(-.05,.42,y),d=new THREE.Vector3(s.x,s.y,s.z);api.s=s;
      uSunDir.value.copy(d);const nt=uNight.value=1-smooth(-.1,.075,y);su.sunPosition.value.copy(d);su.sunPosition.value.y=Math.max(d.y,-.09);
      const lit=smooth(-.012,.06,y);const warm=col('#ff8a45').lerp(col('#ffd3a0'),smooth(.02,.2,y)).lerp(col('#fff3e2'),smooth(.18,.6,y));sun.color.copy(warm);sun.intensity=lit*(1.35+3.1*smooth(0,.4,y));uSunCol.value.copy(warm).multiplyScalar(sun.intensity);
      sun.userData.dir=d.clone();if(y<.02)sun.userData.dir.y=.02;api.shadow();
      R.toneMappingExposure=(.8+.2*(1-k)+.4*nt)*(api.expo?.(y)||1);
      const fog=col('#0f1826').lerp(col('#b9cbd6'),smooth(-.1,.25,y));fog.lerp(col('#e2b48c'),smooth(-.08,.04,y)*(1-smooth(.06,.32,y))*.6);fog.multiplyScalar(.35+1.05*k);sc.fog.color.copy(fog);
      gnd.material.color.set('#a8926c').multiplyScalar(.12+sun.intensity*(Math.max(0,y)*.42+.05));hill.material.color.set('#55603f').multiplyScalar(.06+.62*k);
      const key=day+hour.toFixed(2);if(key!==envKey&&!(api.playing&&day===envKey.slice(0,10)&&Math.abs(hour-envKey.slice(10))<.2)){envKey=key;su.showSunDisc.value=0;su.rayleigh.value=.55;const o=env;env=pm.fromScene(es,0,.5,9000,{size:256});su.showSunDisc.value=1;su.rayleigh.value=1.15;sc.environment=env.texture;o?.dispose()}sc.environmentIntensity=.98+4.2*nt;dirty=2;api.onLight?.(k,s)},
    // sombras: a câmara de sombra segue o que se vê, para a definição não se perder
    shadow(c=api.sc0||{x:0,y:4,z:4,r:92}){api.sc0=c;const d=sun.userData.dir;sun.target.position.set(c.x,c.y,c.z);sun.position.copy(d).multiplyScalar(260).add(sun.target.position);const o=sun.shadow.camera;o.left=o.bottom=-c.r;o.right=o.top=c.r;o.near=10;o.far=520;o.updateProjectionMatrix();sun.target.updateMatrixWorld();dirty=2},
    fly(to,at,fov,ms=1700,done){const still=matchMedia('(prefers-reduced-motion:reduce)').matches;ctl.enabled=false;const t0=ctl.target.clone(),p0=cam.position.clone(),q0=new THREE.Spherical().setFromVector3(p0.clone().sub(t0)),q1=new THREE.Spherical().setFromVector3(to.clone().sub(at));let dt=q1.theta-q0.theta;dt=(dt+Math.PI*3)%(Math.PI*2)-Math.PI;
      anim={s:performance.now(),ms:still?1:ms,f0:cam.fov,fov,done,step(k){const e=ease(k),at2=t0.clone().lerp(at,e);cam.position.setFromSpherical(new THREE.Spherical(q0.radius*(q1.radius/q0.radius)**e,q0.phi+(q1.phi-q0.phi)*e,q0.theta+dt*e)).add(at2);ctl.target.copy(at2);cam.fov=this.f0+(fov-this.f0)*e;cam.updateProjectionMatrix();cam.lookAt(at2)}}},
    stop(){if(anim){anim=null;ctl.enabled=true}},
    render(){comp?comp.render():R.render(sc,cam)},
    snapshot(q=.92){if(api.interior&&!nitido){nitido=true;size();afinar=dirty}api.render();return new Promise(r=>R.domElement.toBlob(r,'image/jpeg',q))},
    stats:()=>({tier,scale:+scale.toFixed(2),pr:+R.getPixelRatio().toFixed(2),calls:R.info.render.calls,tris:R.info.render.triangles,tex:R.info.memory.textures,geo:R.info.memory.geometries}),
    get flying(){return!!anim}};
  let last=0,acc=0,fr=0,slow=0,bom=0;R.info.autoReset=false;
  R.setAnimationLoop(now=>{const dt=Math.min(100,now-last);if(document.hidden||api.hold)return;
    for(const f of api.ticks)f(dt/1000,now);
    if(anim){const k=Math.max(0,Math.min(1,(now-anim.s)/anim.ms));anim.step(k);dirty=2;if(k>=1){const d=anim.done;anim=null;ctl.enabled=!api.lock;ctl.update();d?.()}}else if(!api.lock&&ctl.update())dirty=2;
    // interior: parado, uma imagem na definição máxima do ecrã; ao mexer, volta à definição que mantém a fluidez
    if(dirty&&!afinar){mexeu=now;if(nitido){nitido=false;size()}}else if(!dirty&&api.interior){if(nitido)return;if(now-mexeu>200){nitido=true;size();afinar=dirty}}
    // parado: a água e a folhagem continuam a mexer a 24 imagens/s nos níveis altos; nos outros, a imagem só é refeita quando algo muda
    if(!dirty&&(Q.low||soft||now-last<(Q.post?40:66)))return;const moving=dirty>0;if(dirty)dirty--;if(afinar)afinar--;last=now;uTime.value=now/1000;R.info.reset();api.render();api.after?.();
    // resolução adaptativa, medida só em movimento contínuo
    if(moving&&dt<100){acc+=dt;if(++fr===24){const m=acc/24;api.ms=m;acc=fr=0;// acima de 36 ms falta capacidade; 33 ms é o limite do iPhone em poupança de energia. Recupera depois de 5 medições a 60 imagens/s
      if(m>36){bom=0;if(scale>.55&&++slow>1){scale=Math.max(.55,scale*.85);slow=0;size()}}else{slow=0;if(m<18.5&&scale<1&&++bom>5){bom=0;scale=Math.min(1,scale*1.08);size()}}}}});
  R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();api.onLost?.()});
  return api}
