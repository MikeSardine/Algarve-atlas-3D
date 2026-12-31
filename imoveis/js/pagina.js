// Página do comprador. Não contém nada do editor: recebe uma ficha e desenha-a.
import { $, h, icone, euros, num, telefone, email, url, cor, contraste, posicao, EXTERIOR } from './comum.js';
import { TEXTOS, nomeDivisao } from './textos.js';
import { carregar, capa, grupos, planta, nQuartos, distancia, tempos, linguas, CATEGORIAS } from './dados.js';
import { simular } from './credito.js';
import { desenhar } from './planta-svg.js';
import * as P from './planta.js';
import { abrirFoto, abrirTodas } from './galeria.js';
import { criarSol, estado, agora, percurso } from './sol-ui.js';

let D, L = 'pt', T, solUI, palco, plano, mapa3d, aoSimular;
const CRED = { parte: 20, anos: 30, taxa: 3.5, cenarios: [], pedido: null };
const nome = v => v?.id === '' ? T.tipos.outro : v ? nomeDivisao(v, D.divisoes, L) : '';
const div = id => D.divisoes.find(v => v.id === id);
const tr = o => o?.[L] || o?.pt || '';
const legenda = f => [f.render && T.renL, f.pano && T.tPano, div(f.div) ? nome(div(f.div)) : tr(D.title)].filter(Boolean).join(', ');
const ir = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
let tAviso; function aviso(t) { $('.aviso')?.remove(); document.body.append(h('div', { class: 'aviso', role: 'status' }, t)); clearTimeout(tAviso); tAviso = setTimeout(() => $('.aviso')?.remove(), 3500); }
async function copiar(t) { try { await navigator.clipboard.writeText(t); } catch { const a = h('textarea', { style: 'position:fixed;opacity:0' }, t); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } }
const ligacao = () => location.origin + location.pathname + (new URLSearchParams(location.search).get('p') ? '?p=' + D.slug : '');
async function partilhar() {
  if (D.modo === 'rascunho') return aviso(T.soLocal);
  const l = ligacao(), { default: qr } = await import('../vendor/qrcode.js'), q = qr(0, 'M'); q.addData(l); q.make();
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.createSvgTag({ cellSize: 8, margin: 32, scalable: true })), fecha = () => { d.close(); };
  const d = h('dialog', { class: 'partilha', 'aria-label': T.qrH, onclose: () => d.remove(), onclick: e => { if (e.target === d) fecha(); } }, h('div', {}, h('button', { class: 'ib', 'aria-label': T.fechar, onclick: fecha }, icone('fechar')), h('h3', {}, T.qrH), h('img', { src, alt: 'QR Code', width: 240, height: 240 }), h('p', { class: 'nota' }, T.qrP),
    h('div', { class: 'acoes' }, navigator.share && h('button', { class: 'bt cheio', onclick: () => navigator.share({ title: tr(D.title), url: l }).catch(() => {}) }, T.enviar), h('button', { class: 'bt', onclick: async () => { await copiar(l); fecha(); aviso(T.copiado); } }, T.copiarLig), h('a', { class: 'bt', href: src, download: `qr-${D.slug || 'imovel'}.svg` }, T.qrSvg))));
  document.body.append(d); d.showModal();
}
const local = () => [D.place, D.district !== D.place && D.district].filter(Boolean).join(', ');
const cabe = d => d.level == null ? null : +d.level || T.rc;

function modos() {
  const m = [];
  if (D.fotos.some(f => !f.pano)) m.push(['fotos', T.tFotos]);
  if (D.fotos.some(f => f.pano)) m.push(['pano', T.tPano]);
  if (url(D.video)) m.push(['video', T.tVideo]);
  m.push(['m3', T.t3d]); if (D.sala === true) m.push(['sala', T.tSala]);
  if (plano) m.push(['>planta', T.tPlanta]);
  m.push(['>sol', T.tSol]); if (D.place) m.push(['>local', T.tLocal]);
  return m;
}

