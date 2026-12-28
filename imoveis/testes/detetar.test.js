// Desenha uma planta conhecida em pixéis e confirma que a leitura automática a recupera.
import test from 'node:test'; import assert from 'node:assert/strict'; import { detetar, vaos } from '../js/planta-detetar.js'; import * as P from '../js/planta.js';
const W = 700, H = 500, ppm = 50, g = new Uint8Array(W * H).fill(250), ret = (x0, y0, x1, y1, v = 20) => { for (let y = Math.round(y0); y < y1; y++) for (let x = Math.round(x0); x < x1; x++) g[y * W + x] = v; };
const X = 100, Y = 80, m = (x0, y0, x1, y1, e, v) => ret(X + x0 * ppm - (x0 === x1 ? e / 2 : e / 2), Y + y0 * ppm - e / 2, X + x1 * ppm + e / 2, Y + y1 * ppm + e / 2, v);
for (const l of [[0, 0, 9, 0], [0, 6, 9, 6], [0, 0, 0, 6], [9, 0, 9, 6]]) m(...l, 14); for (const l of [[5, 0, 5, 6], [5, 4, 9, 4]]) m(...l, 8);
ret(X + 1.5 * ppm, Y + 6 * ppm - 8, X + 3.7 * ppm, Y + 6 * ppm + 8, 250); ret(X + 1.5 * ppm, Y + 6 * ppm, X + 3.7 * ppm, Y + 6 * ppm + 2); // envidraçado de 2,2 m
ret(X + 9 * ppm - 8, Y + 1.5 * ppm, X + 9 * ppm + 8, Y + 2.7 * ppm, 250); ret(X + 9 * ppm, Y + 1.5 * ppm, X + 9 * ppm + 2, Y + 2.7 * ppm); // janela de 1,2 m
ret(X + 5 * ppm - 5, Y + 2 * ppm, X + 5 * ppm + 5, Y + 2.8 * ppm, 250); ret(X + 6.5 * ppm, Y + 4 * ppm - 5, X + 7.3 * ppm, Y + 4 * ppm + 5, 250); // portas
ret(X + 80, Y + 100, X + 130, Y + 103); // texto ou mobília fina
test('recupera divisões e vãos de uma planta desenhada', () => {
  const d = detetar(g, W, H); assert.equal(d.poligonos.length, 3); const a = d.poligonos.map(p => P.area(p) / ppm ** 2).sort((x, y) => x - y); [8, 16, 30].forEach((v, i) => assert.ok(Math.abs(a[i] - v) < v * .08, a.join()));
  const pl = { pd: 2.7, vaos: [], divisoes: d.poligonos.map((p, i) => ({ id: 'd' + i, tipo: 'quarto', poligono: p.map(q => q.map(v => v / ppm)) })) }, ps = P.paredes(pl), v = vaos(d, ps, ppm); assert.deepEqual(v.map(x => x.tipo).sort(), ['envidracado', 'janela', 'porta', 'porta']);
});
test('folha em branco não inventa divisões', () => assert.equal(detetar(new Uint8Array(W * H).fill(250), W, H), null));
