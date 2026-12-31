// Tira da página a maquete mobilada de um imóvel, com as câmaras, para o Blender a fotografar.
// node exportar.mjs <nome em p/> <saida.glb> [piso]   (precisa de: npm i --no-save three@0.188 playwright)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [slug = 'exemplo', saida = 'casa.glb', piso] = process.argv.slice(2);
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), THREE = join(dirname(fileURLToPath(import.meta.resolve('three'))), '..');
const TIPO = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const FIM = 'return { vistas, vista, sol,';
const srv = createServer(async (q, r) => {
  const u = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (u === '/vazia') return r.setHeader('content-type', 'text/html').end('<!doctype html><body style="margin:0"><div id="p" style="width:1200px;height:750px"></div>');
  try {
    let b = await readFile(u.startsWith('/three/') ? join(THREE, u.slice(7)) : join(RAIZ, u));
    // Só nesta cópia servida: a cena fica à vista e o exportador usa o three.js do npm.
    if (u === '/js/modelo3d.js') { b = String(b); if (!b.includes(FIM)) throw Error('modelo3d.js mudou'); b = b.replace(FIM, 'globalThis.interior = { cena, cam, teto, acima, M, luz, fora: [abobada, chao, guia] }; ' + FIM); }
    if (u.endsWith('GLTFExporter.js')) b = String(b).replace("from 'three'", "from '/three/build/three.module.js'");
    r.setHeader('content-type', TIPO[extname(u)] || 'application/octet-stream').end(b);
  } catch (e) { console.error(u, e.message); r.writeHead(404).end(); }
}).listen(0);
const base = `http://localhost:${srv.address().port}`, nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1200, height: 750 }, reducedMotion: 'reduce' });
pag.on('pageerror', e => console.error(e.message));
await pag.goto(base + '/vazia');
const b64 = await pag.evaluate(async ([slug, piso]) => {
  const [{ criar }, { planta }, { GLTFExporter }, { TEXTOS }, d] = await Promise.all([import('/js/modelo3d.js'), import('/js/dados.js'), import('/three/examples/jsm/exporters/GLTFExporter.js'), import('/js/textos.js'), fetch(`/p/${slug}/imovel.json`).then(r => r.json())]);
  if (!d.planta) throw Error('este imóvel não tem planta');
  const pl = planta(d), n = piso == null ? Math.min(...pl.divisoes.map(q => q.piso || 0)) : +piso;
  const v = await criar(document.getElementById('p'), d, { planta: pl, piso: n, textos: TEXTOS.pt }); await v.mobilia?.(true);
  const { cena, cam, teto, acima, M, luz, fora } = globalThis.interior, camaras = {};
  const tira = n => { cam.updateMatrixWorld(); camaras[n] = { m: cam.matrixWorld.toArray(), fov: cam.fov, div: d.divisoes.find(q => q.id === n)?.tipo }; };
  v.vista('semteto', 0); tira('maquete');
  for (const q of pl.divisoes) if ((q.piso || 0) === n && q.tipo !== 'piscina' && q.tipo !== 'jardim') { v.irPara(q.id); tira(q.id); }
  v.vista('exterior', 0);
  for (const [k, m] of Object.entries(M)) m.name = k;
  for (const g of [teto, acima]) g.traverse(o => { if (o.isMesh) o.name = 'teto'; }); // o que se tira para ver por dentro
  for (const o of fora) o.visible = false;
  cena.traverse(o => { if (o.isMesh && o.material === M.contacto) o.visible = false; if (o.isMesh) for (const a of ['tangent', 'color']) o.geometry.deleteAttribute(a); });
  cena.background = cena.environment = null;
  cena.userData = { camaras, sol: luz.position.clone().sub(luz.target.position).toArray() };
  const g = await new GLTFExporter().parseAsync(cena, { binary: true, includeCustomExtensions: false });
  let s = ''; const u = new Uint8Array(g); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
}, [slug, piso]);
writeFileSync(saida, Buffer.from(b64, 'base64')); console.log(saida, (b64.length * .75 / 1e6).toFixed(1) + ' MB');
await nav.close(); srv.close();