function criarPalco() {
  const el = h('div', { class: 'palco', id: 'palco', role: 'tabpanel' }), leg = h('p', { class: 'nota legenda' }); let limpar = null, vez = 0, atual = null;
  const ecra = () => (document.fullscreenEnabled || document.webkitFullscreenEnabled) && h('div', { class: 'cx' }, h('button', { class: 'ib', 'aria-label': T.ecra, onclick: () => document.fullscreenElement ? document.exitFullscreen() : (el.requestFullscreen || el.webkitRequestFullscreen).call(el) }, icone('ecra')));
  const mini = id => plano && plano.divisoes.some(q => q.id === id) ? h('div', { class: 'mini', 'aria-hidden': 'true' }, desenhar(P.doPiso(plano, P.pisoDe(plano, id)), { ativo: id })) : null;
  function limpa() { limpar?.(); limpar = null; el.replaceChildren(); el.className = 'palco'; }

  function fotos(inicio) {
    const gs = grupos(D), lista = gs.flatMap(g => g.fotos), lig = plano && P.ligacoes(plano), figs = new Map(); let i = Math.max(0, inicio ? lista.findIndex(f => f.div === inicio) : lista.indexOf(capa(D)));
    const tit = h('h3'), sai = h('div', { class: 'saidas' }), conta = h('span'), cam = h('div', { style: 'inset:0' }); let x0 = null, mm = h('div');
    el.append(cam, h('div', { class: 'veu' }), mm, h('div', { class: 'pe' }, h('div', { 'aria-live': 'polite' }, tit, sai), h('div', { class: 'setas' }, conta, h('button', { class: 'ib', 'aria-label': T.ant, onclick: () => vai(i - 1) }, icone('esq')), h('button', { class: 'ib', 'aria-label': T.seg, onclick: () => vai(i + 1) }, icone('dir')))), ecra() || '');
    cam.style.touchAction = 'pan-y'; cam.addEventListener('pointerdown', e => x0 = [e.clientX, e.clientY]); cam.addEventListener('pointerup', e => { if (!x0) return; const dx = e.clientX - x0[0], dy = e.clientY - x0[1]; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) vai(i + (dx < 0 ? 1 : -1)); else if (Math.hypot(dx, dy) < 7 && !document.fullscreenElement) abrirFoto(lista, i, T, legenda); });
    function vai(n) {
      i = (n + lista.length) % lista.length; const f = lista[i];
      if (!figs.has(f.id)) { const im = h('img', { src: f.src, alt: legenda(f), draggable: 'false' }); if (f.mini) im.style.background = `center/cover url("${f.mini}")`; const fg = h('div', { class: 'fig' }, im); figs.set(f.id, fg); cam.append(fg); fg.offsetWidth; }
      for (const [k, v] of figs) v.classList.toggle('on', k === f.id);
      tit.textContent = div(f.div) ? nome(div(f.div)) : tr(D.title); conta.textContent = `${i + 1}/${lista.length}`;
      const viz = [...(lig?.get(f.div) || [])]; if (lig) for (const v of [...viz]) if (!lista.some(q => q.div === v)) for (const w of lig.get(v)) if (w !== f.div && !viz.includes(w)) viz.push(w);
      const alvo = viz.filter(v => lista.some(q => q.div === v)); sai.replaceChildren(...alvo.map(v => h('button', { onclick: () => vai(lista.findIndex(q => q.div === v)) }, T.irPara(nome(div(v))))));
      const nm = mini(f.div) || h('div'); mm.replaceWith(nm); mm = nm;
      new Image().src = lista[(i + 1) % lista.length].src;
    }
    vai(i); leg.textContent = T.niveis.fotos; return { ir: id => { const k = lista.findIndex(f => f.div === id); if (k >= 0) vai(k); } };
  }

  // Quando o 3D ou o 360 não abre, a melhor fotografia ocupa o lugar dele.
  function semGrafico() { limpa(); const f = capa(D); if (f) el.append(h('img', { src: f.src, alt: legenda(f) }), h('div', { class: 'veu' })); el.append(h('div', { class: 'pe' }, h('p', { role: 'status', style: 'font-size:16px' }, T.falha3d), f ? h('button', { class: 'bt claro', onclick: () => abrir('fotos') }, T.tFotos) : '')); leg.textContent = ''; }
  const espera = () => { const f = capa(D); el.append(...(f ? [h('img', { class: 'cap', src: f.mini || f.src, alt: '' })] : []), h('div', { class: 'espera', role: 'status' }, T.carregar3d)); };

  async function pano(id) {
    const ps = D.fotos.filter(f => f.pano), f = ps.find(p => p.id === id || p.div === id) || ps[0], n = ++vez; espera();
    try {
      const M = await import('./pano.js'); if (n !== vez) return; const cone = h('p');
      const v = await M.criar(el, { foto: { ...f, div: div(f.div) || { id: '', tipo: 'outro' } }, pontos: (f.pontos || []).map(p => ({ ...p, div: div(p.div) })).filter(p => p.div && ps.some(q => q.div === p.div.id)), T, nome, aoIr: d => { limpa(); pano(d.id); }, aoRodar: y => { if (f.rumo != null) cone.textContent = T.rumos[Math.round(((f.rumo + y * 180 / Math.PI) % 360 + 360) % 360 / 45) % 8]; } });
      if (n !== vez) return v.destruir(); el.querySelectorAll('.cap,.espera').forEach(e => e.remove()); el.classList.add('olhar'); limpar = v.destruir;
      el.append(h('div', { class: 'veu' }), mini(f.div) || '', h('div', { class: 'pe', style: 'pointer-events:none' }, h('div', {}, h('h3', {}, nome(div(f.div))), cone, h('p', {}, tr(f.nota) || T.panoDica)), ps.length > 1 && h('div', { class: 'vistas', style: 'pointer-events:auto' }, ps.map(p => h('button', { 'aria-pressed': String(p === f), onclick: () => { limpa(); pano(p.id); } }, nome(div(p.div)) || T.tPano)))), ecra() || ''); leg.textContent = T.niveis.pano;
    } catch (e) { console.warn(e); if (n === vez) semGrafico(); }
  }

  let modelo = null;
  // Sala de demonstração: página própria, com o seu motor e a sua luz calculada. Só descarrega depois de pedida.
  function sala() {
    const s = new URL('../../sala/', import.meta.url).href;
    el.append(h('img', { src: s + 'fotos/capa.jpg', alt: '' }), h('div', { class: 'veu' }), h('div', { class: 'pe' }, h('div', {}, h('h3', {}, T.salaTit), h('p', {}, T.salaTexto)), h('button', { class: 'bt claro', onclick: () => { leg.textContent = T.salaTexto; el.replaceChildren(h('iframe', { src: s + 'index.html', title: T.salaTit, allow: 'fullscreen' })); } }, T.salaAbrir))); leg.textContent = '';
  }
  async function m3(op = {}) {
    const n = ++vez; el.classList.add('m3'); espera();
    try {
      const M = await import('./modelo3d.js'); if (n !== vez) return; const cx = h('div', { style: 'inset:0' }); el.prepend(cx);
      const ps = plano && P.paredes(plano), lig = plano && P.ligacoes(plano, ps), sai = h('div', { class: 'passar' }), ns = plano && !(D.modelo?.tipo === 'glb') ? P.pisos(plano) : [], piso = op.div ? P.pisoDe(plano, op.div) : op.piso ?? ns[0], entrar = id => { if (P.pisoDe(plano, id) !== piso) return abrir('m3', { div: id }); modelo.irPara(id); marca('andar'); };
      const v = await M.criar(cx, D, { planta: plano, piso, textos: T, aoFalhar: semGrafico, rotulo: id => [nome(div(id)), num(P.areaUtil(plano, id, ps), L, 1) + ' m²'], aoEntrar: entrar, aoMudarDivisao: id => { const mm = id && mini(id); el.querySelector('.mini')?.remove(); if (mm) el.append(mm); sai.replaceChildren(...(id ? [h('b', { 'aria-live': 'polite' }, nome(div(id))), ...[...lig.get(id)].map(q => h('button', { onclick: () => entrar(q) }, T.irPara(P.pisoDe(plano, q) === piso ? nome(div(q)) : T.nPiso(P.pisoDe(plano, q)))))] : [])); } }); if (n !== vez) return v.destruir(); modelo = v; el.querySelectorAll('.cap,.espera').forEach(e => e.remove());
      const hora = h('input', { type: 'range', min: 5, max: 22, step: .25, 'aria-label': T.solHora, oninput: e => { modelo.guia(true); estado.mudar({ hora: +e.target.value }); } }), oh = h('span'), om = h('span'), dica = h('p', {}), tempo = h('div', { class: 'tempo' }, om, hora, oh);
      const bts = v.vistas.map(k => h('button', { onclick: () => { v.vista(k); marca(k); } }, T.vistas[k]));
      const marca = k => { bts.forEach((b, i) => b.setAttribute('aria-pressed', String(v.vistas[i] === k))); const d = ['interior', 'andar'].includes(k); el.classList.toggle('dentro', d); el.classList.toggle('olhar', d || k === 'varanda'); dica.textContent = d || k === 'varanda' ? T.andarDica : k === 'cinema' ? '' : ['semteto', 'topo'].includes(k) ? T.maqueteDica : T.orbDica; };
      const luz = () => { const p = agora(D); v.sol(D.front == null && plano?.rumo == null ? { az: p.az, el: p.el } : p, percurso(D)); hora.value = estado.hora; const H = Math.round(estado.hora * 4) / 4; oh.textContent = `${String(Math.floor(H)).padStart(2, '0')}:${String(H % 1 * 60).padStart(2, '0')}`; om.textContent = T.meses[estado.mes]; el.classList.toggle('noite', p.el < 4); };
      estado.addEventListener('muda', luz); luz(); limpar = () => { estado.removeEventListener('muda', luz); v.destruir(); modelo = null; };
      const mb = v.mobilia && [true, false].map(k => h('button', { onclick: () => mobilar(k) }, k ? T.mobilada : T.semMobilia)), diz = k => { mb?.forEach((b, i) => b.setAttribute('aria-pressed', String(!i === k))); leg.textContent = T.niveis[v.nivel] + (mb ? ' ' + (k ? T.mobNota : T.semMobNota) : ''); };
      const mobilar = async k => { diz(k); mb[0].setAttribute('aria-busy', String(k)); try { await v.mobilia(k); } catch (e) { console.warn('Mobília indisponível:', e); if (n === vez) { diz(false); v.mobilia(false); leg.textContent = T.mobFalha; } } mb[0].removeAttribute('aria-busy'); };
      el.append(h('div', { class: 'veu' }), mb ? h('div', { class: 'mob', role: 'group', 'aria-label': T.mobLabel }, mb) : '', ns.length > 1 ? h('div', { class: 'mob pisos', role: 'group', 'aria-label': T.pisos }, ns.map(k => h('button', { 'aria-pressed': String(k === piso), onclick: () => k === piso || abrir('m3', { piso: k }) }, T.nPiso(k)))) : '', sai, h('div', { class: 'pe' }, dica, h('div', { class: 'vistas' }, bts), tempo), ecra() || ''); diz(false);
      const comeca = () => { if (op.div) entrar(op.div); else if (v.vistas.includes(op.vista)) { v.vista(op.vista, 0); marca(op.vista); if (op.sol) v.guia(true); } else { const k = plano ? 'semteto' : 'exterior'; v.vista(k, plano ? 1800 : 0); marca(k); } };
      // Para entrar numa divisão espera pela mobília, que decide de onde se olha. Até lá mostra a maquete.
      if (mb && (op.div || op.vista === 'andar')) { v.vista('semteto', 0); marca('semteto'); mobilar(true).then(() => { if (n === vez && v.modo === 'semteto') comeca(); }); } else { comeca(); if (mb) mobilar(true); }
    } catch (e) { console.warn('Modelo 3D indisponível:', e); if (n === vez) semGrafico(); }
  }
  const abas = h('div', { class: 'abas', role: 'tablist', 'aria-label': T.expH }, modos().map(([k, t]) => k[0] === '>' ? h('button', { onclick: () => ir(k.slice(1)) }, t) : h('button', { role: 'tab', 'data-m': k, onclick: () => abrir(k) }, t)));
  function abrir(k, op) { vez++; limpa(); atual = k; abas.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === k))); if (k === 'fotos') return fotos(op); if (k === 'pano') return pano(op); if (k === 'm3') return m3(op); if (k === 'sala') return sala(); el.append(h('video', { src: url(D.video), controls: true, playsInline: true, preload: 'metadata', poster: capa(D)?.src })); leg.textContent = ''; }
  if (D.fotos.some(f => !f.pano)) abrir('fotos'); else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (!atual) abrir('m3'); } }, { rootMargin: '300px' }); io.observe(el); }
  return { sec: h('section', { class: 'explorar', id: 'explorar' }, h('div', { class: 'cab' }, h('h2', {}, T.expH), abas), el, leg), abrir, destruir() { vez++; limpa(); } };
}

