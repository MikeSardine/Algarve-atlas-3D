import test from 'node:test';
import assert from 'node:assert/strict';
import { simular } from '../js/credito.js';
import { tempos, linguas } from '../js/dados.js';
import { TEXTOS } from '../js/textos.js';

test('prestação constante e totais', () => {
  const r = simular({ preco: 200000, entrada: 40000, anos: 30, taxa: 4 });
  assert.equal(r.montante, 160000); assert.ok(Math.abs(r.mensal - 763.86) < .01);
  assert.ok(Math.abs(r.juros - (r.mensal * 360 - 160000)) < 1e-6); assert.ok(Math.abs(r.total - (r.mensal * 360 + 40000)) < 1e-6);
});
test('taxa zero, entrada acima do preço e valores por preencher', () => {
  assert.equal(simular({ preco: 120000, entrada: 0, anos: 10, taxa: 0 }).mensal, 1000);
  assert.equal(simular({ preco: 100, entrada: 200, anos: 10, taxa: 3 }).mensal, 0);
  assert.equal(simular({ preco: 100, entrada: 0, anos: 0, taxa: 3 }), null); assert.equal(simular({ preco: 100, entrada: 0, anos: 5, taxa: NaN }), null);
});
test('todas as línguas têm os mesmos textos', () => {
  const chaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) ? chaves(v, p + k + '.') : [`${p}${k}:${Array.isArray(v) ? v.length : typeof v}`]).sort();
  for (const l of Object.keys(TEXTOS)) assert.deepEqual(chaves(TEXTOS[l]), chaves(TEXTOS.pt), l);
});
test('tempos estimados e línguas da página', () => {
  assert.deepEqual(tempos(0.6), { pe: 10, carro: 1 }); assert.ok(tempos(50).carro > 50 && tempos(50).carro < 70); // Ferragudo ao aeroporto de Faro
  assert.deepEqual(linguas({ linguas: ['pt', 'en'], title: { pt: 'a', fr: 'b' } }), ['pt', 'en', 'fr']);
});
