// Secção da exposição solar: percurso do sol, quadro por divisão ou fachada, mapa do ano e conclusões.
import { h, s, icone, posicao, num, calmo } from './comum.js';
import * as S from './solar.js';
import * as P from './planta.js';
import { desenhar } from './planta-svg.js';

const H0 = 5, H1 = 22;
export const estado = Object.assign(new EventTarget(), { mes: new Date().getMonth(), hora: 15, mudar(o) { Object.assign(this, o); this.dispatchEvent(new Event('muda')); } });
export const agora = d => { const p = posicao(d); return S.sol(S.instante(S.ANO, estado.mes, 21, estado.hora, S.fuso(p.lng)), p.lat, p.lng); };
export const percurso = d => { const p = posicao(d); return [[5, '#c9b58a'], [11, '#c9b58a'], [estado.mes, '#d49a35']].map(([m, cor], i) => ({ pontos: S.dia(m, p.lat, p.lng), cor, forte: i === 2 })); };

// Linhas do quadro: divisões quando há planta orientada, fachadas quando só se sabe a frente.
export function linhas(d, plano, T, nome) {
  const pos = posicao(d);
  if (plano?.rumo != null) { const ids = [...P.solPorDivisao(plano, S.dia(5, pos.lat, pos.lng)).keys()], ord = d.divisoes.filter(v => ids.includes(v.id) && !['wc', 'corredor', 'escadas', 'despensa', 'lavandaria', 'garagem'].includes(v.tipo)), mem = new Map();
    return ord.map(v => ({ id: v.id, nome: nome(v), sol: m => { if (!mem.has(m)) mem.set(m, P.solPorDivisao(plano, S.dia(m, pos.lat, pos.lng))); return mem.get(m).get(v.id) || []; } })); }
  if (d.front == null) return [];
  return [['solFrente', 0], ['solTras', 180], ['solEsq', 90], ['solDir', 270]].slice(0, d.kind === 'flat' ? 2 : 4).map(([k, a]) => { const r = (d.front + a) % 360; return { id: k, nome: T[k], rumo: r, sol: m => S.dia(m, pos.lat, pos.lng).filter(p => S.naFachada(p, r)) }; });
}

