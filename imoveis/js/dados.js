// Ficha do imóvel: valores iniciais, conversão da versão antiga e carregamento da página pública.
import { uid, posicao, EXTERIOR } from './comum.js';
import { CONFIG } from './config.js';

export const novo = () => ({
  v: 2, id: uid(), slug: '', criado: Date.now(), atualizado: Date.now(), title: { pt: '', en: '' }, desc: { pt: '', en: '' }, destaques: { pt: [], en: [] },
  place: '', district: '', address: '', mostrarMorada: false, lat: null, lng: null, kind: 'house', beds: '', level: null, floors: 1, front: null,
  price: null, areaUtil: null, areaBruta: null, areaExt: null, baths: null, balconies: 0, terraces: 0, garage: 0, pool: false, garden: false, lift: false, ac: false, year: null, state: '', energy: '',
  divisoes: [], fotos: [], capa: null, video: '', certificado: '', planta: null, modelo: null, marca: null, consultor: null, linguas: ['pt', 'en'], perto: [], credito: false, sugestoes: [],
});
// Página antiga: um único rascunho em localStorage, com fotografias embutidas e a frente em oitavos de volta.
export function converter(a) {
  const d = novo();
  d.title = { pt: a.title || '', en: a.titleEn || '' }; d.desc = { pt: a.descPt || '', en: a.descEn || '' };
  for (const k of ['place', 'district', 'kind', 'beds']) d[k] = a[k] ?? d[k];
  d.price = +a.price || null; d.areaUtil = +a.area || null; d.baths = +a.baths || 0; d.floors = +a.floors || 1; d.level = a.kind === 'flat' ? +a.level || 0 : null;
  d.front = a.front == null ? null : +a.front * 45; d.energy = a.energy || '';
  d.marca = { nome: a.agency || '', ami: a.ami || '' }; d.consultor = { nome: '', tel: a.phone || '', email: '' };
  d.fotos = (a.pics || []).map(src => ({ id: uid(), src, mini: src, div: null })); d.capa = d.fotos[0]?.id ?? null;
  return d;
}
export const nQuartos = d => +/^T(\d+)/.exec(d.beds || '')?.[1] || 0;
export const capa = d => d.fotos.find(f => f.id === d.capa) || d.fotos.find(f => !f.pano) || null;
// Fotografias agrupadas pela ordem das divisões; as que não têm divisão ficam no fim.
export function grupos(d) {
  const r = d.divisoes.map(div => ({ div, fotos: d.fotos.filter(f => f.div === div.id && !f.pano) })).filter(g => g.fotos.length);
  const soltas = d.fotos.filter(f => !f.pano && !d.divisoes.some(v => v.id === f.div));
  return soltas.length ? [...r, { div: { id: '', tipo: 'outro' }, fotos: soltas }] : r;
}
// Geometria com o tipo de cada divisão vindo da lista única de divisões.
export function planta(d) {
  if (!d.planta?.divisoes?.length) return null;
  const divisoes = d.planta.divisoes.map(p => ({ ...p, tipo: d.divisoes.find(v => v.id === p.id)?.tipo || 'outro' })).filter(p => p.poligono?.length > 2);
  return divisoes.length ? { ...d.planta, divisoes } : null;
}
export const distancia = (a, b) => { const R = Math.PI / 180, x = (b.lng - a.lng) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.hypot(x, y) * 6371; };
export { posicao, EXTERIOR };

// O que segue para a página do comprador: sem fotografias só de captura, sugestões por confirmar ou notas internas.
export function publico(d) {
  const { sugestoes, captura, criado, atualizado, ...r } = d; r.fotos = d.fotos.filter(f => !f.oculta).map(({ nome, hash, nitidez, luz, wo, captura: _, az, oculta, ...f }) => f);
  if (!r.fotos.some(f => f.id === r.capa)) r.capa = r.fotos.find(f => !f.pano)?.id ?? null; if (!r.mostrarMorada) { r.address = ''; if (r.lat != null) { r.lat = Math.round(r.lat * 200) / 200; r.lng = Math.round(r.lng * 200) / 200; } } if (r.planta) { const { imagem, iw, ih, ppm, escala, ...p } = r.planta; r.planta = p; } return r;
}
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
export async function carregar(q = new URLSearchParams(location.search), fixo = document.documentElement.dataset.imovel) {
  if (q.has('rascunho')) {
    const A = await import('./armazem.js'), d = await A.ler('imoveis', q.get('rascunho'));
    if (!d) throw new Error('rascunho inexistente');
    const g = await A.ler('geral', 'marca');
    return { ...await A.resolverTudo({ ...publico(d), marca: d.marca || g?.marca || {}, consultor: d.consultor || g?.consultor || {} }), modo: 'rascunho' };
  }
  const slug = q.get('p') || fixo || 'exemplo';
  if (!SLUG.test(slug)) throw new Error('endereço inválido');
  if (CONFIG.servidor && slug !== 'exemplo') return { ...await (await import('./servidor.js')).imovelPublico(slug), modo: 'publicado' };
  const r = await fetch(`p/${slug}/imovel.json`);
  if (!r.ok) throw new Error('imóvel não encontrado');
  const base = v => typeof v === 'string' ? (v.startsWith('./') ? `p/${slug}/${v.slice(2)}` : v) : Array.isArray(v) ? v.map(base) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, base(x)])) : v;
  return { ...novo(), ...base(await r.json()), modo: 'publicado' };
}
// Tempos estimados a partir da linha reta: caminho 1,3 vezes mais longo, 4,8 km/h a pé, 35 a 80 km/h de carro. Devolve minutos.
export const tempos = km => { const d = km * 1.3; return { pe: Math.max(1, Math.round(d / 4.8 * 60)), carro: Math.max(1, Math.round((Math.min(d, 5) / 35 + Math.max(0, Math.min(d, 20) - 5) / 55 + Math.max(0, d - 20) / 80) * 60)) }; };
export const linguas = d => ['pt', 'en', 'es', 'fr'].filter(l => l === 'pt' || (d.linguas || []).includes(l) || d.title?.[l]);
export const CATEGORIAS = ['praia', 'restaurante', 'supermercado', 'escola', 'universidade', 'hospital', 'farmacia', 'transporte', 'comercio', 'golfe', 'marina', 'aeroporto', 'estrada', 'outro'];
