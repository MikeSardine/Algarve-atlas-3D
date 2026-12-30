// Geometria da planta, em metros, com y para baixo. Sem DOM nem Three.js, para poder ser usada por qualquer motor gráfico.
// planta = { rumo: azimute para onde aponta o topo do desenho (ou null), pd: pé-direito, divisoes: [{ id, tipo, poligono, piso }], vaos: [{ id, tipo, x, y, largura, altura, peitoril, piso }] }
// piso em falta é o piso 0. Todos os pisos partilham as mesmas coordenadas, para ficarem alinhados.
import { sol, difAng } from './solar.js';
export const ABERTO = new Set(['varanda', 'terraco', 'jardim', 'piscina']);
export const EXT = .3, INT = .12, GUARDA = 1.05;
export const VAO = { passagem: { altura: 2.4, peitoril: 0, largura: 1.2 }, porta: { altura: 2.05, peitoril: 0, largura: .8 }, janela: { altura: 1.2, peitoril: .95, largura: 1.4 }, envidracado: { altura: 2.25, peitoril: 0, largura: 2.4 } };

export const area = p => Math.abs(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) / 2);
export function centro(p) {
  let A = 0, X = 0, Y = 0;
  p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], c = x * v - u * y; A += c; X += (x + u) * c; Y += (y + v) * c; });
  const c = A ? [X / 3 / A, Y / 3 / A] : p[0];
  if (dentro(c, p)) return c;
  // Num L muito fechado o centro cai fora: procura o ponto da grelha mais longe das paredes.
  const [x0, y0, x1, y1] = caixa([p]); let m = p[0], md = -1;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const q = [x0 + (x1 - x0) * i / 16, y0 + (y1 - y0) * j / 16]; if (!dentro(q, p)) continue; const d = Math.min(...p.map((a, k) => distSeg(q, a, p[(k + 1) % p.length]).d)); if (d > md) { md = d; m = q; } }
  return m;
}
export const dentro = ([x, y], p) => p.reduce((d, [a, b], i) => { const [u, v] = p[(i + 1) % p.length]; return (b > y) !== (v > y) && x < (u - a) * (y - b) / (v - b) + a ? !d : d; }, false);
export function caixa(ps) { const f = ps.flat(); return [Math.min(...f.map(q => q[0])), Math.min(...f.map(q => q[1])), Math.max(...f.map(q => q[0])), Math.max(...f.map(q => q[1]))]; }
export function distSeg([x, y], [a, b], [c, d]) { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L)) : 0, X = a + t * (c - a), Y = b + t * (d - b); return { d: Math.hypot(x - X, y - Y), t, x: X, y: Y }; }

export const pisos = planta => [...new Set(planta.divisoes.map(d => d.piso || 0))].sort((a, b) => a - b);
export const pisoDe = (planta, id) => planta.divisoes.find(d => d.id === id)?.piso || 0;
export const doPiso = (planta, n) => ({ ...planta, divisoes: planta.divisoes.filter(d => (d.piso || 0) === n), vaos: (planta.vaos || []).filter(v => (v.piso || 0) === n) });

