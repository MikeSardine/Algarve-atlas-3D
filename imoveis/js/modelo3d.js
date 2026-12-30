// Visualizador 3D. Carregado só quando é preciso. criar() rejeita se não houver WebGL, e a página mostra uma fotografia.
import * as THREE from '../vendor/three.js';
import * as P from './planta.js';
import { calmo, h } from './comum.js';
import { mobilar, livrePara } from './mobilar.js';

const V3 = THREE.Vector3, PELE = '#f4f1ea', CAIXILHO = '#2b2e2c';
const suave = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

// Texturas em tons claros, multiplicadas pela cor de cada pavimento. Cada uma cobre 2,4 m reais.
function textura(tipo, aniso) {
  const N = 1024, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N;
  let sem = 7; const al = () => (sem = sem * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#fff'; g.fillRect(0, 0, N, N);
  if (tipo === 'madeira') {
    const F = 12, a = N / F;
    for (let i = 0; i < F; i++) { const corte = al() * N; for (let k = 0; k < 2; k++) {
      const y0 = corte + k * N / 2, v = 214 + al() * 38;
      for (const dy of [0, -N]) { g.save(); g.beginPath(); g.rect(i * a, y0 + dy, a, N / 2); g.clip(); g.fillStyle = `rgb(${v},${v - 5},${v - 12})`; g.fillRect(i * a, y0 + dy, a, N / 2);
        for (let j = 0; j < 26; j++) { const x = i * a + ((j * 37 + i * 13 + k * 7) % 100) / 100 * a; g.strokeStyle = `rgba(110,76,44,${.05 + (j % 5) * .025})`; g.lineWidth = .6 + j % 3 * .6; g.beginPath(); g.moveTo(x, y0 + dy); g.bezierCurveTo(x + 7, y0 + dy + N / 6, x - 7, y0 + dy + N / 3, x + 3, y0 + dy + N / 2); g.stroke(); }
        g.strokeStyle = 'rgba(50,34,22,.5)'; g.lineWidth = 2; g.strokeRect(i * a, y0 + dy, a, N / 2); g.restore(); } } }
  } else {
    const X = tipo === 'pedra' ? 3 : 4, Y = tipo === 'pedra' ? 6 : 4, a = N / X, b = N / Y;
    for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) { const v = 232 + al() * 20; g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect(i * a, j * b, a, b); g.save(); g.beginPath(); g.rect(i * a, j * b, a, b); g.clip();
      for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(90,84,76,${.03 + al() * .06})`; g.lineWidth = 1 + al() * 5; g.beginPath(); g.moveTo(i * a + al() * a, j * b); g.bezierCurveTo(i * a + al() * a, j * b + b * .3, i * a + al() * a, j * b + b * .7, i * a + al() * a, (j + 1) * b); g.stroke(); } g.restore();
      g.strokeStyle = 'rgba(80,76,70,.55)'; g.lineWidth = 2.5; g.strokeRect(i * a, j * b, a, b); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 2.4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
function gradiente(paragens) { const c = document.createElement('canvas'); c.width = 1; c.height = 64; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 64); paragens.forEach(([p, k]) => l.addColorStop(p, k)); g.fillStyle = l; g.fillRect(0, 0, 1, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export async function criar(el, d, { planta, piso, textos, aoFalhar, rotulo, aoEntrar, aoMudarDivisao } = {}) {
  // Com vários pisos, o escolhido fica à altura zero e os outros por cima e por baixo.
  const real = !!planta, niveis = real ? P.pisos(planta) : [0], base = niveis.includes(piso) ? piso : niveis[0], plano = real ? P.doPiso(planta, base) : P.volume(d), pisos = real ? niveis.length : plano.pisos, pd = plano.pd || 2.7, solo = real ? (niveis[0] - base) * (pd + .3) : 0, movel = matchMedia('(pointer:coarse)').matches;
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let razao = Math.min(devicePixelRatio, movel ? 1.75 : 2), vivo = true, sujo = true, anim = null, filme = null, modo = 'exterior', raf = 0;
  R.setPixelRatio(razao); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
  R.domElement.tabIndex = 0; R.domElement.setAttribute('role', 'img'); R.domElement.setAttribute('aria-label', textos.t3d);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .08, 600), orb = new THREE.OrbitControls(cam, R.domElement);
  orb.enableDamping = !calmo(); orb.dampingFactor = .07; orb.enablePan = false; orb.maxPolarAngle = 1.5;
  const luz = new THREE.DirectionalLight('#fff', 3), ceu = new THREE.HemisphereLight('#e8eef0', '#cdbfa8', .5); luz.castShadow = true; luz.shadow.mapSize.setScalar(movel ? 2048 : 4096); luz.shadow.normalBias = .03; luz.shadow.bias = -.0002; cena.add(luz, luz.target, ceu);
  // Ambiente neutro gerado aqui: céu claro em cima, horizonte quente, chão cor de areia.
  { const pm = new THREE.PMREMGenerator(R), amb = new THREE.Scene(), esf = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: gradiente([[0, '#c3d3dc'], [.34, '#e3e8e6'], [.49, '#fff6e4'], [.52, '#cfc3ae'], [1, '#a59a87']]) })); amb.add(esf); cena.environment = pm.fromScene(amb, .02).texture; esf.geometry.dispose(); esf.material.map.dispose(); esf.material.dispose(); pm.dispose(); }

  const casa = new THREE.Group(), teto = new THREE.Group(), acima = new THREE.Group(), guia = new THREE.Group(), pav = []; cena.add(casa, acima, guia); casa.add(teto);
  const mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .88, ...o });
  const M = { parede: mat(PELE), teto: mat('#f7f5f0', { emissive: '#f7f5f0', emissiveIntensity: 0 }), caix: mat(CAIXILHO, { roughness: .45, metalness: .5 }), porta: mat('#e6dfd2', { roughness: .55 }), pedra: mat('#d3cbbd'), latao: mat('#b69a68', { metalness: .85, roughness: .3 }), chao: mat('#d9d2c4', { roughness: 1 }),
    vidro: new THREE.MeshPhysicalMaterial({ color: '#dfeae8', roughness: .04, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 1.6, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    agua: new THREE.MeshPhysicalMaterial({ color: '#5fa3a6', roughness: .06, transparent: true, opacity: .85, envMapIntensity: 1.3 }) };
  const aniso = Math.min(8, R.capabilities.getMaxAnisotropy()), tx = {}, cubo = new THREE.BoxGeometry(1, 1, 1);
  const peca = (pai, m, l, a, p, x, y, z, rot = 0, sombra = true) => { const o = new THREE.Mesh(cubo, m); o.scale.set(l, a, p); o.position.set(x, y, z); o.rotation.y = rot; o.castShadow = sombra; o.receiveShadow = true; pai.add(o); return o; };
  const forma = pol => new THREE.Shape(pol.map(([x, y]) => new THREE.Vector2(x, y)));
  const laje = (pol, y, esp, m, pai) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(forma(pol), { depth: esp, bevelEnabled: false }), m); o.rotation.x = Math.PI / 2; o.position.y = y; o.castShadow = o.receiveShadow = true; pai.add(o); return o; };

  let cx, cz, raio, [x0, z0, x1, z1] = P.caixa((planta || plano).divisoes.map(q => q.poligono)); cx = (x0 + x1) / 2; cz = (z0 + z1) / 2; raio = Math.hypot(x1 - x0, z1 - z0) / 2;
  const ps = P.paredes(plano), alt = pd * pisos + .3 * (pisos - 1), casaDiv = plano.divisoes.filter(q => !P.ABERTO.has(q.tipo));
  const glb = d.modelo?.tipo === 'glb' && d.modelo.src;
  if (glb) {
    const L = new THREE.GLTFLoader(); L.setMeshoptDecoder(THREE.MeshoptDecoder); const g = (await L.loadAsync(d.modelo.src)).scene, b = new THREE.Box3().setFromObject(g), c = b.getCenter(new V3());
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.position.set(-c.x, -b.min.y, -c.z); casa.add(g); cx = cz = 0; raio = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
  } else if (real) for (const k of niveis) { const pl = k === base ? plano : P.doPiso(planta, k); construir((k - base) * (pd + .3), k === niveis.at(-1), k, pl, k === base ? ps : P.paredes(pl), k > base ? acima : casa, k === base); }
  else for (let n = 0; n < pisos; n++) construir(n * (pd + .3), n === pisos - 1, n);

  function construir(y0, topo, n, pl = plano, ps_ = ps, pai0 = casa, ativo = false) {
    const casa = pai0, ps = ps_, cob = ativo || pai0 !== acima && topo ? teto : pai0; // cob: o que se tira para ver a maquete por dentro
    for (const q of pl.divisoes) {
      const fora = P.ABERTO.has(q.tipo);
      if (q.tipo === 'piscina') { const o = new THREE.Mesh(new THREE.ShapeGeometry(forma(q.poligono)), M.agua); o.rotation.x = Math.PI / 2; o.scale.z = -1; o.position.y = -.02; M.agua.side = THREE.DoubleSide; casa.add(o); continue; }
      const tipo = q.tipo === 'jardim' ? 'relva' : q.pavimento || (fora ? 'pedra' : 'madeira');
      if (tipo !== 'relva') tx[tipo] ??= textura(tipo, aniso);
      const o = new THREE.Mesh(new THREE.ShapeGeometry(forma(q.poligono)), new THREE.MeshStandardMaterial({ color: q.corPavimento || (tipo === 'relva' ? '#8d9a6d' : tipo === 'madeira' ? '#b99468' : '#cfc7ba'), map: tx[tipo] || null, roughness: tipo === 'ceramica' ? .35 : tipo === 'relva' ? 1 : .62, side: THREE.DoubleSide, envMapIntensity: .8 }));
      o.rotation.x = Math.PI / 2; o.position.y = y0 + (fora ? -.02 : .002); o.receiveShadow = true; o.userData.div = q.id; casa.add(o); if (ativo) pav.push(o);
      laje(q.poligono, y0 - .005 - (fora ? .02 : 0), fora ? .12 : .28, M.pedra, casa);
      if (!fora) { laje(q.poligono, y0 + pd + (topo ? .3 : .29), topo ? .3 : .29, M.teto, cob); }
    }
    const canto = (w, p) => !ps.some(o => o !== w && o.tipo === w.tipo && Math.abs((o.b[0] - o.a[0]) * (w.b[1] - w.a[1]) - (o.b[1] - o.a[1]) * (w.b[0] - w.a[0])) < .01 && [o.a, o.b].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .06));
    for (const w of ps) {
      const L = w.comprimento, ux = (w.b[0] - w.a[0]) / L, uz = (w.b[1] - w.a[1]) / L, rot = -Math.atan2(uz, ux), e = w.espessura;
      const troco = (a, b, y, h, m = M.parede, p = e, pai = casa, desl = 0) => { if (b - a < .005 || h < .005) return null; const t = (a + b) / 2; return peca(pai, m, b - a, h, p, w.a[0] + ux * t - uz * desl, y0 + y + h / 2, w.a[1] + uz * t + ux * desl, rot); };
      if (w.tipo === 'guarda') { const v = troco(.03, L - .03, .08, .9, M.vidro, .015); if (v) v.castShadow = false; troco(0, L, .98, .04, M.caix, .045); continue; }
      const ia = w.tipo === 'exterior' && canto(w, w.a) ? -e / 2 : 0, ib = w.tipo === 'exterior' && canto(w, w.b) ? L + e / 2 : L;
      const f0 = new THREE.Shape(); f0.moveTo(ia, 0);
      for (const v of w.vaos) { const a = v.centro - v.largura / 2, b = a + v.largura, t = Math.min(pd - .05, v.peitoril + v.altura); if (v.peitoril < .02) { f0.lineTo(a, 0); f0.lineTo(a, t); f0.lineTo(b, t); f0.lineTo(b, 0); } else f0.holes.push(new THREE.Path([[a, v.peitoril], [b, v.peitoril], [b, t], [a, t]].map(q => new THREE.Vector2(...q)))); }
      f0.lineTo(ib, 0); f0.lineTo(ib, pd); f0.lineTo(ia, pd); f0.closePath();
      { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(f0, { depth: e, bevelEnabled: false }), M.parede), g = new THREE.Group(); o.position.z = -e / 2; o.castShadow = o.receiveShadow = true; g.add(o); g.position.set(w.a[0], y0, w.a[1]); g.rotation.y = rot; casa.add(g); }
      for (const v of w.vaos) {
        const a = v.centro - v.largura / 2, b = v.centro + v.largura / 2, alto = Math.min(pd - .05, v.peitoril + v.altura);
        if (v.tipo === 'passagem') continue;
        const f = .055; troco(a, a + f, v.peitoril, alto - v.peitoril, M.caix, .09); troco(b - f, b, v.peitoril, alto - v.peitoril, M.caix, .09); troco(a + f, b - f, alto - f, f, M.caix, .09);
        if (v.tipo === 'porta') { // folha aberta para dentro; a porta da rua fica fechada
          const rua = w.tipo === 'exterior', l = v.largura - 2 * f, g = new THREE.Group(); g.position.set(w.a[0] + ux * (a + f), y0, w.a[1] + uz * (a + f)); g.rotation.y = rot + (rua ? 0 : 1.35); casa.add(g);
          peca(g, M.porta, l, alto - f - .01, .04, l / 2, (alto - f) / 2, 0); for (const q of [-1, 1]) peca(g, M.latao, .13, .02, .02, l - .11, 1.02, q * .05, 0, false); continue;
        }
        troco(a + f, b - f, v.peitoril, f, M.caix, .09);
        const k = Math.max(1, Math.round(v.largura / (v.tipo === 'janela' ? .8 : 1.5))); for (let i = 1; i < k; i++) troco(a + v.largura * i / k - .025, a + v.largura * i / k + .025, v.peitoril + f, alto - v.peitoril - 2 * f, M.caix, .06);
        const g = troco(a + f, b - f, v.peitoril + f, alto - v.peitoril - 2 * f, M.vidro, .012); if (g) { g.castShadow = false; g.receiveShadow = false; }
        if (v.peitoril > .1) troco(a - .04, b + .04, v.peitoril - .04, .04, M.pedra, e + .08);
      }
      if (w.tipo === 'exterior') { troco(ia, ib, pd, topo ? .62 : .3, M.parede, e, cob); if (!real && d.kind === 'flat' && n === +d.level) troco(ia, ib, -.09, .07, M.latao, e + .05); }
      // Sombra de contacto suave junto às paredes.
      tx.contacto ??= gradiente([[0, 'rgba(40,34,26,0)'], [1, 'rgba(40,34,26,.34)']]); M.contacto ??= new THREE.MeshBasicMaterial({ map: tx.contacto, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      for (const q of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(L, .5), M.contacto); o.rotation.set(-Math.PI / 2, 0, 0); const g = new THREE.Group(); g.add(o); g.rotation.y = rot + (q > 0 ? 0 : Math.PI); g.position.set(w.a[0] + ux * L / 2 - uz * q * (e / 2 + .25), y0 + .008, w.a[1] + uz * L / 2 + ux * q * (e / 2 + .25)); casa.add(g); }
    }
  }
  // Mobília ilustrativa, só quando há planta. Descarrega na primeira vez que é pedida.
  const moveis = real && !glb ? mobilar(plano, ps) : [], mob = { grupo: null, liga: false };
  async function mobilia(v) {
    mob.liga = v;
    if (v && !mob.grupo) { const g = await (mob.carga ??= import('./mobilia.js').then(m => m.montar(moveis, aniso)).catch(e => { mob.carga = null; throw e; })); if (!vivo) return; if (!mob.grupo) cena.add(mob.grupo = g); }
    if (mob.grupo) mob.grupo.visible = mob.liga;
    if (mob.liga && dentroDe(modo) && !passa(cam.position.x, cam.position.z)) { const q = plano.divisoes.find(q => P.dentro([cam.position.x, cam.position.z], q.poligono)); ir(poseDivisao(q?.id), modo, 0); }
    sujo = true;
  }
  const chao = new THREE.Mesh(new THREE.CircleGeometry(raio * 14, 64), M.chao); chao.rotation.x = -Math.PI / 2; chao.position.set(cx, solo - .14, cz); chao.receiveShadow = true; cena.add(chao); if (glb) chao.position.y = -.01;
  Object.assign(luz.shadow.camera, { left: -raio * 1.7, right: raio * 1.7, top: raio * 1.7, bottom: -raio * 1.7, near: 1, far: raio * 8 + 60 });

  // Bússola no chão e percurso do sol.
  const rumo = plano.rumo, noMundo = (az, elv, r) => { const a = (az - (rumo || 0)) * Math.PI / 180, e = elv * Math.PI / 180; return new V3(cx + Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, cz - Math.cos(a) * Math.cos(e) * r); };
  const bola = new THREE.Mesh(new THREE.SphereGeometry(raio * .034, 24, 16), new THREE.MeshBasicMaterial({ color: '#f0c56a', toneMapped: false })), arcos = new THREE.Group(); guia.add(arcos, bola); guia.visible = false;
  if (rumo != null) { const rr = raio * 1.55, anel = new THREE.Mesh(new THREE.RingGeometry(rr, rr + raio * .012, 96), new THREE.MeshBasicMaterial({ color: '#8d7a55', transparent: true, opacity: .8 })); anel.rotation.x = -Math.PI / 2; anel.position.set(cx, solo - .1, cz); guia.add(anel);
    textos.pontos.forEach((t, i) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '500 92px "Cormorant Garamond",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = i ? '#6d6450' : '#183c35'; g.fillText(t, 64, 68); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false })); s.scale.setScalar(raio * .26); s.position.copy(noMundo(i * 90, 0, rr + raio * .2)).setY(solo + .5); guia.add(s); }); }

  // Céu genérico: dá profundidade às janelas sem inventar a vista do imóvel.
  const abobada = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: gradiente([[0, '#7fa6c4'], [.3, '#b9d0dd'], [.47, '#eef1ec'], [.5, '#f3efe4'], [1, '#ece6db']]) })); abobada.renderOrder = -1; abobada.onBeforeRender = (_r, _c, c) => { abobada.position.copy(c.position); abobada.updateMatrixWorld(); abobada.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, abobada.matrixWorld); }; abobada.frustumCulled = false; cena.add(abobada);
  const fundoDia = new THREE.Color('#e9ebe4'), fundoTarde = new THREE.Color('#e4c9a8'), fundoNoite = new THREE.Color('#2a3231'), branco = new THREE.Color('#fff'); cena.background = new THREE.Color(); cena.fog = new THREE.Fog('#fff', raio * 5, raio * 13);
  let solAt = { az: rumo == null ? 215 : (rumo + 215) % 360, el: 38 };
  function sol(p, percurso) {
    if (p) solAt = p; const k = Math.max(0, Math.min(1, (solAt.el + 2) / 32)), dia = Math.max(0, Math.min(1, k * 2.4 - .5));
    luz.position.copy(noMundo(solAt.az, Math.max(solAt.el, 1), raio * 4 + 20)); luz.target.position.set(cx, 0, cz); luz.intensity = solAt.el > 0 ? 1 + 3.1 * k : 0; luz.color.set('#ffb87a').lerp(new THREE.Color('#fff3e0'), Math.min(1, k * 1.25));
    cena.environmentIntensity = .16 + .42 * k; ceu.intensity = .12 + .3 * k; cena.background.copy(fundoNoite).lerp(fundoTarde, Math.min(1, k * 3.2)).lerp(fundoDia, dia); cena.fog.color.copy(cena.background); abobada.material.color.copy(cena.background).lerp(branco, dia).multiplyScalar(1 + .55 * dia); M.chao.color.set('#ebe5d8').lerp(cena.background, .3); M.chao.emissive.copy(M.chao.color).multiplyScalar(.22 * k);
    M.teto.emissiveIntensity = dentroDe(modo) ? .3 * k : 0; teto.traverse(o => { if (o.isMesh) o.castShadow = o.material !== invis || !!guia.userData.ligado; }); // na maquete a cobertura escondida só faz sombra quando se está a ver o sol
    if (percurso) { for (const a of [...arcos.children]) { a.geometry.dispose(); arcos.remove(a); } for (const { pontos, cor, forte } of percurso) { if (pontos.length < 3) continue; const c = new THREE.CatmullRomCurve3(pontos.map(q => noMundo(q.az, q.el, raio * 1.55))); arcos.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, raio * (forte ? .0045 : .0022), 6), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }))); } }
    guia.visible = !!(guia.userData.ligado && rumo != null && modo !== 'andar' && modo !== 'interior'); bola.position.copy(noMundo(solAt.az, solAt.el, raio * 1.55)); bola.visible = solAt.el > 0; sujo = true;
  }

  // Câmara
  const semTeto = v => { acima.visible = !v; teto.traverse(o => { if (o.isMesh) o.material = v ? invis : o.userData.m || (o.userData.m = o.material); }); sujo = true; };
  const invis = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); teto.traverse(o => { if (o.isMesh) o.userData.m = o.material; });
  const retrato = () => cam.aspect < 1 ? 1 / Math.max(.5, cam.aspect) ** .75 : 1;
  const frente = d.front != null && rumo != null ? d.front : rumo == null ? 180 : (rumo + 180) % 360;
  const orbita = (az, elv, r, y = solo + alt * .35) => ({ pos: noMundo(az, elv, r * retrato()).add(new V3(0, y, 0)), alvo: new V3(cx, y, cz) });
  const solidos = () => mob.liga ? moveis.filter(m => !m.mole) : [];
  // Quantas de cinco direções à frente dos olhos batem logo num móvel alto: evita abrir a divisão virado para um roupeiro.
  const tapados = (p, ang) => { const altos = solidos().filter(m => m.h > 1.4); return [-.6, -.3, 0, .3, .6].filter(g => [.4, .8, 1.2, 1.6, 2].some(r => altos.some(m => P.dentro([p[0] + Math.cos(ang + g) * r, p[1] + Math.sin(ang + g) * r], m.r)))).length; };
  function poseDivisao(id) {
    const q = plano.divisoes.find(x => x.id === id) || casaDiv.reduce((a, b) => P.area(a.poligono) > P.area(b.poligono) ? a : b), js = P.janelas({ ...plano, rumo: 0 }, ps).filter(j => j.div === q.id), c = P.centro(q.poligono), aberta = P.ABERTO.has(q.tipo);
    let alvo = js.length ? js.sort((a, b) => b.largura - a.largura)[0] : { x: c[0], y: c[1] }, m = c, md = -Infinity; const [a0, b0, a1, b1] = P.caixa([q.poligono]);
    if (aberta) { const g = ps.filter(w => w.tipo === 'guarda' && w.divs.includes(q.id)).flatMap(w => [w.a, w.b]), H = [cx, cz], longe = (g.length ? g : q.poligono).reduce((u, v) => Math.hypot(u[0] - H[0], u[1] - H[1]) > Math.hypot(v[0] - H[0], v[1] - H[1]) ? u : v); m = [longe[0] + (c[0] - longe[0]) * .12, longe[1] + (c[1] - longe[1]) * .3]; alvo = { x: c[0] * 1.5 - longe[0] * .5, y: c[1] + (H[1] - c[1]) * .35 }; }
    else for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) { const p = [a0 + (a1 - a0) * i / 14, b0 + (b1 - b0) * j / 14]; if (!P.dentro(p, q.poligono) || Math.min(...q.poligono.map((a, k) => P.distSeg(p, a, q.poligono[(k + 1) % q.poligono.length]).d)) < .42 || solidos().some(m => !livrePara(p, [], [m], .3))) continue; const dd = Math.hypot(p[0] - alvo.x, p[1] - alvo.y) - 1.2 * tapados(p, Math.atan2((alvo.y + c[1]) / 2 - p[1], (alvo.x + c[0]) / 2 - p[0])); if (dd > md) { md = dd; m = p; } }
    if (!js.length && !aberta) alvo = { x: c[0] * 2 - m[0], y: c[1] * 2 - m[1] };
    const olha = mob.liga && !aberta ? .45 : 0; // com mobília, olha mais para o meio da divisão
    return { pos: new V3(m[0], 1.6, m[1]), alvo: new V3(alvo.x + (c[0] - alvo.x) * olha, 1.35 - olha * .6, alvo.y + (c[1] - alvo.y) * olha), div: q.id };
  }
  let olhar = { y: 0, p: 0 };
  const aplicarOlhar = () => { cam.rotation.set(olhar.p, olhar.y, 0, 'YXZ'); sujo = true; };
  const apontar = (pos, alvo) => { const v = alvo.clone().sub(pos).normalize(); olhar = { y: Math.atan2(-v.x, -v.z), p: Math.asin(v.y) }; };
  const dentroDe = m => m === 'andar' || m === 'interior' || m === 'varanda';
  function lente(m) { cam.fov = dentroDe(m) ? (cam.aspect < 1 ? 68 : 52) : 38; cam.updateProjectionMatrix(); R.toneMappingExposure = dentroDe(m) && m !== 'varanda' ? 1.55 : 1; }
  function ir(pose, m, ms = 1100) {
    const era = dentroDe(modo); modo = m; const livre = dentroDe(m); orb.enabled = !livre; semTeto(m === 'semteto' || m === 'topo'); lente(m); sol();
    if (calmo() || era !== livre || !ms) { cam.position.copy(pose.pos); orb.target.copy(pose.alvo); if (livre) { apontar(pose.pos, pose.alvo); aplicarOlhar(); } else cam.lookAt(pose.alvo); anim = null; }
    else { const p0 = cam.position.clone(), a0 = livre ? cam.position.clone().add(cam.getWorldDirection(new V3()).multiplyScalar(3)) : orb.target.clone(), t0 = performance.now(); anim = t => { const k = suave(Math.min(1, (t - t0) / ms)), p = p0.clone().lerp(pose.pos, k), a = a0.clone().lerp(pose.alvo, k); cam.position.copy(p); if (livre) { apontar(p, a); aplicarOlhar(); } else { orb.target.copy(a); cam.lookAt(a); } if (k === 1) anim = null; }; }
    sujo = true;
  }
  // De uma divisão para a do lado passa pela porta, em vez de atravessar a parede.
  function porta(a, b) { for (const w of ps) if (w.divs.includes(a) && w.divs.includes(b)) { const v = w.vaos.filter(v => v.tipo !== 'janela').sort((x, y) => y.largura - x.largura)[0]; if (v) { const f = v.centro / w.comprimento; return new V3(w.a[0] + (w.b[0] - w.a[0]) * f, 1.6, w.a[1] + (w.b[1] - w.a[1]) * f); } } return null; }
  function passar(id) {
    const pose = poseDivisao(id), m = pose.div && P.ABERTO.has(plano.divisoes.find(q => q.id === id)?.tipo) ? 'varanda' : 'andar', v = dentroDe(modo) && divAt && divAt !== id && porta(divAt, id);
    if (!v || calmo()) return ir(pose, m);
    modo = m; lente(m); sol(); destino = null; const p0 = cam.position.clone(), L = [p0.distanceTo(v), v.distanceTo(pose.pos)], T0 = L[0] + L[1], ms = Math.min(3200, 900 + T0 * 330), t0 = performance.now(), i = olhar.y, ip = olhar.p;
    const giro = (a, b, k) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * k, guarda = { ...olhar }; apontar(p0, v); const y1 = olhar.y; apontar(pose.pos, pose.alvo); const y2 = olhar.y, p2 = olhar.p; olhar = guarda;
    anim = t => { const k = Math.min(1, (t - t0) / ms), q = suave(k) * T0; cam.position.copy(q < L[0] ? p0.clone().lerp(v, q / (L[0] || 1)) : v.clone().lerp(pose.pos, (q - L[0]) / (L[1] || 1))); const g = Math.min(1, k / .35), g2 = Math.max(0, (k - .5) / .5); olhar.y = k < .5 ? giro(i, y1, suave(g)) : giro(y1, y2, suave(g2)); olhar.p = ip + (p2 - ip) * suave(k); aplicarOlhar(); if (k === 1) anim = null; };
    sujo = true;
  }
  const VISTAS = { exterior: () => orbita(frente - 32, 13, raio * 3.3), aerea: () => orbita(frente - 28, 48, raio * 3.9), semteto: () => orbita(frente - 18, 56, raio * 3.3, 0), topo: () => orbita((rumo || 0) + 180, 89.5, raio * 3.4, 0), interior: () => poseDivisao(), varanda: () => poseDivisao(plano.divisoes.find(q => q.tipo === 'terraco' || q.tipo === 'varanda')?.id), andar: () => poseDivisao() };
  const vistas = glb ? ['exterior', 'aerea', 'cinema'] : !real ? ['exterior', 'aerea', 'cinema'] : ['exterior', 'aerea', 'semteto', 'topo', 'interior', plano.divisoes.some(q => q.tipo === 'terraco' || q.tipo === 'varanda') && 'varanda', 'andar', 'cinema'].filter(Boolean);
  function vista(n, ms) { filme = null; if (n === 'cinema') return iniciarFilme(); ir(VISTAS[n](), n, ms); }
  function iniciarFilme() {
    const cenas = [t => ({ m: 'exterior', ...orbita(frente - 45 + 40 * t, 11 + 4 * t, raio * 3.2) }), t => ({ m: 'aerea', ...orbita(frente + 10 - 30 * t, 30 + 18 * t, raio * 3.7) })];
    if (real && !glb) { cenas.push(t => ({ m: 'semteto', ...orbita(frente - 10 - 24 * t, 58, raio * 3.2, 0) })); for (const q of casaDiv.filter(q => ['sala', 'cozinha', 'suite', 'quarto'].includes(q.tipo))) { const p = poseDivisao(q.id); cenas.push(t => ({ m: 'interior', pos: p.pos.clone().lerp(p.alvo, .16 * t).setY(1.55), alvo: p.alvo })); } }
    const D = 7000, t0 = performance.now(); let ult = -1; filme = t => { const x = (t - t0) / D, i = Math.floor(x) % cenas.length, c = cenas[i](x % 1); if (i !== ult) { ult = i; ir(c, c.m, 0); } cam.position.copy(c.pos); if (dentroDe(c.m)) { apontar(c.pos, c.alvo); aplicarOlhar(); } else { orb.target.copy(c.alvo); cam.lookAt(c.alvo); } sujo = true; };
  }

  // Percorrer: arrastar para olhar, tocar no chão para avançar, teclas para andar. As paredes travam, as portas não.
  const passa = (x, z) => livrePara([x, z], ps, solidos()) && plano.divisoes.some(q => q.tipo !== 'piscina' && P.dentro([x, z], q.poligono));
  function mover(dx, dz) { const p = cam.position; let ok = false; if (passa(p.x + dx, p.z)) { p.x += dx; ok = true; } if (passa(p.x, p.z + dz)) { p.z += dz; ok = true; } sujo = true; return ok; }
  let toque = null, destino = null; const teclas = new Set(), tela = R.domElement, ray = new THREE.Raycaster();
  const ev = [];
  const on = (a, t, f, o) => { a.addEventListener(t, f, o); ev.push(() => a.removeEventListener(t, f, o)); };
  on(tela, 'pointerdown', e => { filme = null; if (anim && dentroDe(modo)) anim = null; if (modo === 'cinema') modo = 'exterior'; if (!dentroDe(modo) && !nomes) return; toque = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (dentroDe(modo)) tela.setPointerCapture(e.pointerId); });
  on(tela, 'pointermove', e => { if (!toque || !dentroDe(modo)) return; const k = cam.fov / tela.clientHeight * Math.PI / 180; olhar.y += (e.clientX - toque.x) * k; olhar.p = Math.max(-1.1, Math.min(1.1, olhar.p + (e.clientY - toque.y) * k)); toque.x = e.clientX; toque.y = e.clientY; aplicarOlhar(); });
  on(tela, 'pointerup', e => { if (toque && Math.hypot(e.clientX - toque.x0, e.clientY - toque.y0) < 6) { const b = tela.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const i = ray.intersectObjects(mob.liga && mob.grupo ? [casa, mob.grupo] : [casa], true).filter(i => i.object.material !== invis && i.object.material !== M.vidro && i.object.material !== M.contacto)[0]; if (!dentroDe(modo)) { const q = (modo === 'semteto' || modo === 'topo') && i && plano.divisoes.find(q => P.dentro([i.point.x, i.point.z], q.poligono)); if (q) aoEntrar?.(q.id); } else if (i && pav.includes(i.object)) { destino = i.point; modo = 'andar'; sujo = true; } } toque = null; });
  on(tela, 'pointercancel', () => toque = null);
  on(tela, 'keydown', e => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && dentroDe(modo)) { teclas.add(k); filme = null; destino = null; sujo = true; e.preventDefault(); } });
  on(tela, 'keyup', e => teclas.delete(e.key.toLowerCase())); on(tela, 'blur', () => teclas.clear());
  on(tela, 'webglcontextlost', e => { e.preventDefault(); destruir(); aoFalhar?.(); });
  orb.addEventListener('change', () => sujo = true); orb.addEventListener('start', () => { anim = filme = null; });

  const ro = new ResizeObserver(() => { const w = el.clientWidth, a = el.clientHeight; if (!w || !a) return; const antes = cam.aspect; R.setSize(w, a, false); fx?.setSize(w, a); cam.aspect = w / a; lente(modo); if (antes < 1 !== cam.aspect < 1 && VISTAS[modo] && !dentroDe(modo)) ir(VISTAS[modo](), modo, 0); sujo = true; }); ro.observe(el);
  let visivel = true; const io = new IntersectionObserver(es => { visivel = es.at(-1).isIntersecting; if (visivel) sujo = true; }); io.observe(el);
  // Nomes das divisões na maquete: botões por cima da imagem, na posição de cada divisão.
  const nomes = rotulo && real && !glb ? h('div', { class: 'rots' }) : null, marcas = !nomes ? [] : plano.divisoes.filter(q => q.tipo !== 'piscina').sort((a, b) => P.area(b.poligono) - P.area(a.poligono)).map(q => { const c = P.centro(q.poligono), [t, a] = rotulo(q.id), b = h('button', { onclick: () => aoEntrar?.(q.id) }, h('b', {}, t), a && h('span', {}, a)); nomes.append(b); return { b, p: new V3(c[0], P.ABERTO.has(q.tipo) ? .1 : .9, c[1]) }; });
  let divAt = null; const pv = new V3();
  function seguir() {
    if (nomes) { const v = !filme && !anim && (modo === 'semteto' || modo === 'topo'); nomes.hidden = !v; if (v) { const vistos = [], choca = r => vistos.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      for (const { b, p } of marcas) { // as maiores primeiro; onde não cabem, perdem a área e depois o nome
        pv.copy(p).project(cam); const x = (pv.x + 1) / 2 * el.clientWidth, y = (1 - pv.y) / 2 * el.clientHeight, cx = () => { const w = b.offsetWidth / 2, a = b.offsetHeight / 2; return [x - w, y - a, x + w, y + a]; }; b.className = ''; let r = cx(); if (choca(r)) { b.className = 'curto'; r = cx(); } b.style.visibility = choca(r) ? 'hidden' : ''; if (!b.style.visibility) vistos.push(r);
        b.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } } }
    const q = dentroDe(modo) && real && !glb ? plano.divisoes.find(q => P.dentro([cam.position.x, cam.position.z], q.poligono))?.id ?? divAt : null; if (q !== divAt) { divAt = q; aoMudarDivisao?.(q); }
  }
  // Sombra de proximidade nos cantos e debaixo dos móveis. Só em computador: custa demasiado num telemóvel.
  let fx = null; if (!movel) import('../vendor/ao.js').then(X => { if (!vivo) return; const w = el.clientWidth, a = el.clientHeight, c = new X.EffectComposer(R, new THREE.WebGLRenderTarget(w, a, { type: THREE.HalfFloatType, samples: 4 })), g = new X.GTAOPass(cena, cam, w, a); g.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 16 }); g.blendIntensity = .9; g._overrideVisibility = () => cena.traverse(o => { if (o.visible && (o.isLine || o.isSprite || o.material?.transparent || o.material === invis || o === abobada)) { o.visible = false; g._visibilityCache.push(o); } }); c.addPass(new X.RenderPass(cena, cam)); c.addPass(g); c.addPass(new X.OutputPass()); c.setPixelRatio(razao); c.setSize(w, a); fx = c; sujo = true; }).catch(e => console.warn('Sem sombras de proximidade:', e));
  const pintar = () => { fx ? fx.render() : R.render(cena, cam); };
  let ultimo = 0, lentos = 0;
  function ciclo(t) {
    if (!vivo) return; raf = requestAnimationFrame(ciclo); const dt = Math.min(.05, (t - ultimo) / 1000), cont = !!(anim || filme || destino || teclas.size), lento = t - ultimo > 45; ultimo = t; if (!visivel || document.hidden) return;
    anim?.(t); filme?.(t); if (orb.enabled && !anim && !filme) orb.update();
    if (destino) { const vx = destino.x - cam.position.x, vz = destino.z - cam.position.z, L = Math.hypot(vx, vz), q = Math.min(L, 2.2 * dt); if (L < .06 || !mover(vx / L * q, vz / L * q)) destino = null; }
    if (teclas.size) { const f = (teclas.has('w') || teclas.has('arrowup')) - (teclas.has('s') || teclas.has('arrowdown')), l = teclas.has('d') - teclas.has('a'), g = teclas.has('arrowleft') - teclas.has('arrowright'); if (g) { olhar.y += g * dt * 1.4; aplicarOlhar(); } if (f || l) mover((-Math.sin(olhar.y) * f + Math.cos(olhar.y) * l) * 1.8 * dt, (-Math.cos(olhar.y) * f - Math.sin(olhar.y) * l) * 1.8 * dt); }
    if (!sujo) return; sujo = !!anim || !!filme; pintar(); seguir();
    if (cont && lento) { if (++lentos > 25 && razao > 1) { razao = Math.max(1, razao - .35); R.setPixelRatio(razao); fx?.dispose(); fx = null; lentos = 0; sujo = true; } } else if (lentos) lentos--; // baixa a resolução quando o aparelho não acompanha
  }
  function destruir() { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ev.forEach(f => f()); orb.dispose(); cena.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } }); cena.environment?.dispose(); fx?.dispose(); nomes?.remove(); R.dispose(); R.domElement.remove(); }
  el.append(R.domElement, nomes || ''); R.setSize(el.clientWidth || 300, el.clientHeight || 300, false); cam.aspect = (el.clientWidth || 300) / (el.clientHeight || 300); sol(); vista('exterior', 0); R.render(cena, cam); raf = requestAnimationFrame(ciclo);
  return { vistas, vista, sol, destruir, mobilia: moveis.length ? mobilia : null, guia: v => { guia.userData.ligado = v; sol(); }, irPara: id => { filme = null; passar(id); }, get modo() { return modo; }, nivel: glb ? (d.modelo.origem === 'reconstrucao' ? 'real' : 'arquitetura') : real ? 'planta' : 'ilustrativo' };
}