function secPlanta() {
  const aside = h('aside', { 'aria-live': 'polite' }), ds = h('div', { class: 'ds' }), ps = P.paredes(plano), js = P.janelas(plano, ps); let at = grupos(D).map(g => g.div.id).find(id => plano.divisoes.some(q => q.id === id)) || plano.divisoes[0].id;
  const a = q => num(P.areaUtil(plano, q.id, ps), L, 1) + ' m²', ns = P.pisos(plano), gp = ns.length > 1 ? h('div', { class: 'filtros', role: 'group', 'aria-label': T.pisos, style: 'margin-bottom:18px' }) : '';
  function pinta(foco) {
    const n = P.pisoDe(plano, at); if (gp) gp.replaceChildren(...ns.map(k => h('button', { 'aria-pressed': String(k === n), onclick: () => { at = plano.divisoes.find(q => (q.piso || 0) === k).id; pinta(); } }, T.nPiso(k))));
    ds.replaceChildren(desenhar(P.doPiso(plano, n), { ativo: at, aoEscolher: id => { at = id; pinta(true); }, rotulos: q => [nome(div(q.id)), a(q)] })); if (foco) ds.querySelector(`[data-id="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
    const q = plano.divisoes.find(x => x.id === at), fs = D.fotos.filter(f => f.div === at && !f.pano), m = P.medidas(plano, at), ru = [...new Set(js.filter(j => j.div === at && j.rumo != null).map(j => T.rumos[Math.round(j.rumo / 45) % 8]))];
    aside.replaceChildren(fs.length ? h('div', { class: 'im' }, fs.map(f => h('button', { 'aria-label': legenda(f), onclick: () => abrirFoto(fs, fs.indexOf(f), T, legenda) }, h('img', { src: f.src, alt: '', loading: 'lazy' })))) : '', h('h3', {}, nome(div(at))), h('dl', { class: 'fic' }, h('dt', {}, T.area), h('dd', {}, a(q)), h('dt', {}, T.dims), h('dd', {}, `${num(m[0], L, 1)} × ${num(m[1], L, 1)} m`), ru.length ? [h('dt', {}, T.janelas), h('dd', {}, ru.join(', '))] : ''), fs.length ? '' : h('p', { class: 'nota', style: 'margin-bottom:18px' }, T.semFoto), h('button', { class: 'bt', onclick: () => { palco.abrir('m3', { div: at }); ir('palco'); } }, icone('cubo'), T.vistas.andar));
  }
  pinta(); return h('section', { class: 'planta', id: 'planta' }, h('h2', {}, T.planH), h('p', { style: 'margin-top:12px' }, T.planP), h('div', { class: 'dois' }, h('div', {}, gp, ds, h('p', { class: 'nota', style: 'margin-top:18px' }, T.aprox)), aside));
}

function secLocal() {
  const p = posicao(D), mapa = h('div', { class: 'mapa' }), pts = (D.perto || []).map(x => ({ nome: tr(x.nome), cat: CATEGORIAS.includes(x.cat) ? x.cat : 'outro', lat: x.lat, lng: x.lng, d: x.lat != null && p.exata ? distancia(p, x) : null })).filter(x => x.nome).sort((a, b) => a.d - b.d);
  const cats = CATEGORIAS.filter(c => pts.some(x => x.cat === c)), lista = h('ul', { class: 'perto' }), bc = [null, ...cats].map(c => h('button', { onclick: () => escolhe(c) }, c ? T.cats[c] : T.catTodas)); let cat = null;
  // Sem filtro mostra o mais próximo de cada tipo; com filtro, os cinco mais próximos desse tipo.
  const visiveis = () => cat ? pts.filter(x => x.cat === cat).slice(0, 5) : cats.length > 1 ? cats.map(c => pts.find(x => x.cat === c)).sort((a, b) => a.d - b.d) : pts.slice(0, 8);
  const tempo = d => { const t = tempos(d); return t.pe <= 30 ? T.aPe(t.pe) : T.carro(t.carro); }, rota = x => `https://www.google.com/maps/dir/?api=1&origin=${p.lat},${p.lng}&destination=${x.lat},${x.lng}&travelmode=${tempos(x.d).pe <= 30 ? 'walking' : 'driving'}`;
  function escolhe(c) { cat = c; bc.forEach((b, i) => b.setAttribute('aria-pressed', String([null, ...cats][i] === c))); pinta(); mapa3d?.filtrar(c); }
  function pinta(at) { lista.replaceChildren(...visiveis().concat(at && !visiveis().includes(at) ? [at] : []).map(x => h('li', { class: x === at && 'at' }, h('button', { disabled: !mapa3d, onclick: () => { mapa3d.escolher(x); pinta(x); } }, h('span', {}, x.nome), !cat && cats.length > 1 && h('small', {}, T.cats[x.cat])), x.d != null && h('div', {}, h('strong', {}, x.d < 1 ? Math.round(x.d * 100) * 10 + ' m' : num(x.d, L, 1) + ' km'), h('small', {}, tempo(x.d), ' · ', h('a', { href: rota(x), target: '_blank', rel: 'noopener' }, T.percurso)))))); }
  async function mostrar() {
    mapa.replaceChildren(h('p', { role: 'status' }, T.carregar3d));
    try {
      const M = await import('./mapa3d.js'), cx = h('div', { class: 'cx3' }); mapa.classList.add('aberto'); mapa.replaceChildren(cx);
      mapa3d = await M.criar(cx, { centro: p, exata: D.mostrarMorada, pontos: pts.filter(x => x.lat != null), T, aoEscolher: x => { mapa3d.escolher(x); pinta(x); } }); let v = true;
      const b3 = h('button', { onclick: () => { v = !v; b3.textContent = v ? T.plano2d : '3D'; mapa3d.inclinar(v); } }, T.plano2d);
      mapa.append(h('div', { class: 'm-ctl' }, b3, h('button', { onclick: () => mapa3d.girar() }, T.girar), h('button', { 'aria-label': '+', onclick: () => mapa3d.zoom(1) }, '+'), h('button', { 'aria-label': '−', onclick: () => mapa3d.zoom(-1) }, '−'))); escolhe(cat);
    } catch (e) { console.warn('Mapa 3D indisponível:', e); mapa3d = null; mapa.classList.remove('aberto'); plana(); }
  }
  // Sem WebGL ou sem o mapa 3D fica o mapa plano.
  async function plana() {
    try { if (!$('link[data-mapa]')) document.head.append(h('link', { rel: 'stylesheet', href: 'vendor/leaflet.css', 'data-mapa': '' })); const G = (await import('../vendor/leaflet.js')).default, c = [p.lat, p.lng]; mapa.replaceChildren(); const m = G.map(mapa, { scrollWheelZoom: false }).setView(c, D.mostrarMorada ? 16 : 13); let ok = false, mau = 0;
      G.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).on('tileload', () => ok = true).on('tileerror', () => { if (++mau === 4 && !ok) { m.remove(); mapa.className = 'mapa'; mapa.replaceChildren(h('p', {}, T.falhaMapa), h('strong', {}, local())); } }).addTo(m); G.circle(c, { radius: D.mostrarMorada ? 25 : 700, color: '#183c35', weight: 1.5, fillOpacity: .14 }).addTo(m); } catch { mapa.replaceChildren(h('p', {}, T.falhaMapa), h('strong', {}, local())); }
  }
  if (p.exata) mapa.append(h('button', { class: 'bt cheio', onclick: mostrar }, icone('pino'), T.mapa3d), h('p', { class: 'nota' }, T.mapa3dDica), h('p', { class: 'nota' }, T.mapaNota));
  escolhe(null);
  return h('section', { class: 'local2', id: 'local' }, h('h2', {}, T.locH), h('p', { style: 'margin-top:12px' }, h('b', {}, local()), D.mostrarMorada && D.address ? ', ' + D.address : ''), D.exemplo ? h('p', { class: 'nota' }, T.demoLocal) : p.exata && !D.mostrarMorada ? h('p', { class: 'nota' }, T.zona) : '',
    cats.length > 1 && h('div', { class: 'filtros', role: 'group', 'aria-label': T.perto }, bc), h('div', { class: 'dois' }, p.exata ? mapa : '', pts.length ? h('div', {}, h('h3', {}, T.perto), lista, h('p', { class: 'nota' }, T.linha + ' ' + T.tempos)) : ''));
}

function secCredito() {
  const saida = h('div', { class: 'cred-r', 'aria-live': 'polite' }), comp = h('div'), sobe = h('dl', { class: 'sobe' }), oe = h('output'), oa = h('output'), e0 = v => euros(v, L);
  const calc = c => simular({ preco: D.price, entrada: D.price * c.parte / 100, anos: c.anos, taxa: c.taxa }), pc = v => num(v, L, 2) + ' %';
  const faixa = (k, min, max, step, o, t) => h('label', {}, h('span', {}, t), o, h('input', { type: 'range', min, max, step, value: String(CRED[k]), 'aria-label': t, oninput: e => { CRED[k] = +e.target.value; pinta(); } }));
  const taxa = h('input', { type: 'number', min: 0, max: 20, step: .05, inputmode: 'decimal', value: String(CRED.taxa), oninput: e => { const v = e.target.valueAsNumber; if (v >= 0 && v <= 20) { CRED.taxa = v; pinta(); } } });
  function pinta() {
    const r = calc(CRED); oe.textContent = `${e0(D.price * CRED.parte / 100)} (${CRED.parte}%)`; oa.textContent = T.credAnos(CRED.anos);
    saida.replaceChildren(h('p', {}, T.credMes), h('strong', {}, e0(r.mensal)), h('dl', { class: 'fic' }, [[T.credMont, r.montante], [T.credJuros, r.juros], [T.credTotal, r.total]].map(([a, b]) => [h('dt', {}, a), h('dd', {}, e0(b))])), h('button', { class: 'bt', onclick: () => { if (CRED.cenarios.length > 2) return aviso(T.credMax); CRED.cenarios.push({ parte: CRED.parte, anos: CRED.anos, taxa: CRED.taxa }); pinta(); } }, T.credGuardar), h('button', { class: 'lig', onclick: () => { CRED.pedido = { parte: CRED.parte, anos: CRED.anos, taxa: CRED.taxa }; aoSimular(); ir('contacto'); } }, T.credFalar));
    sobe.replaceChildren(h('dt', {}, T.credSobe), ...[1, 2].map(n => h('dd', {}, h('span', {}, T.credMais(n)), h('b', {}, `${e0(calc({ ...CRED, taxa: CRED.taxa + n }).mensal)} ${T.credPorMes}`))));
    comp.replaceChildren(CRED.cenarios.length ? h('div', { class: 'cenarios' }, h('h3', {}, T.credComp), h('ul', {}, CRED.cenarios.map((c, i) => { const q = calc(c); return h('li', {}, h('strong', {}, e0(q.mensal)), h('span', {}, `${T.credEnt}: ${c.parte}%`), h('span', {}, `${T.credAnos(c.anos)}, ${pc(c.taxa)}`), h('span', {}, `${T.credJuros}: ${e0(q.juros)}`), h('button', { class: 'ib', 'aria-label': T.credTirar, onclick: () => { CRED.cenarios.splice(i, 1); pinta(); } }, icone('fechar'))); }))) : '');
  }
  pinta(); return h('section', { class: 'credito', id: 'credito' }, h('h2', {}, T.credH), h('p', { style: 'margin-top:12px' }, T.credP), h('div', { class: 'dois' }, h('div', { class: 'cred-c' }, faixa('parte', 10, 90, 5, oe, T.credEnt), faixa('anos', 5, 40, 1, oa, T.credPrazo), h('label', {}, h('span', {}, T.credTaxa), taxa, h('small', { class: 'nota' }, T.credTaxaNota)), sobe), saida), comp, h('p', { class: 'nota', style: 'margin-top:28px;max-width:80ch' }, T.credAviso));
}

function secContacto() {
  const c = D.consultor || {}, tel = telefone(c.tel), em = email(c.email), m = h('textarea', { id: 'msg' }), dados = [tr(D.title), D.place, D.price ? euros(D.price, L) : ''];
  const am = new Date(Date.now() + 864e5), min = new Date(am - am.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), sel = (id, o) => h('select', { id, onchange: escreve }, o.map(t => h('option', {}, t)));
  const quem = h('input', { id: 'v-nome', autocomplete: 'name', oninput: escreve }), dia = h('input', { id: 'v-dia', type: 'date', min, value: min, onchange: escreve }), per = sel('v-per', [T.visManha, T.visTarde, T.visFim]), como = sel('v-como', [T.visPres, T.visVideo]), campos = h('div', { class: 'visita' }, [[quem, T.visNome], [dia, T.visDia], [per, T.visHora], [como, T.visTipo]].map(([e, t]) => h('label', { for: e.id }, t, e)), h('p', { class: 'nota' }, T.visNota));
  const bts = [T.visSim, T.visNao].map((t, i) => h('button', { onclick: () => { campos.hidden = !!i; bts.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); escreve(); } }, t));
  const sim = () => { const c = CRED.pedido, r = c && D.price && simular({ preco: D.price, entrada: D.price * c.parte / 100, anos: c.anos, taxa: c.taxa }); return r && T.credLinha(euros(r.mensal, L), euros(D.price * c.parte / 100, L), T.credAnos(c.anos), num(c.taxa, L, 2) + '%'); };
  aoSimular = escreve;
  function escreve() { if (campos.hidden) { m.value = [T.msg(...dados), sim()].filter(Boolean).join('\n'); return; } const d = dia.value ? new Date(dia.value + 'T12:00') : am; m.value = [T.msgBase(...dados), T.visLinha(new Intl.DateTimeFormat(L, { weekday: 'long', day: 'numeric', month: 'long' }).format(d), per.value, como.value), sim(), quem.value.trim() && T.visAssina(quem.value.trim())].filter(Boolean).join('\n'); }
  const bc = h('button', { class: 'bt' + (tel || em ? '' : ' cheio'), onclick: async () => { await copiar(m.value); aviso(T.copiou); } }, T.copiar); bts[0].click();
  return h('section', { class: 'contacto', id: 'contacto' }, h('div', { class: 'dois' }, h('div', {}, h('h2', {}, T.visH), h('p', { style: 'margin-top:12px' }, T.conP), h('div', { class: 'pessoa' }, url(c.foto) && h('img', { src: url(c.foto), alt: '' }), h('div', {}, h('b', {}, c.nome || D.marca?.nome || ''), c.nome && D.marca?.nome && h('span', {}, D.marca.nome), tel && h('div', {}, h('a', { href: 'tel:+' + tel }, '+' + tel.replace(/^351(\d{3})(\d{3})(\d{3})$/, '351 $1 $2 $3')))))),
    h('div', {}, h('div', { class: 'filtros', role: 'group' }, bts), campos, h('label', { for: 'msg' }, T.msgRot), m, h('div', { class: 'acoes' }, tel && h('a', { class: 'bt cheio', target: '_blank', rel: 'noopener', href: '#', onclick: e => { e.currentTarget.href = `https://wa.me/${tel}?text=${encodeURIComponent(m.value)}`; } }, T.wa), em && h('a', { class: 'bt', href: '#', onclick: e => { e.currentTarget.href = `mailto:${em}?subject=${encodeURIComponent(tr(D.title))}&body=${encodeURIComponent(m.value)}`; } }, icone('correio'), T.mail), bc), !tel && !em && h('p', { class: 'nota', style: 'margin-top:16px' }, D.exemplo ? T.semContDemo : T.semCont))));
}