// Paredes a partir das arestas das divisões: aresta partilhada é parede interior, aresta livre é exterior.
export function paredes(planta) {
  const ns = pisos(planta); if (ns.length > 1) return ns.flatMap(n => paredes(doPiso(planta, n)));
  const linhas = [];
  for (const d of planta.divisoes) d.poligono.forEach((a, i) => {
    const b = d.poligono[(i + 1) % d.poligono.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < .05) return;
    let ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    if (ux < -1e-6 || (Math.abs(ux) < 1e-6 && uy < 0)) { ux = -ux; uy = -uy; }
    const off = -a[0] * uy + a[1] * ux; // distância com sinal à origem
    let l = linhas.find(l => Math.abs(l.ux * uy - l.uy * ux) < .02 && l.ux * ux + l.uy * uy > 0 && Math.abs(l.off - (-a[0] * l.uy + a[1] * l.ux)) < .1);
    if (!l) linhas.push(l = { ux, uy, off, arestas: [] });
    const t = q => q[0] * l.ux + q[1] * l.uy, s = [t(a), t(b)].sort((m, n) => m - n);
    l.arestas.push({ s, d });
  });
  const r = [];
  for (const l of linhas) {
    const cortes = [...new Set(l.arestas.flatMap(e => e.s).map(v => Math.round(v * 100) / 100))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .03);
    const p = t => [t * l.ux - l.off * l.uy, t * l.uy + l.off * l.ux];
    let u = null;
    for (let i = 0; i < cortes.length - 1; i++) {
      const m = (cortes[i] + cortes[i + 1]) / 2, ds = l.arestas.filter(e => e.s[0] < m && e.s[1] > m).map(e => e.d);
      const casa = ds.filter(d => !ABERTO.has(d.tipo)), fora = ds.filter(d => ABERTO.has(d.tipo));
      const tipo = casa.length > 1 ? 'interior' : casa.length ? 'exterior' : fora.length === 1 && ['varanda', 'terraco'].includes(fora[0].tipo) ? 'guarda' : null;
      const ids = [...new Set(ds.map(d => d.id))].sort().join();
      if (!tipo) { u = null; continue; }
      if (u && u.tipo === tipo && u.ids === ids && Math.abs(u.t1 - cortes[i]) < .01) { u.t1 = cortes[i + 1]; u.b = p(u.t1); continue; }
      r.push(u = { a: p(cortes[i]), b: p(cortes[i + 1]), t0: cortes[i], t1: cortes[i + 1], tipo, ids, divs: [...new Set(ds.map(d => d.id))], espessura: tipo === 'exterior' ? EXT : tipo === 'interior' ? INT : .02, altura: tipo === 'guarda' ? GUARDA : planta.pd || 2.7 });
    }
  }
  for (const w of r) { w.comprimento = w.t1 - w.t0; w.vaos = []; }
  for (const v of planta.vaos || []) {
    let m = null;
    for (const w of r) { if (w.tipo === 'guarda') continue; const q = distSeg([v.x, v.y], w.a, w.b); if (q.d < .45 && (!m || q.d < m.q.d)) m = { w, q }; }
    if (!m) continue;
    const larg = Math.min(v.largura || VAO[v.tipo].largura, m.w.comprimento - .1);
    if (larg < .3) continue;
    const c = Math.max(larg / 2 + .05, Math.min(m.w.comprimento - larg / 2 - .05, m.q.t * m.w.comprimento));
    m.w.vaos.push({ ...VAO[v.tipo], ...v, largura: larg, centro: c });
  }
  for (const w of r) w.vaos.sort((a, b) => a.centro - b.centro);
  return r.map(({ t0, t1, ids, ...w }) => w);
}
// Área entre paredes: desconta meia parede em cada aresta.
export function areaUtil(planta, id, ps = paredes(planta)) {
  const d = planta.divisoes.find(x => x.id === id);
  if (ABERTO.has(d.tipo)) return area(d.poligono);
  return Math.max(0, area(d.poligono) - ps.filter(w => w.divs.includes(id)).reduce((a, w) => a + w.comprimento * w.espessura / 2, 0));
}
export function medidas(planta, id) {
  const d = planta.divisoes.find(x => x.id === id), [a, b, c, e] = caixa([d.poligono]), f = ABERTO.has(d.tipo) ? 0 : INT;
  return [c - a - f, e - b - f].sort((x, y) => y - x);
}
export const azimute = (planta, dx, dy) => planta.rumo == null ? null : (Math.atan2(dx, -dy) * 180 / Math.PI + planta.rumo + 360) % 360;

