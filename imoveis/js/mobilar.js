// Onde fica cada móvel, a partir da planta. Sem DOM nem Three.js. Nunca tapa portas nem janelas e deixa sempre caminho até ao centro de cada divisão.
import * as P from './planta.js';
// peça: [largura, profundidade, altura]; as costas ficam na parede
export const MEDIDAS = {
  tv: [2.1, .44, 1.5], tvS: [1.5, .44, 1.5], sofa: [2.5, .98, .8], sofaS: [1.9, .98, .8], cafe: [1.2, .6, .4], tapete: [2.9, 2.1, .01], jantar: [1.9, 2, .76], jantar4: [1.25, 1.9, .76], poltrona: [.85, .95, .9], candeeiro: [.4, .4, 1.6], planta: [.62, .62, 1.3], planta2: [.66, .64, .85],
  cama: [2.5, 2.18, 1.05], camaS: [1.9, 2.18, 1.05], camaI: [1.45, 2.18, 1.05], roupeiroL: [2.4, .6, 2.45], roupeiro: [1.8, .6, 2.45], roupeiroS: [1.2, .6, 2.45], comoda: [1.2, .42, 1.5], secretaria: [1.4, .65, .76],
  bancada: [0, .62, .92], alto: [1.2, .62, 2.45], suspenso: [0, .36, 2.2], consola: [1.1, .32, 2], estante: [1.2, .4, 2.1], lavatorio: [1.2, .5, 2], lavatorioS: [.8, .48, 2], sanita: [.42, .6, 1.05], duche: [1.5, .9, 2.1], ducheS: [.9, .9, 2.1], exterior: [1.75, .8, .85],
};
const cantos = (o, dx, dy, w, d) => { const [nx, ny] = [-dy, dx]; return [[-w / 2, 0], [w / 2, 0], [w / 2, d], [-w / 2, d]].map(([a, b]) => [o[0] + dx * a + nx * b, o[1] + dy * a + ny * b]); };
// Eixos separadores entre dois polígonos convexos.
export function toca(a, b, folga = 0) { for (const p of [a, b]) for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length], L = Math.hypot(u - x, v - y) || 1, n = [(v - y) / L, (x - u) / L], pr = q => q.map(c => c[0] * n[0] + c[1] * n[1]), A = pr(a), B = pr(b); if (Math.max(...A) <= Math.min(...B) - folga + 1e-6 || Math.max(...B) <= Math.min(...A) - folga + 1e-6) return false; } return true; }