function desenharPagina() {
  T = TEXTOS[L]; document.documentElement.lang = L; document.title = tr(D.title) || T.t3d; solUI?.destruir(); palco?.destruir(); mapa3d?.destruir(); mapa3d = null;
  const f = capa(D), M = D.marca || {}, nq = nQuartos(D), b = document.body, temVisita = D.fotos.some(x => x.pano) || !!plano, gs = grupos(D), todas = gs.flatMap(g => g.fotos);
  document.documentElement.dataset.letra = M.letra === 'playfair' ? 'playfair' : ''; const mc = cor(M.cor); if (mc) { b.style.setProperty('--marca', mc); b.style.setProperty('--sobre', contraste(mc).claro >= 4.5 ? '#fff' : '#202321'); }
  palco = criarPalco();
  const mudar = l => { const y = scrollY; L = l; try { localStorage.setItem('lingua', L); } catch { /* sem armazenamento */ } desenharPagina(); scrollTo(0, y); };
  const area = D.areaUtil || D.areaBruta, dados = [nq && ['cama', T.quartos, nq], D.baths && ['banho', T.banhos, D.baths], area && ['area', D.areaUtil ? T.area : T.areaB, num(area, L) + ' m²'], D.garage && ['carro', T.estac, T.lugares(+D.garage)], cabe(D) != null ? ['piso', T.piso, cabe(D)] : D.floors > 1 && ['piso', T.pisos, D.floors], D.energy && ['energia', T.energia, D.energy === 'curso' ? T.curso : D.energy], D.price && area && ['euro', T.m2, euros(D.price / area, L)]].filter(Boolean);
  const extra = [D.areaUtil && D.areaBruta && `${T.areaB}: ${num(D.areaBruta, L)} m²`, D.areaExt && `${T.areaE}: ${num(D.areaExt, L)} m²`, ...['pool', 'garden', 'lift', 'ac'].filter(k => D[k]).map(k => T.carac[k]), ...['balconies', 'terraces'].filter(k => D[k] > 0).map(k => `${T.carac[k]}: ${D[k]}`), D.year && `${T.carac.year}: ${D.year}`, D.state && `${T.carac.state}: ${T.estados[D.state] || D.state}`].filter(Boolean);
  const tx = tr(D.desc), hi = D.destaques?.[L]?.length ? D.destaques[L] : D.destaques?.pt || [], menu = h('nav', { class: 'menu', 'aria-label': tr(D.title) }, h('b', {}, tr(D.title)), [todas.length && ['galeria', 'foto', 'fotos'], ['explorar', 'cubo', 'explorar'], plano && ['planta', 'planta', 'planta'], ['sol', 'sol', 'sol'], ['contacto', 'correio', 'contacto']].filter(Boolean).map(([id, i, t]) => h('button', { onclick: () => ir(id) }, icone(i), T.nav[t])));
  solUI = criarSol(D, plano, T, nome, { verNoModelo: () => { palco.abrir('m3', { vista: plano ? 'semteto' : 'aerea', sol: true }); ir('palco'); } });
  const chefe = h('header', { class: 'capa' }, f && h('img', { src: f.src, alt: legenda(f), fetchpriority: 'high', style: f.mini && `background:center/cover url("${f.mini}")` }), h('div', { class: 'topo' }, h('div', { class: 'logo' }, url(M.logo) ? h('img', { src: url(M.logo), alt: M.nome || '' }) : M.nome || ''), h('div', {}, h('select', { class: 'lingua', 'aria-label': T.linguaRot, onchange: e => mudar(e.target.value) }, linguas(D).map(l => h('option', { value: l, lang: l, selected: l === L }, TEXTOS[l].lingua))), h('button', { class: 'ib', 'aria-label': T.partilhar, onclick: partilhar }, icone('partilhar')))),
    h('div', { class: 'txt' }, h('p', { class: 'local' }, local()), h('h1', {}, tr(D.title)), h('p', { class: 'num' }, D.price && h('span', {}, euros(D.price, L)), D.beds && h('span', {}, D.beds), area && h('span', {}, num(area, L) + ' m²')), h('div', { class: 'acoes' }, h('button', { class: 'bt claro', onclick: () => ir('explorar') }, T.explorar), temVisita && h('button', { class: 'bt', onclick: () => { D.fotos.some(x => x.pano) && !D.exemplo ? palco.abrir('pano') : plano ? palco.abrir('m3', { vista: 'andar' }) : palco.abrir('pano'); ir('palco'); } }, T.visita))));
  b.replaceChildren(h('a', { class: 'saltar', href: '#conteudo', onclick: e => { e.preventDefault(); ir('conteudo'); } }, T.saltar), D.exemplo && h('div', { class: 'demo' }, h('span', {}, T.exemplo), !document.documentElement.dataset.imovel && !new URLSearchParams(location.search).has('p') && h('a', { href: 'estudio/' }, T.criar)) || '', chefe,
    h('main', { id: 'conteudo' }, h('section', { 'aria-label': T.descH, style: 'padding-block:0' }, h('dl', { class: 'dados' }, dados.map(([i, t, v]) => h('div', {}, icone(i), h('dt', {}, t), h('dd', {}, String(v)))))), palco.sec,
      (tx || hi.length || extra.length) ? h('section', { class: 'casa' }, h('div', {}, h('h2', {}, T.descH), hi.length ? h('ul', {}, hi.map(x => h('li', {}, x))) : ''), h('div', {}, tx && h('p', { class: 'corpo', lang: L !== 'pt' && !D.desc?.[L] ? 'pt' : null }, tx), L !== 'pt' && tx && !D.desc?.[L] && h('p', { class: 'nota' }, T.orig), extra.length ? h('p', { class: 'extra' }, extra.join('. ') + '.') : '', url(D.certificado) && h('p', { style: 'margin-top:14px' }, h('a', { href: url(D.certificado), target: '_blank', rel: 'noopener' }, T.certificado)))) : '',
      todas.length ? h('section', { class: 'galeria', id: 'galeria' }, h('div', { class: 'cab' }, h('h2', {}, T.galH), h('button', { class: 'bt', onclick: () => abrirTodas(gs, T, nome, legenda) }, T.todas(todas.length))), h('div', { class: 'mosaico' }, [f, ...todas.filter(x => x !== f)].filter(Boolean).slice(0, todas.length >= 5 ? 5 : 1).map(x => h('button', { 'aria-label': legenda(x), onclick: () => abrirFoto(todas, todas.indexOf(x), T, legenda) }, h('img', { src: x.src, alt: '', loading: 'lazy' }))))) : '',
      D.renders.length ? h('section', { class: 'galeria', id: 'renders' }, h('div', { class: 'cab' }, h('div', {}, h('h2', {}, T.renH), h('p', { class: 'nota' }, T.renP))), h('div', { class: 'mosaico' }, D.renders.slice(0, D.renders.length >= 5 ? 5 : 1).map((x, i) => h('button', { 'aria-label': legenda(x), onclick: () => abrirFoto(D.renders, i, T, legenda) }, h('img', { src: x.src, alt: '', loading: 'lazy' }))))) : '',
      plano ? secPlanta() : '', solUI.el, D.place ? secLocal() : '', D.price && D.credito ? secCredito() : '', secContacto()),
    h('footer', {}, h('strong', {}, M.nome || ''), M.ami && h('span', {}, `${T.ami} ${M.ami}`), M.assinatura && h('span', {}, M.assinatura), D.exemplo && h('span', {}, T.exemplo), D.creditos?.length ? h('details', {}, h('summary', {}, T.creditos), h('ul', {}, D.creditos.map(([a, q, u]) => h('li', {}, a + ': ', /^https:/.test(u) ? h('a', { href: u, rel: 'noopener', target: '_blank' }, q) : q)))) : ''), menu);
  new IntersectionObserver(([e]) => menu.classList.toggle('on', !e.isIntersecting), { rootMargin: '-35% 0px 0px' }).observe(chefe);
}

try {
  D = await carregar(); D.renders = (D.renders || []).map(f => ({ ...f, render: true })); for (const f of [...D.fotos, ...D.renders]) { f.src = url(f.src); f.mini = url(f.mini); } D.fotos = D.fotos.filter(f => f.src); D.renders = D.renders.filter(f => f.src); plano = planta(D);
  try { L = localStorage.getItem('lingua'); } catch { /* sem armazenamento */ } const ls = linguas(D); if (!ls.includes(L)) L = ls.find(l => navigator.language?.toLowerCase().startsWith(l)) || (ls.includes('en') ? 'en' : 'pt');
  desenharPagina(); document.documentElement.dataset.pronto = '1';
} catch (e) { console.warn(e); T = TEXTOS[/^pt/i.test(navigator.language) ? 'pt' : 'en']; document.title = T.erroH; document.body.replaceChildren(h('section', { class: 'erro' }, h('h1', { style: 'font-size:clamp(40px,7vw,72px)' }, T.erroH), h('p', {}, T.erroP))); }
