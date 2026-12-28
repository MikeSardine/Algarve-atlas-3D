// Desenho da planta em SVG, a partir da mesma geometria usada no modelo 3D.
import { s } from './comum.js';
import * as P from './planta.js';
export function desenhar(planta, { rotulos, ativo, aoEscolher, margem = .4 } = {}) {
  const [x0, y0, x1, y1] = P.caixa(planta.divisoes.map(d => d.poligono)), ps = P.paredes(planta), g = s('g');
  for (const d of planta.divisoes) {
    const [cx, cy] = P.centro(d.poligono), r = rotulos?.(d), esc = d.id === ativo;
    const larg = P.caixa([d.poligono]), cabe = r && larg[2] - larg[0] > r[0].length * .17, alto = r && larg[3] - larg[1] > 1.5;
    const n = s('g', aoEscolher ? { role: 'button', tabindex: 0, 'aria-label': r?.join(', '), 'aria-pressed': esc, 'data-id': d.id, class: esc && 'at', onclick: () => aoEscolher(d.id), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoEscolher(d.id); } } } : { class: esc && 'at' },
      s('polygon', { class: 'sala' + (P.ABERTO.has(d.tipo) ? ' fora' : ''), points: d.poligono.map(p => p.join()).join(' ') }));
    if (cabe) n.append(s('text', { x: cx, y: cy + (alto ? -.05 : .1) }, r[0]), alto && r[1] ? s('text', { x: cx, y: cy + .36, class: 'm' }, r[1]) : '');
    g.append(n);
  }
  for (const w of ps) {
    const L = w.comprimento, ang = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]) * 180 / Math.PI, k = s('g', { transform: `translate(${w.a}) rotate(${ang})`, 'pointer-events': 'none' }), e = w.espessura;
    if (w.tipo === 'guarda') { k.append(s('path', { class: 'guarda', d: `M0 0H${L}` })); g.append(k); continue; }
    const x = w.tipo === 'exterior' ? e / 2 : 0; let c = -x;
    for (const v of w.vaos) { const a = v.centro - v.largura / 2, b = a + v.largura; k.append(s('rect', { class: 'parede', x: c, y: -e / 2, width: Math.max(0, a - c), height: e })); c = b;
      if (v.tipo === 'janela' || v.tipo === 'envidracado') k.append(s('path', { class: 'vidro', d: `M${a} ${-e / 2}H${b}M${a} 0H${b}M${a} ${e / 2}H${b}` }));
      else if (v.tipo === 'porta') k.append(s('path', { class: 'folha', d: `M${a} 0V${v.largura}A${v.largura} ${v.largura} 0 0 0 ${b} 0` })); }
    k.append(s('rect', { class: 'parede', x: c, y: -e / 2, width: Math.max(0, L + x - c), height: e })); g.append(k);
  }
  return s('svg', { class: 'pl', viewBox: [x0 - margem, y0 - margem, x1 - x0 + 2 * margem, y1 - y0 + 2 * margem].join(' ') }, g);
}