// Janelas de cada divisão que dão para fora, com a direção para onde olham.
export function janelas(planta, ps = paredes(planta)) {
  const r = [];
  for (const w of ps) {
    if (w.tipo !== 'exterior') continue;
    const div = planta.divisoes.find(d => w.divs.includes(d.id) && !ABERTO.has(d.tipo)), L = w.comprimento;
    let nx = -(w.b[1] - w.a[1]) / L, ny = (w.b[0] - w.a[0]) / L;
    const mx = (w.a[0] + w.b[0]) / 2, my = (w.a[1] + w.b[1]) / 2;
    if (dentro([mx + nx * .2, my + ny * .2], div.poligono)) { nx = -nx; ny = -ny; }
    for (const v of w.vaos) if (v.tipo === 'janela' || v.tipo === 'envidracado') { const t = v.centro / L, x = w.a[0] + t * (w.b[0] - w.a[0]), y = w.a[1] + t * (w.b[1] - w.a[1]); r.push({ div: div.id, x: x + nx * .2, y: y + ny * .2, z: v.peitoril + v.altura / 2, rumo: azimute(planta, nx, ny), largura: v.largura }); }
  }
  return r;
}
// Lança um raio do ponto até ao sol e vê se alguma parede da própria casa o tapa.
export function livre(planta, ps, x, y, z, p) {
  const a = (p.az - planta.rumo) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), tan = Math.tan(p.el * Math.PI / 180);
  for (const w of ps) {
    if (w.tipo === 'guarda') continue;
    const ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-9) continue;
    const fx = w.a[0] - x, fy = w.a[1] - y, t = (fx * ey - fy * ex) / det, u = (fx * dy - fy * dx) / det;
    if (t > .05 && u >= 0 && u <= 1 && z + t * tan < w.altura + .3) return false;
  }
  return true;
}
// Momentos do dia com sol direto em cada divisão. Só inclui divisões cuja orientação é conhecida.
export function solPorDivisao(planta, posicoes) {
  if (planta?.rumo == null) return new Map();
  // shortcut: cada piso sozinho, sem a sombra que um piso faz no outro; juntar quando houver terraços debaixo de um piso recuado.
  const ns = pisos(planta); if (ns.length > 1) return new Map(ns.flatMap(n => [...solPorDivisao(doPiso(planta, n), posicoes)]));
  const ps = paredes(planta), js = janelas(planta, ps), r = new Map();
  for (const d of planta.divisoes) {
    if (d.tipo === 'jardim' || d.tipo === 'piscina') continue;
    const mj = js.filter(j => j.div === d.id);
    if (ABERTO.has(d.tipo)) { const [x, y] = centro(d.poligono); r.set(d.id, posicoes.filter(p => p.el > 2 && livre(planta, ps, x, y, .5, p))); }
    else if (mj.length) r.set(d.id, posicoes.filter(p => p.el > 2 && mj.some(j => difAng(p.az, j.rumo) < 85 && livre(planta, ps, j.x, j.y, j.z, p))));
  }
  return r;
}
// Divisões ligadas por uma porta ou envidraçado.
export function ligacoes(planta, ps = paredes(planta)) {
  const r = new Map(planta.divisoes.map(d => [d.id, new Set()]));
  for (const w of ps) if (w.divs.length === 2 && w.vaos.some(v => v.tipo !== 'janela')) { r.get(w.divs[0]).add(w.divs[1]); r.get(w.divs[1]).add(w.divs[0]); }
  // As escadas ligam ao piso de cima e ao de baixo.
  const es = planta.divisoes.filter(d => d.tipo === 'escadas'); for (const a of es) for (const b of es) if (Math.abs((a.piso || 0) - (b.piso || 0)) === 1) r.get(a.id).add(b.id);
  return r;
}
// Volume ilustrativo quando não há planta: um só espaço por piso, com janelas regulares.
export function volume(d) {
  const flat = d.kind === 'flat', n = Math.min(12, Math.max(1, +d.floors || 1)), pe = flat ? 260 : Math.max(45, (+d.areaBruta || +d.areaUtil * 1.2 || 120) / n), pr = flat ? 12 : Math.min(11, Math.max(6, Math.sqrt(pe / 1.5))), la = pe / pr;
  const vaos = [], k = Math.max(2, Math.round(la / 4));
  for (let i = 0; i < k; i++) { const x = (i + .5) * la / k; vaos.push({ tipo: 'envidracado', x, y: pr, largura: Math.min(2.6, la / k * .65) }, { tipo: 'janela', x, y: 0, largura: 1.4 }); }
  if (!flat) for (const x of [0, la]) vaos.push({ tipo: 'janela', x, y: pr / 2, largura: 1.2 });
  return { rumo: d.front == null ? null : (d.front + 180) % 360, pd: 2.8, pisos: n, divisoes: [{ id: 'v', tipo: 'outro', poligono: [[0, 0], [la, 0], [la, pr], [0, pr]] }], vaos };
}
export { sol };
