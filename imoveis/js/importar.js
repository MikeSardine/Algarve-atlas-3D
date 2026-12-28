// Lê um anúncio colado (texto, HTML com JSON-LD ou JSON) e devolve valores por confirmar. Não inventa: só devolve o que encontra escrito.
const n = v => { let t = String(v).replace(/[^\d.,]/g, ''); if (/[.,]\d{3}(?!\d)/.test(t) && !/[.,]\d{1,2}$/.test(t)) t = t.replace(/[.,]/g, ''); else { t = t.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'); } const x = parseFloat(t); return Number.isFinite(x) ? Math.round(x) : null; };
export function lerAnuncio(texto) {
  const r = new Map(), por = (c, v) => { if (v != null && v !== '' && !Number.isNaN(v) && !r.has(c)) r.set(c, v); }, blocos = [];
  for (const m of texto.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) try { blocos.push(JSON.parse(m[1])); } catch { /* bloco inválido */ }
  try { blocos.push(JSON.parse(texto)); } catch { /* não é JSON */ }
  const ver = o => { if (Array.isArray(o)) return o.forEach(ver); if (!o || typeof o !== 'object') return;
    por('title', typeof o.name === 'string' && /Listing|Residence|House|Apartment|Product|Accommodation/.test([].concat(o['@type'] || '').join()) ? o.name : null); if (typeof o.description === 'string') por('desc', o.description.trim());
    if (o.price != null) por('price', n(o.price)); if (o.floorSize) por('areaUtil', n(o.floorSize.value ?? o.floorSize)); if (o.numberOfBathroomsTotal) por('baths', n(o.numberOfBathroomsTotal)); if (o.numberOfBedrooms != null) por('beds', 'T' + n(o.numberOfBedrooms.value ?? o.numberOfBedrooms)); if (o.yearBuilt) por('year', n(o.yearBuilt));
    if (typeof o.address === 'object') { por('place', o.address.addressLocality); por('address', o.address.streetAddress); por('district', o.address.addressRegion); } if (o.latitude != null && o.longitude != null && Number.isFinite(+o.latitude)) { por('lat', +o.latitude); por('lng', +o.longitude); } Object.values(o).forEach(ver); };
  blocos.forEach(ver);
  const t = texto.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&euro;/g, '€').replace(/&sup2;/g, '²'), a = (re, i = 1) => re.exec(t)?.[i];
  const NUM = String.raw`(\d[\d.,\s\u00a0]*\d|\d)`;
  por('price', n(a(new RegExp(NUM + String.raw`\s*(?:€|euros?\b|EUR\b)`, 'i')) ?? a(new RegExp(String.raw`€\s*` + NUM)) ?? ''));
  por('beds', a(/\bT\s?(\d)\b/i) != null ? 'T' + a(/\bT\s?(\d)\b/i) : null);
  por('areaBruta', n(a(/[aá]rea\s+bruta[^\d\n]{0,25}(\d[\d.,]*)\s*m/i) ?? '')); por('areaUtil', n(a(/[aá]rea\s+[uú]til[^\d\n]{0,25}(\d[\d.,]*)\s*m/i) ?? '')); if (!r.has('areaBruta')) por('areaUtil', n(a(/(\d[\d.,]*)\s*m\s?(?:²|2)/i) ?? ''));
  por('baths', n(a(/(\d+)\s*(?:casas?\s+de\s+banho|wcs?\b|banhos?\b)/i) ?? a(/(?:casas?\s+de\s+banho|wcs?)\s*:?\s*(\d+)/i) ?? '')); por('year', n(a(/(?:ano(?:\s+de\s+constru[cç][aã]o)?|constru[ií]d[oa]\s+em)\s*:?\s*((?:18|19|20)\d\d)/i) ?? ''));
  por('energy', a(/(?:classe|certificad[oa]|certifica[cç][aã]o)\s+energ[eé]tic[oa]\s*:?\s*(A\+|A|B-|B|C|D|E|F)(?![\wÀ-ÿ])/i)?.toUpperCase()); if (/\bapartamento\b/i.test(t)) por('kind', 'flat'); else if (/\bmoradia\b|\bvivenda\b/i.test(t)) por('kind', 'house');
  for (const [c, re] of [['pool', /piscina/i], ['lift', /elevador/i], ['ac', /ar\s+condicionado/i], ['garden', /jardim/i]]) if (re.test(t) && !new RegExp(String.raw`(sem|não\s+tem|nao\s+tem)\s+(\S+\s+)?` + re.source, 'i').test(t)) por(c, true);
  return [...r].map(([campo, valor]) => ({ campo, valor }));
}
