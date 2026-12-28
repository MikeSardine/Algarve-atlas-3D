// Carregador único de GLB/GLTF: Draco, Meshopt e, com um renderer, texturas KTX2.
import {GLTFLoader,DRACOLoader,KTX2Loader,MeshoptDecoder} from '../vendor/load.js';
const V=new URL('../vendor/',import.meta.url).href;
export async function loadGLB(url,R){const D=new DRACOLoader().setDecoderPath(V+'draco/'),K=R&&new KTX2Loader().setTranscoderPath(V+'basis/').detectSupport(R),l=new GLTFLoader().setDRACOLoader(D).setMeshoptDecoder(MeshoptDecoder);if(K)l.setKTX2Loader(K);try{const o=(await l.loadAsync(url)).scene;o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});return o}finally{D.dispose();K?.dispose()}}
