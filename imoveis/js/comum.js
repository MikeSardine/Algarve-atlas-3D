// Utilitários partilhados pela página do comprador e pelo estúdio.
export const $ = (s, r = document) => r.querySelector(s);

// Cria elementos sem innerHTML: o texto do agente nunca é interpretado como HTML.
export function h(tag, props, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== 'string' || k === 'value' && tag === 'textarea') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.flat(Infinity).filter(f => f != null && f !== false));
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props, ...filhos) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...filhos.flat(Infinity).filter(f => f != null && f !== false));
  return e;
}

const TRACOS = {
  cama: 'M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 16h18M6 10V7a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 7v3',
  banho: 'M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6.5A2.5 2.5 0 0 1 8.5 4 2.3 2.3 0 0 1 11 6M7 19l-1 2M17 19l1 2',
  area: 'M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6',
  carro: 'M4 16v-3l2-5.5A2 2 0 0 1 7.9 6h8.2A2 2 0 0 1 18 7.5l2 5.5v3zM4 13h16M6 16v2M18 16v2',
  piso: 'M4 20h4v-5h4v-5h4V5h4',
  energia: 'M13 3 6 13h5l-1 8 7-11h-5z',
  euro: 'M17 7a6 6 0 1 0 0 10M5 10.5h8M5 13.5h7',
  partilhar: 'M12 15V4M8 7.5 12 3.5l4 4M6 12v7h12v-7',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM17.500 17.500H20V20h-2.500zM14 20v-.500M20 14v.500',
  fechar: 'M5 5l14 14M19 5 5 19', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7',
  sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  pino: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z',
  tocar: 'M8 5.5v13l10.5-6.5z', pausa: 'M8 5.5v13M16 5.5v13', ecra: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  cubo: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  planta: 'M4 4h16v16H4zM4 12h7M11 4v5M11 15v5M15 12h5',
  foto: 'M4 7h3.5L9 5h6l1.5 2H20v12H4zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  pano: 'M3 7c6 2.2 12 2.2 18 0v10c-6-2.2-12-2.2-18 0zM8 13l2.5-2 3 3 2-1.5L18 15',
  video: 'M4 6h11v12H4zM15 10.5l5-3v9l-5-3', telefone: 'M6 4h3l1.5 4.5L8.5 10a11 11 0 0 0 5.5 5.5l1.5-2L20 15v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z',
  correio: 'M4 6h16v12H4zM4 7l8 6 8-6', mais: 'M12 5v14M5 12h14', certo: 'M5 12.5l4.5 4.5L19 7.5', lixo: 'M5 7h14M9 7V4.5h6V7M7 7l1 13h8l1-13',
  aviso: 'M12 4 3 19.5h18zM12 10v4.5M12 17v.3', estrela: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.700l5.600-.7z', mover: 'M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', bussola: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.500 8.500l-2 5-5 2 2-5z',
};
export const icone = n => s('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, s('path', { d: TRACOS[n] }));

const LOCAL = { pt: 'pt-PT', en: 'en-GB', es: 'es-ES', fr: 'fr-FR' };
export const euros = (n, l = 'pt') => new Intl.NumberFormat(LOCAL[l] || l, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' }).format(n);
export const num = (n, l = 'pt', d = 0) => new Intl.NumberFormat(LOCAL[l] || l, { maximumFractionDigits: d }).format(n);

// Devolve o número internacional só com algarismos, ou '' quando não dá para confiar nele.
export function telefone(v) {
  let n = String(v ?? '').trim().replace(/[\s().-]/g, '');
  if (/^(\+|00)/.test(n)) n = n.replace(/^(\+|00)/, '');
  else if (/^[29]\d{8}$/.test(n)) n = '351' + n;
  if (!/^[1-9]\d{8,14}$/.test(n)) return '';
  return n.startsWith('351') && !/^351[29]\d{8}$/.test(n) ? '' : n;
}
export const email = v => /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(String(v ?? '').trim()) ? String(v).trim() : '';
export const cor = v => /^#[0-9a-f]{6}$/i.test(v ?? '') ? v : '';
// Um ficheiro de imóvel pode vir de fora: só aceita caminhos relativos simples, https, blob e imagens embutidas.
export const url = v => { v = String(v ?? ''); return /^(https:\/\/|blob:|data:image\/(png|jpe?g|webp|avif);)/i.test(v) || (/^[\w][\w./-]*$/.test(v) && !v.includes('..')) ? v : ''; };
export const nomeFicheiro = v => String(v || 'imovel').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'imovel';
export const uid = () => crypto.getRandomValues(new Uint32Array(2)).reduce((a, n) => a + n.toString(36), '');
export function contraste(hex) { // luminância relativa: diz se o texto por cima deve ser claro
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const L = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  return { claro: 1.05 / (L + .05), escuro: (L + .05) / .0637 };
}
export const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export const DISTRITOS = { Aveiro: 40.64, Beja: 38.02, Braga: 41.55, 'Bragança': 41.81, 'Castelo Branco': 39.82, Coimbra: 40.21, 'Évora': 38.57, Faro: 37.02, Guarda: 40.54, Leiria: 39.74, Lisboa: 38.72, Portalegre: 39.29, Porto: 41.15, 'Santarém': 39.24, 'Setúbal': 38.52, 'Viana do Castelo': 41.69, 'Vila Real': 41.3, Viseu: 40.66, 'Açores': 37.74, Madeira: 32.65 };
const LONG = { 'Açores': -25.67, Madeira: -16.92 };
export const posicao = d => ({ lat: d.lat ?? DISTRITOS[d.district] ?? 39.5, lng: d.lng ?? LONG[d.district] ?? -8.2, exata: d.lat != null && d.lng != null });

export const TIPOS = ['sala', 'cozinha', 'suite', 'quarto', 'wc', 'hall', 'corredor', 'escadas', 'escritorio', 'lavandaria', 'despensa', 'garagem', 'varanda', 'terraco', 'jardim', 'piscina', 'fachada', 'vista', 'outro'];
export const EXTERIOR = new Set(['varanda', 'terraco', 'jardim', 'piscina', 'fachada', 'vista']);