export function criarSol(d, plano, T, nome, { verNoModelo } = {}) {
  const pos = posicao(d), ls = linhas(d, plano, T, nome); let esc = ls[0]?.id, toca = 0;
  const xy = p => { const r = (90 - p.el) / 90 * 50, a = p.az * Math.PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r]; }, linha = m => 'M' + S.dia(m, pos.lat, pos.lng).map(p => xy(p).map(v => v.toFixed(2)).join()).join('L');
  const cam = s('path', { class: 'cam' }), raio = s('line', { class: 'raio', x2: 0, y2: 0 }), bola = s('circle', { class: 'bola', r: 3.2 });
  let casa = null;
  if (plano?.rumo != null) { const [a, b, c, e] = P.caixa(plano.divisoes.map(q => q.poligono)), k = 19 / Math.max(c - a, e - b); casa = desenhar(P.doPiso(plano, P.pisos(plano)[0]), { margem: 0 }).firstChild; casa.setAttribute('class', 'pl'); casa.setAttribute('transform', `rotate(${plano.rumo}) scale(${k}) translate(${-(a + c) / 2} ${-(b + e) / 2})`); }
  else if (d.front != null) casa = s('g', { transform: `rotate(${d.front})` }, s('path', { d: 'M-7 -5H7V5H-7Z', fill: '#ffffff24', stroke: '#f3efe6', 'stroke-width': .7 }), s('path', { d: 'M-4 -5H4', stroke: '#f0c56a', 'stroke-width': 1.8 }));
  const ceu = s('svg', { class: 'ceu', viewBox: '-60 -60 120 120', role: 'img', 'aria-label': T.solH }, [50, 33.3, 16.7].map(r => s('circle', { class: 'an', r })), s('path', { class: 'ext', d: linha(5) }), s('path', { class: 'ext', d: linha(11) }), casa, cam, raio, bola,
    T.pontos.map((t, i) => s('text', { x: [0, 56, 0, -56][i], y: [-53, 3, 59, 3][i] }, t)), [[5, T.verao, 3, 0], [11, T.inverno, 1, 6]].map(([m, t, dx, dy]) => { const c = xy(S.dia(m, pos.lat, pos.lng).find(q => q.h >= 10.5)); return s('text', { class: 'p', x: c[0] + dx, y: c[1] + dy, style: 'text-anchor:start' }, t); }));
  const rMes = h('input', { type: 'range', min: 0, max: 11, step: 1, 'aria-label': T.solMes, oninput: e => { estado.mudar({ mes: +e.target.value }); } }), rHora = h('input', { type: 'range', min: H0, max: H1, step: .25, 'aria-label': T.solHora, oninput: e => { parar(); estado.mudar({ hora: +e.target.value }); } }), oMes = h('output'), oHora = h('output'), oDia = h('p', { class: 'nota' }), bDia = h('button', { onclick: () => toca ? parar() : tocar() });
  function parar() { cancelAnimationFrame(toca); toca = 0; bDia.replaceChildren(icone('tocar'), T.solDia); }
  function tocar() { const l = S.dia(estado.mes, pos.lat, pos.lng), a = l[0].h, b = l.at(-1).h, t0 = performance.now(), D = calmo() ? 20000 : 11000; bDia.replaceChildren(icone('pausa'), T.solParar); (function p(t) { const k = Math.min(1, Math.max(0, (t - t0) / D)); estado.mudar({ hora: a + (b - a) * k }); if (k < 1) toca = requestAnimationFrame(p); else parar(); })(t0 + 1); }
  parar();
  const quadro = h('div', { class: 'quadro' }), frases = h('ul', { class: 'frases' }), mapa = h('div'), comp = h('p', { class: 'nota' });
  const cab = h('h3');
  let mAnt = null, eAnt = null;
  function pintar() {
    const l = S.dia(estado.mes, pos.lat, pos.lng), p = agora(d), [x, y] = xy(p), cima = p.el > 0; cam.setAttribute('d', linha(estado.mes)); for (const e of [raio, bola]) e.style.visibility = cima ? 'visible' : 'hidden'; bola.setAttribute('cx', x); bola.setAttribute('cy', y); raio.setAttribute('x1', x); raio.setAttribute('y1', y);
    rMes.value = estado.mes; rHora.value = estado.hora; oMes.textContent = T.meses[estado.mes]; oHora.textContent = S.relogio(Math.round(estado.hora * 4) / 4); rMes.setAttribute('aria-valuetext', T.meses[estado.mes]); rHora.setAttribute('aria-valuetext', oHora.textContent);
    if (mAnt !== estado.mes || eAnt !== esc) { mAnt = estado.mes; eAnt = esc; oDia.textContent = T.solNascer(S.relogio(l[0].h), S.relogio(l.at(-1).h + S.PASSO));
      cab.textContent = `${T.solQuadro}, ${T.meses[estado.mes]}`;
      frases.replaceChildren(...ls.filter(r => plano?.rumo != null ? true : r.id === 'solFrente' || r.id === 'solTras').slice(0, 4).map(r => h('li', {}, T.fr[S.resumo(r.sol(estado.mes))](r.nome))));
      quadro.replaceChildren(...ls.map(r => { const q = r.sol(estado.mes), n = S.horas(q); return h('button', { class: 'l', 'aria-pressed': String(r.id === esc), onclick: () => { esc = r.id; pintar(); } }, h('span', {}, r.nome), h('span', { class: 'fita' }, S.intervalos(q).map(([a, b]) => h('i', { style: `left:${(a - H0) / (H1 - H0) * 100}%;width:${(b - a) / (H1 - H0) * 100}%` })), h('b')), h('span', {}, T.solHoras(num(n, document.documentElement.lang, 1)))); }));
      if (ls.length) { const r = ls.find(q => q.id === esc), W = 340, L = 62, cw = (W - L) / ((H1 - H0) * 2), g = s('svg', { class: 'mapaq', viewBox: `0 0 ${W} 172`, role: 'img', 'aria-label': T.solMapa(r.nome) });
        for (let m = 0; m < 12; m++) { g.append(s('text', { x: 0, y: 11 + m * 12.500, style: m === estado.mes ? 'fill:#f0d49a;font-weight:700' : '' }, T.meses[m])); const lit = new Map(r.sol(m).map(p => [Math.floor(p.h * 2), p])); for (const p of S.dia(m, pos.lat, pos.lng)) { const k = Math.floor(p.h * 2); if (p.h * 2 % 1 || p.h < H0 || p.h >= H1) continue; const q = lit.get(k); g.append(s('rect', { x: L + (k - H0 * 2) * cw, y: 3 + m * 12.500, width: cw - .7, height: 11, fill: q ? '#e3bd72' : '#fff', opacity: q ? (.35 + .65 * Math.sin(Math.min(90, q.el * 1.5) * Math.PI / 180)).toFixed(2) : .1 })); } }
        for (const t of [6, 9, 12, 15, 18, 21]) g.append(s('text', { x: L + (t - H0) * 2 * cw, y: 165, 'text-anchor': 'middle' }, t + 'h'));
        mapa.replaceChildren(h('h3', { style: 'margin-top:36px' }, T.solAno), h('p', { class: 'nota', style: 'margin-top:6px' }, T.solMapa(r.nome)), g); const n = m => num(S.horas(r.sol(m)), document.documentElement.lang, 1); comp.textContent = `${r.nome}. ${T.verao}: ${n(5)} h. ${T.inverno}: ${n(11)} h.`; } }
    for (const b of quadro.querySelectorAll('.fita b')) b.style.left = `${Math.max(0, Math.min(100, (estado.hora - H0) / (H1 - H0) * 100))}%`;
  }
  estado.addEventListener('muda', pintar); pintar();
  const el = h('section', { class: 'sol', id: 'sol' }, h('h2', {}, T.solH), h('div', { class: 'dois' },
    h('div', {}, ceu, h('div', { class: 'ctl' }, h('span', {}, T.solMes), rMes, oMes, h('span', {}, T.solHora), rHora, oHora, h('div', { class: 'fim' }, bDia, verNoModelo && h('button', { onclick: verNoModelo }, icone('cubo'), T.solVer))), h('div', { style: 'max-width:520px;margin:6px auto 0' }, oDia)),
    h('div', {}, ls.length ? [frases, cab, quadro, h('div', { class: 'regua', 'aria-hidden': 'true' }, [5, 9, 13, 17, 21].map(x => h('span', {}, x + 'h'))), mapa, comp] : h('p', { style: 'font-size:18px' }, T.solSemRumo), h('p', { class: 'nota', style: 'margin-top:26px' }, T.solNota, !pos.exata && ' ' + T.solAprox))));
  return { el, destruir() { parar(); estado.removeEventListener('muda', pintar); } };
}
