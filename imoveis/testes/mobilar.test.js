import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../js/planta.js';
import { mobilar, isoladas, toca } from '../js/mobilar.js';
const D = JSON.parse(readFileSync(new URL('../p/exemplo/imovel.json', import.meta.url))), exemplo = { ...D.planta, divisoes: D.planta.divisoes.map(q => ({ ...q, tipo: D.divisoes.find(d => d.id === q.id).tipo })) };
const roda = (pl, g) => { const c = Math.cos(g), s = Math.sin(g), f = ([x, y]) => [x * c - y * s, x * s + y * c]; return { ...pl, divisoes: pl.divisoes.map(q => ({ ...q, poligono: q.poligono.map(f) })), vaos: pl.vaos.map(v => { const [x, y] = f([v.x, v.y]); return { ...v, x, y }; }) }; };
const espelho = pl => ({ ...pl, divisoes: pl.divisoes.map(q => ({ ...q, poligono: q.poligono.map(([x, y]) => [-x, y]) })), vaos: pl.vaos.map(v => ({ ...v, x: -v.x })) });
const pequena = { pd: 2.6, divisoes: [{ id: 's', tipo: 'sala', poligono: [[0, 0], [3, 0], [3, 3.2], [0, 3.2]] }, { id: 'q', tipo: 'quarto', poligono: [[3, 0], [5.8, 0], [5.8, 3.2], [3, 3.2]] }, { id: 'w', tipo: 'wc', poligono: [[5.8, 0], [7.4, 0], [7.4, 1.8], [5.8, 1.8]] }], vaos: [{ tipo: 'porta', x: 1, y: 0, largura: .9 }, { tipo: 'porta', x: 3, y: 2.8, largura: .7 }, { tipo: 'porta', x: 5.8, y: .9, largura: .7 }, { tipo: 'janela', x: 1.5, y: 3.2, largura: 1.2 }] };
for (const [nome, pl] of Object.entries({ exemplo, espelhada: espelho(exemplo), rodada: roda(exemplo, .5), pequena })) test('mobilar: ' + nome, () => {
  const ps = P.paredes(pl), m = mobilar(pl, ps), duros = m.filter(x => !x.mole);
  for (const x of m) assert.ok(x.r.every(p => P.dentro(p, pl.divisoes.find(q => q.id === x.div).poligono)), x.k + ' sai da divisão');
  duros.forEach((a, i) => duros.slice(i + 1).forEach(b => assert.ok(!toca(a.r, b.r, -.01), `${a.k} e ${b.k} sobrepostos`)));
  for (const w of ps) for (const v of w.vaos) if (v.peitoril < .1) { const f = v.centro / w.comprimento, c = [w.a[0] + (w.b[0] - w.a[0]) * f, w.a[1] + (w.b[1] - w.a[1]) * f]; for (const x of duros) assert.ok(!P.dentro(c, x.r) && x.r.every((p, i) => P.distSeg(c, p, x.r[(i + 1) % 4]).d > .3), `${x.k} tapa ${v.id || v.tipo}`); }
  assert.deepEqual(isoladas(pl, ps, m), isoladas(pl, ps, []));
  const tem = (t, r) => m.some(x => pl.divisoes.find(q => q.id === x.div).tipo === t && r.test(x.k)); assert.ok(tem('quarto', /^cama/)); assert.ok(tem('wc', /sanita/));
  if (pl !== pequena) { assert.ok(tem('sala', /^sofa/) && tem('sala', /^tv/) && tem('sala', /^jantar/)); assert.ok(tem('cozinha', /bancada/)); }
});
test('dois pisos: cada um com a sua planta, ligados pelas escadas', () => {
  const pl = { pd: 2.7, rumo: 0, divisoes: [{ id: 's', tipo: 'sala', poligono: [[0, 0], [6, 0], [6, 5], [0, 5]] }, { id: 'e0', tipo: 'escadas', poligono: [[6, 0], [8, 0], [8, 5], [6, 5]] }, { id: 'q', tipo: 'quarto', piso: 1, poligono: [[0, 0], [6, 0], [6, 4], [0, 4]] }, { id: 'e1', tipo: 'escadas', piso: 1, poligono: [[6, 0], [8, 0], [8, 5], [6, 5]] }],
    vaos: [{ id: 'a', tipo: 'passagem', x: 6, y: 2, largura: 1 }, { id: 'b', tipo: 'porta', piso: 1, x: 6, y: 3, largura: .8 }, { id: 'c', tipo: 'janela', piso: 1, x: 3, y: 0, largura: 1.4 }] };
  const ps = P.paredes(pl); assert.deepEqual(P.pisos(pl), [0, 1]); assert.equal(P.pisoDe(pl, 'q'), 1);
  assert.ok(ps.every(w => new Set(w.divs.map(d => P.pisoDe(pl, d))).size === 1), 'parede partilhada entre pisos');
  assert.deepEqual(P.janelas(pl, ps).map(j => j.div), ['q']);
  assert.ok(Math.abs(P.areaUtil(pl, 'q') - P.areaUtil(P.doPiso(pl, 1), 'q')) < 1e-9);
  const l = P.ligacoes(pl, ps); assert.deepEqual([...l.get('e0')].sort(), ['e1', 's']); assert.deepEqual([...l.get('q')], ['e1']);
  assert.ok(P.solPorDivisao(pl, [{ az: 0, el: 30 }]).get('q').length === 1);
});