export function mobilar(planta, ps = P.paredes(planta)) {
  const saida = [];
  for (const q of planta.divisoes) {
    const pol = q.poligono, ocupado = [], n = pol.length;
    const lados = pol.map((a, i) => {
      const b = pol[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; let dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, o = a;
      if (!P.dentro([(a[0] + b[0]) / 2 - dy * .05, (a[1] + b[1]) / 2 + dx * .05], pol)) { dx = -dx; dy = -dy; o = b; } // a normal (-dy, dx) aponta para dentro
      const t = p => (p[0] - o[0]) * dx + (p[1] - o[1]) * dy, meus = ps.filter(w => w.divs.includes(q.id) && [w.a, w.b].every(p => Math.abs((p[0] - o[0]) * -dy + (p[1] - o[1]) * dx) < .12) && Math.min(Math.max(t(w.a), t(w.b)), L) - Math.max(Math.min(t(w.a), t(w.b)), 0) > .05);
      const vaos = meus.flatMap(w => w.vaos.map(v => { const f = v.centro / w.comprimento, c = t([w.a[0] + (w.b[0] - w.a[0]) * f, w.a[1] + (w.b[1] - w.a[1]) * f]); return { a: c - v.largura / 2 - .06, b: c + v.largura / 2 + .06, c, y: v.peitoril, tipo: v.tipo }; }));
      return { o, dx, dy, L, i, vaos, e: Math.max(.02, ...meus.map(w => w.tipo === 'guarda' ? .05 : w.espessura / 2)) };
    });
    // Espaço livre à frente de portas e passagens.
    for (const l of lados) for (const v of l.vaos) if (v.y < .1) ocupado.push(cantos([l.o[0] + l.dx * v.c, l.o[1] + l.dy * v.c], l.dx, l.dy, v.b - v.a - .1, l.e + ({ porta: v.b - v.a - .06, passagem: .6 }[v.tipo] || .42)));
    const cabe = c => c.every(p => P.dentro(p, pol) && lados.every(l => P.distSeg(p, l.o, [l.o[0] + l.dx * l.L, l.o[1] + l.dy * l.L]).d > l.e - .015)) && !pol.some(p => toca([p, p], c)) && !ocupado.some(o => toca(o, c, .01));
    const junta = (k, l, c, desvio = 0, x = {}) => { const M = MEDIDAS[k], w = x.w || M[0], o = [l.o[0] + l.dx * c - l.dy * (l.e + desvio), l.o[1] + l.dy * c + l.dx * (l.e + desvio)], r = cantos(o, l.dx, l.dy, w, M[1]); return { k, div: q.id, x: o[0], y: o[1], dx: l.dx, dy: l.dy, w, d: M[1], h: M[2], r, lado: l, c, ...x }; };
    const poe = m => { saida.push(m); if (!m.mole) ocupado.push(m.r); return m; };
    // Melhor sítio encostado a uma parede. nota(candidato) mais baixa ganha; extra(candidato) pode recusar.
    const tenta = (k, { modo = 'meio', frente = .6, nota = () => 0, extra = () => true, w } = {}) => {
      const M = MEDIDAS[k], W = w || M[0]; let bom = null;
      for (const l of lados) for (let c = l.e + W / 2; c <= l.L - l.e / 2 - W / 2 + .001; c += .05) {
        if (l.vaos.some(v => c - W / 2 < v.b && c + W / 2 > v.a && (v.y < .1 || M[2] > v.y))) continue;
        const m = junta(k, l, c, 0, { w: W }); if (!cabe(m.r)) continue;
        const livre = cantos([m.x - l.dy * M[1], m.y + l.dx * M[1]], l.dx, l.dy, W * .7, frente); if (!livre.every(p => P.dentro(p, pol)) || saida.some(s => s.div === q.id && !s.mole && toca(s.r, livre, .02)) || !extra(m)) continue;
        const s = (modo === 'meio' ? Math.abs(c - l.L / 2) * .4 : Math.min(c - W / 2, l.L - c - W / 2)) + nota(m); if (!bom || s < bom.s) bom = { m, s };
      }
      return bom && poe(bom.m);
    };
    const um = (ks, o) => { for (const k of ks) { const m = tenta(k, o); if (m) return m; } return null; };
    const janela = l => l.vaos.some(v => v.tipo === 'janela' || v.tipo === 'envidracado'), porta = lados.find(l => l.vaos.some(v => v.tipo === 'porta')), oposta = l => porta ? 1 + l.dx * porta.dx + l.dy * porta.dy : 0;

    if (q.tipo === 'sala') {
      // Televisão numa parede livre, com o sofá em frente à distância certa.
      let sofa = null; const par = m => { for (const k of ['sofa', 'sofaS']) for (const dist of [3.5, 3.2, 2.9, 2.6, 2.35]) { const o = [m.x - m.dy * dist, m.y + m.dx * dist], r = cantos(o, -m.dx, -m.dy, MEDIDAS[k][0], MEDIDAS[k][1]); if (cabe(r)) return { k, div: q.id, x: o[0], y: o[1], dx: -m.dx, dy: -m.dy, w: MEDIDAS[k][0], d: MEDIDAS[k][1], h: MEDIDAS[k][2], r, dist }; } return null; };
      const tv = um(['tv', 'tvS'], { frente: 1, nota: m => (janela(m.lado) ? 1.2 : 0) + ((s => s ? (3.5 - s.dist) + (s.k === 'sofaS' ? .5 : 0) : 9)(par(m))), extra: m => !!par(m) });
      if (tv) {
        sofa = poe(par(tv)); const nx = -tv.dy, ny = tv.dx, no = (k, v, x = {}) => { const o = [tv.x + nx * v, tv.y + ny * v]; return { k, div: q.id, x: o[0], y: o[1], dx: tv.dx, dy: tv.dy, w: MEDIDAS[k][0], d: MEDIDAS[k][1], h: MEDIDAS[k][2], r: cantos(o, tv.dx, tv.dy, MEDIDAS[k][0], MEDIDAS[k][1]), ...x }; };
        const mesa = no('cafe', sofa.dist - .98 - .42 - .6); if (sofa.dist > 2.5 && cabe(mesa.r)) poe(mesa);
        const t = no('tapete', sofa.dist - .98 - 1.75, { mole: true }); if (t.r.every(p => P.dentro(p, pol) && lados.every(l => P.distSeg(p, l.o, [l.o[0] + l.dx * l.L, l.o[1] + l.dy * l.L]).d > l.e))) poe(t);
      }
      // Mesa de jantar no espaço que sobrar, o mais folgada possível.
      const [x0, y0, x1, y1] = P.caixa([pol]), eixos = lados.filter((l, i) => i === lados.findIndex(m => Math.abs(m.dx * l.dx + m.dy * l.dy) > .99));
      for (const k of ['jantar', 'jantar4']) { let bom = null; const [w, d, h] = MEDIDAS[k];
        for (const l of eixos) for (let x = x0; x <= x1; x += .1) for (let y = y0; y <= y1; y += .1) { const o = [x, y], r = cantos(o, l.dx, l.dy, w, d); if (!cabe(r)) continue; const f = cantos([x + l.dy * .2, y - l.dx * .2], l.dx, l.dy, w + .3, d + .4), s = (f.every(p => P.dentro(p, pol)) ? 0 : 1) + (ocupado.some(b => toca(b, f)) ? 1 : 0) + (sofa ? .1 * Math.hypot(x - sofa.x, y - sofa.y) : 0); if (!bom || s < bom.s) bom = { s, m: { k, div: q.id, x, y, dx: l.dx, dy: l.dy, w, d, h, r } }; }
        if (bom && bom.s < 1.6) { poe(bom.m); break; } }
      if (tv) um(['poltrona'], { frente: .5, nota: m => Math.hypot(m.x - tv.x, m.y - tv.y) * .2 });
      um(['candeeiro'], { modo: 'canto', frente: .2, nota: m => sofa ? Math.hypot(m.x - sofa.x, m.y - sofa.y) * .4 : 0 }); um(['planta'], { modo: 'canto', frente: .2, nota: m => (janela(m.lado) ? -.4 : 0) });
    } else if (q.tipo === 'cozinha') {
      // Bancada no troço de parede mais comprido sem portas.
      const trocos = lados.flatMap(l => { const c = [l.e, ...l.vaos.filter(v => v.y < .92).sort((a, b) => a.a - b.a).flatMap(v => [v.a, v.b]), l.L - l.e], r = []; for (let i = 0; i < c.length; i += 2) if (c[i + 1] - c[i] > 1.2) r.push({ l, a: c[i], b: c[i + 1] }); return r; }).sort((a, b) => b.b - b.a - (a.b - a.a) || janela(b.l) - janela(a.l));
      for (const { l, a, b } of trocos) {
        const jan = l.vaos.filter(v => v.y >= .92 && v.b > a && v.a < b), fundo = b - a; let A = a, B = b, alto = null;
        if (fundo > 3) { const livre = (x, y) => !jan.some(v => v.a < y && v.b > x), c = livre(b - 1.2, b) ? b - .6 : livre(a, a + 1.2) ? a + .6 : null; if (c) { const m = junta('alto', l, c); if (cabe(m.r)) { alto = m; c > (a + b) / 2 ? B = b - 1.2 : A = a + 1.2; } } }
        const w = Math.min(B - A, 4.2) - .01, c = B === b ? A + w / 2 : B - w / 2, pia = Math.max(-w / 2 + .4, Math.min(w / 2 - .4, jan[0] ? jan[0].c - c : -w / 4)), m = junta('bancada', l, c, 0, { w, pia, placa: w > 1.7 ? (pia > 0 ? pia - Math.min(1.1, pia + w / 2 - .35) : pia + Math.min(1.1, w / 2 - .35 - pia)) : null, janela: !!jan.length });
        if (!cabe(m.r)) continue; poe(m); if (alto) poe(alto);
        let i = c - w / 2; for (const v of [...jan.sort((p, r) => p.a - r.a), { a: c + w / 2, b: 0 }]) { const f = Math.min(v.a, c + w / 2); if (f - i > .55) poe(junta('suspenso', l, (i + f) / 2, 0, { w: f - i - .02, mole: true })); i = Math.max(i, v.b); }
        break;
      }
    } else if (q.tipo === 'quarto' || q.tipo === 'suite') {
      um(['cama', 'camaS', 'camaI'], { frente: .5, nota: m => (janela(m.lado) ? .8 : 0) + (m.lado === porta ? .6 : 0) });
      um(['roupeiroL', 'roupeiro', 'roupeiroS'], { modo: 'canto', frente: .55, nota: m => janela(m.lado) ? .5 : 0 }); um(['comoda'], { frente: .5 }); um(['planta2'], { modo: 'canto', frente: .2 });
    } else if (q.tipo === 'wc') {
// Se com duche não couber o resto, tenta um mais pequeno e depois nenhum.
      for (const [d, lav] of [['duche', 'lavatorio'], ['duche', 'lavatorioS'], ['ducheS', 'lavatorio'], ['ducheS', 'lavatorioS'], [null, 'lavatorio'], [null, 'lavatorioS']]) {
        const n0 = saida.length, o0 = ocupado.length; if (d && !um([d], { modo: 'canto', frente: .5, nota: m => oposta(m.lado) })) continue;
        const l = um([lav], { modo: lav === 'lavatorio' ? 'meio' : 'canto', frente: .55, nota: m => m.lado === porta ? .8 : 0 }), w = um(['sanita'], { modo: 'canto', frente: .5, nota: m => m.lado === porta ? .5 : 0 }); if (l && w || !d && lav === 'lavatorioS') break; saida.length = n0; ocupado.length = o0;
      }
    } else if (q.tipo === 'escritorio') { um(['secretaria'], { frente: .8, nota: m => janela(m.lado) ? -.5 : 0 }); um(['estante'], { frente: .5 }); um(['planta2'], { modo: 'canto', frente: .2 }); }
    else if (q.tipo === 'despensa') um(['estante'], { frente: .5 });
    else if (q.tipo === 'hall') um(['consola'], { frente: .8 });
    else if (q.tipo === 'terraco' || q.tipo === 'varanda') { const g = m => ps.some(w => w.tipo === 'guarda' && P.distSeg([m.x, m.y], w.a, w.b).d < .15) ? 0 : 1; um(['exterior'], { frente: .5, nota: g }); um(['planta'], { modo: 'canto', frente: .2, nota: g }); um(['planta2'], { modo: 'canto', frente: .2, nota: g }); }
  }
  // O que cortar o caminho entre a entrada e o centro de uma divisão sai.
  const sai = ['planta2', 'planta', 'candeeiro', 'comoda', 'poltrona', 'consola', 'estante', 'roupeiroS', 'roupeiro', 'roupeiroL', 'jantar', 'jantar4', 'exterior', 'cafe'], semSaida = new Set(isoladas(planta, ps, []));
  for (let volta = 0; volta < 60; volta++) { const presas = isoladas(planta, ps, saida).filter(d => !semSaida.has(d)); if (!presas.length) break; const m = saida.filter(s => sai.includes(s.k)).sort((a, b) => (presas.includes(b.div) - presas.includes(a.div)) || sai.indexOf(a.k) - sai.indexOf(b.k))[0]; if (!m) break; saida.splice(saida.indexOf(m), 1); }
  return saida.map(({ lado, c, ...m }) => m);
}
// Divisões a que não se chega a pé, com 22 cm para cada lado da pessoa.
export function isoladas(planta, ps, moveis, S = .1, raio = .22) {
  const casa = planta.divisoes.filter(q => q.tipo !== 'piscina' && q.tipo !== 'jardim'); if (!casa.length) return [];
  const [x0, y0, x1, y1] = P.caixa(casa.map(q => q.poligono)), W = Math.ceil((x1 - x0) / S), H = Math.ceil((y1 - y0) / S), dono = new Int16Array(W * H).fill(-1), obst = moveis.filter(m => !m.mole);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = [x0 + (i + .5) * S, y0 + (j + .5) * S], d = casa.findIndex(q => P.dentro(p, q.poligono)); if (d >= 0 && livrePara(p, ps, obst, raio)) dono[j * W + i] = d; }
  const visto = new Uint8Array(W * H), rua = ps.find(w => w.tipo === 'exterior' && w.vaos.some(v => v.tipo === 'porta')), v = rua?.vaos.find(v => v.tipo === 'porta'), e = rua ? [rua.a[0] + (rua.b[0] - rua.a[0]) * v.centro / rua.comprimento, rua.a[1] + (rua.b[1] - rua.a[1]) * v.centro / rua.comprimento] : P.centro(casa.reduce((a, b) => P.area(a.poligono) > P.area(b.poligono) ? a : b).poligono);
  let ini = -1, md = 9; dono.forEach((d, k) => { if (d < 0) return; const m = Math.hypot(x0 + (k % W + .5) * S - e[0], y0 + ((k / W | 0) + .5) * S - e[1]); if (m < md) { md = m; ini = k; } }); if (ini < 0) return casa.map(q => q.id);
  const fila = [ini], conta = casa.map(() => 0), total = casa.map(() => 0); visto[ini] = 1; for (let f = 0; f < fila.length; f++) { const k = fila[f], x = k % W; conta[dono[k]]++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = k + a + b * W; if (x + a < 0 || x + a >= W || n < 0 || n >= W * H || visto[n] || dono[n] < 0) continue; visto[n] = 1; fila.push(n); } }
  dono.forEach(d => d >= 0 && total[d]++);
  return casa.filter((q, i) => conta[i] < Math.max(3, total[i] * .5)).map(q => q.id);
}
// Uma pessoa cabe neste ponto: as paredes e os móveis travam, as portas e passagens não.
export const livrePara = (p, ps, moveis, raio = .2) => ps.every(w => { const q = P.distSeg(p, w.a, w.b); return q.d > w.espessura / 2 + raio || w.vaos.some(v => v.peitoril < .1 && Math.abs(q.t * w.comprimento - v.centro) < v.largura / 2 - .12); }) && !moveis.some(m => P.dentro(p, m.r) || m.r.some((a, i) => P.distSeg(p, a, m.r[(i + 1) % 4]).d < raio));
