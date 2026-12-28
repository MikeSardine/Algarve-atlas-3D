import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/solar.js';
import * as P from '../js/planta.js';
import { telefone, url, email } from '../js/comum.js';

const perto = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} longe de ${b}`);
test('altura do sol ao meio-dia solar em Faro', () => {
  const alto = m => Math.max(...S.dia(m, 37.02, -7.93).map(p => p.el));
  perto(alto(5), 90 - 37.02 + 23.44, .3); perto(alto(11), 90 - 37.02 - 23.44, .3);
});
test('hora de relógio respeita a hora de verão', () => {
  assert.equal(S.instante(2026, 5, 21, 12, 'Europe/Lisbon').toISOString(), '2026-06-21T11:00:00.000Z');
  assert.equal(S.instante(2026, 0, 21, 12, 'Europe/Lisbon').toISOString(), '2026-01-21T12:00:00.000Z');
  assert.equal(S.instante(2026, 6, 21, 12, 'Atlantic/Azores').toISOString(), '2026-07-21T12:00:00.000Z');
});
test('nascer e pôr do sol em Lisboa a 21 de junho', () => { const d = S.dia(5, 38.72, -9.14); perto(d[0].h, 6.2, .3); perto(d.at(-1).h, 21, .3); });
test('fachadas: norte sem sol no inverno, nascente só de manhã', () => {
  const i = S.dia(11, 39, -8), m = S.dia(2, 39, -8);
  assert.equal(i.filter(p => S.naFachada(p, 0)).length, 0);
  assert.equal(S.resumo(m.filter(p => S.naFachada(p, 90))), 'manha'); assert.equal(S.resumo(m.filter(p => S.naFachada(p, 270))), 'tarde');
});
const casa = { rumo: 0, pd: 2.7, divisoes: [
  { id: 'sala', tipo: 'sala', poligono: [[0, 0], [5, 0], [5, 6], [0, 6]] },
  { id: 'q', tipo: 'quarto', poligono: [[5, 0], [9, 0], [9, 4], [5, 4]] },
  { id: 'wc', tipo: 'wc', poligono: [[5, 4], [9, 4], [9, 6], [5, 6]] },
  { id: 't', tipo: 'terraco', poligono: [[0, 6], [9, 6], [9, 9], [0, 9]] }],
  vaos: [{ id: 'a', tipo: 'envidracado', x: 2.5, y: 6 }, { id: 'b', tipo: 'porta', x: 5, y: 2 }, { id: 'c', tipo: 'janela', x: 9, y: 2 }] };
test('paredes interiores, exteriores e guardas', () => {
  const w = P.paredes(casa), soma = t => w.filter(x => x.tipo === t).reduce((a, x) => a + x.comprimento, 0);
  perto(soma('interior'), 10, .01); perto(soma('exterior'), 30, .01); perto(soma('guarda'), 15, .01);
  assert.equal(w.flatMap(x => x.vaos).length, 3);
});
test('área entre paredes', () => perto(P.areaUtil(casa, 'sala'), 30 - (5 + 5 + 6) * .15 - 6 * .06, .01));
test('ligações por portas', () => { const l = P.ligacoes(casa); assert.ok(l.get('sala').has('q') && l.get('sala').has('t') && !l.get('q').has('wc')); });
test('sol por divisão: sem janela não há conclusão, sem rumo não há nada', () => {
  const s = P.solPorDivisao(casa, S.dia(2, 39, -8));
  assert.equal(s.has('wc'), false); assert.equal(S.resumo(s.get('q')), 'manha'); assert.ok(S.horas(s.get('sala')) > 8); assert.ok(S.horas(s.get('t')) > 8);
  assert.equal(P.solPorDivisao({ ...casa, rumo: null }, S.dia(2, 39, -8)).size, 0);
  // Virada ao contrário, a casa faz sombra ao próprio terraço no inverno.
  assert.ok(S.horas(P.solPorDivisao({ ...casa, rumo: 180 }, S.dia(11, 39, -8)).get('t')) < 3);
});
test('contactos: nada de conversas sem destinatário', () => {
  assert.equal(telefone('912 345 678'), '351912345678'); assert.equal(telefone('+44 7700 900123'), '447700900123');
  for (const v of ['', null, '351', '12', '351000000000', 'abc']) assert.equal(telefone(v), '');
  assert.equal(email('a@b'), ''); assert.equal(email('ana@casa.pt'), 'ana@casa.pt');
});
test('endereços de ficheiros externos perigosos são recusados', () => { for (const v of ['javascript:alert(1)', '../../x', 'data:text/html,x', '//mau.pt/x']) assert.equal(url(v), ''); assert.equal(url('p/a/f.webp'), 'p/a/f.webp'); });
