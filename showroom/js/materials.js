import * as THREE from '../vendor/three.js';
// Biblioteca PBR do exterior. Texturas CC0 (Poly Haven); origem em assets/CREDITS.md.
const DIR=new URL('../assets/textures/',import.meta.url).href,loader=new THREE.TextureLoader(),cache=new Map();
export const uDith={value:0},uTime={value:0},uSunDir={value:new THREE.Vector3(0,1,0)},uSunCol={value:new THREE.Color()},uNight={value:0};
export function tex(name,srgb,aniso=8){const k=name+srgb;if(cache.has(k))return cache.get(k);const t=loader.load(DIR+name+'.webp',()=>t.userData.kids.forEach(k=>{k.needsUpdate=true}));t.userData.kids=[];t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;cache.set(k,t);return t}
export const ready=()=>Promise.all([...cache.values()].map(t=>t.image?.complete===false?new Promise(r=>{t.image.addEventListener('load',r);t.image.addEventListener('error',r)}):0));
// scale = metros por repetição; as UV dos edifícios vêm em metros
const pbr=(n,m,o={})=>{const t=(s,srgb)=>{const b=tex(n+s,srgb),x=new THREE.Texture();x.source=b.source;x.wrapS=x.wrapT=b.wrapS;x.anisotropy=b.anisotropy;x.colorSpace=b.colorSpace;x.repeat.setScalar(1/m);b.userData.kids.push(x);if(b.image?.complete)x.needsUpdate=true;return x};return new THREE.MeshStandardMaterial({map:t('_d',true),normalMap:t('_n'),roughnessMap:t('_r'),roughness:1,...o})};
// ---- estado por fração, lido no shader: deslocamento vertical, visibilidade, tinta, luz ----
export class Slots{constructor(n){this.n=n;this.a=new Float32Array(n*8);for(let i=0;i<n;i++)this.set(i,0,1,0,0);this.t=new THREE.DataTexture(this.a,n,2,THREE.RGBAFormat,THREE.FloatType);this.t.needsUpdate=true;this.u={value:this.t}}
  set(i,dy,vis,mix,light){this.a.set([dy,vis,mix,light],i*4)}tint(i,c,clay=0){this.a.set([c.r,c.g,c.b,clay],(this.n+i)*4)}push(){this.t.needsUpdate=true}}
const VERT=`attribute float aS;varying vec4 vS0;varying vec4 vS1;uniform sampler2D uS;`;
const DITHER=`float ign(vec2 p){return mod(floor(p.x)+floor(p.y),2.)<.5?.25:.75;}`;
export function slotted(m,S,{tint=1,extra}={}){m.onBeforeCompile=s=>{s.uniforms.uS=S.u;s.uniforms.uNight=uNight;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <begin_vertex>','#include <begin_vertex>\nvS0=texelFetch(uS,ivec2(int(aS+.5),0),0);vS1=texelFetch(uS,ivec2(int(aS+.5),1),0);transformed.y+=vS0.x;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vS0;varying vec4 vS1;uniform float uNight;'+DITHER).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vS0.y<.999&&ign(gl_FragCoord.xy)>=vS0.y)discard;')
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.64,.6),vS1.w);diffuseColor.rgb=mix(diffuseColor.rgb,vS1.rgb,max(min(vS0.z,1.)*${(tint*.14).toFixed(3)},clamp(vS0.z-1.,0.,1.)*${Math.min(1,tint).toFixed(2)}));`);extra?.(s)};
  m.customProgramCacheKey=()=>'slot'+tint+(extra||'');return m}
export function slotDepth(S){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uS=S.u;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <begin_vertex>','#include <begin_vertex>\nvS0=texelFetch(uS,ivec2(int(aS+.5),0),0);transformed.y+=vS0.x;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vS0;').replace('void main() {','void main() {\nif(vS0.y<.5)discard;')};return m}
// vidro: transparente de frente, espelho em ângulo rasante (Fresnel)
const fresnel=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fr=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),5.);diffuseColor.a=clamp(opacity+(1.-opacity)*fr+.35*saturate(luminance(outgoingLight)-.25),0.,1.);\n#include <opaque_fragment>`)};
export function buildingMats(S){const s=(m,o)=>slotted(m,S,o),std=o=>new THREE.MeshStandardMaterial(o),v2=x=>new THREE.Vector2(x,x);
  const plaster=s(pbr('plaster',2.6,{color:'#f6efe2',normalScale:v2(.55)}));return {
    plaster,skin:plaster,
    stone:s(pbr('stone',2.8,{color:'#f0dcb9',normalScale:v2(.9)})),
    deck:s(pbr('concrete',3,{color:'#cfc6b6',normalScale:v2(.35)})),
    concrete:s(pbr('concrete',4,{color:'#c9c5bd'})),
    wood:s(pbr('wood',1.7,{color:'#c79c6e'})),
    floor:s(pbr('planks',2.4,{color:'#d8b58c'})),
    metal:s(std({color:'#2f2c29',roughness:.42,metalness:.75}),{tint:.2}),
    steel:s(std({color:'#b9b6b0',roughness:.3,metalness:1}),{tint:.2}),
    solar:s(std({color:'#0d1626',roughness:.16,metalness:.4})),
    fabric:s(std({color:'#d9d0c0',roughness:1})),
    curtain:s(std({color:'#f4efe5',roughness:1,transparent:true,opacity:.82,side:THREE.DoubleSide,depthWrite:false})),
    inner:s(std({color:'#e9e2d6',roughness:1}),{extra:f=>{f.fragmentShader=f.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.67,.38)*vS0.w*uNight*.85;')}}),
    lamp:s(std({color:'#fff3df',roughness:1}),{extra:f=>{f.fragmentShader=f.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.66,.36)*uNight*6.;')}}),
    glass:s(std({color:'#1b2526',roughness:.03,metalness:0,transparent:true,opacity:.2,envMapIntensity:1.5,depthWrite:false}),{tint:.5,extra:fresnel}),
    rail:s(std({color:'#c5d6d2',roughness:.05,transparent:true,opacity:.12,envMapIntensity:1.3,depthWrite:false,side:THREE.DoubleSide}),{tint:.9,extra:s2=>{fresnel(s2);s2.fragmentShader=s2.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a=max(diffuseColor.a,min(vS0.z,1.)*.5);outgoingLight=mix(outgoingLight,vS1.rgb*(.55+luminance(outgoingLight)*.6),min(vS0.z,1.)*.75);\n#include <opaque_fragment>')}}),
  }}
export {pbr};
