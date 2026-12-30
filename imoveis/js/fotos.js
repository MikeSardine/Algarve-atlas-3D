// Preparação e análise local das fotografias: repetidas, desfocadas, escuras, 360º, capa e ordem. Nada disto usa IA nem sai do browser.
import { uid, TIPOS } from './comum.js';
// shortcut: nitidez calibrada em 7 fotografias nítidas (462 ou mais) e nas mesmas desfocadas a 3 px (35 a 158); rever com fotografias reais de telemóvel.
export const LIMIAR = { nitidez: 100, escuro: 48, claro: 222, igual: 6 };

export function cinzentos(ctx, w, h) { const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return g; }
// Variância do Laplaciano nos 25% de blocos com mais detalhe: paredes lisas não contam como desfoque.
export function nitidez(g, w, h) {
  const B = 32, v = [];
  for (let by = 1; by + B < h; by += B) for (let bx = 1; bx + B < w; bx += B) { let s = 0, q = 0, n = 0; for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; q += l * l; n++; } v.push(q / n - (s / n) ** 2); }
  v.sort((a, b) => b - a); const k = v.slice(0, Math.max(1, v.length >> 2)); return k.reduce((a, b) => a + b, 0) / k.length;
}
export const media = g => g.reduce((a, b) => a + b, 0) / g.length;
export function impressao(g, w, h) { let r = ''; for (let y = 0; y < 8; y++) { let b = 0; for (let x = 0; x < 8; x++) { const m = c => { let s = 0, n = 0; for (let j = Math.floor(y * h / 8); j < Math.floor((y + 1) * h / 8); j += 2) for (let i = Math.floor(c * w / 9); i < Math.floor((c + 1) * w / 9); i += 2) { s += g[j * w + i]; n++; } return s / n; }; b = b * 2 + (m(x) > m(x + 1) ? 1 : 0); } r += b.toString(16).padStart(2, '0'); } return r; }
export const diferenca = (a, b) => { let n = 0; for (let i = 0; i < 16; i += 2) { let x = parseInt(a.substr(i, 2), 16) ^ parseInt(b.substr(i, 2), 16); while (x) { n += x & 1; x >>= 1; } } return n; };

const PISTAS = [['suite', /su[ií]te|master/], ['quarto', /quarto|bedroom|bed\b/], ['wc', /\bwc\b|casa.?de.?banho|banho|bath/], ['cozinha', /cozinha|kitchen/], ['sala', /sala|living|estar/], ['garagem', /garag/], ['varanda', /varanda|balcon/], ['terraco', /terra[cç]o|terrace/], ['piscina', /piscina|pool/], ['jardim', /jardim|garden/], ['fachada', /fachada|exterior|facade/], ['hall', /entrada|hall/], ['escritorio', /escrit[oó]rio|office/]];
export const pistaNome = n => PISTAS.find(([, r]) => r.test(String(n).normalize('NFC').toLowerCase().replace(/[_-]/g, ' ')))?.[0] || null;

const paraBlob = (c, q) => new Promise(ok => c.toBlob(b => b?.type === 'image/webp' ? ok(b) : c.toBlob(ok, 'image/jpeg', q), 'image/webp', q));
const tela = (b, max) => { const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext('2d', { willReadFrequently: max < 1000 }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); return [c, x]; };
export function medir(b) { const [c, x] = tela(b, 640), g = cinzentos(x, c.width, c.height); return { nitidez: Math.round(nitidez(g, c.width, c.height)), luz: Math.round(media(g)), hash: impressao(g, c.width, c.height) }; }
export async function preparar(ficheiro, guardarFicheiro) {
  let b; try { b = await createImageBitmap(ficheiro, { imageOrientation: 'from-image' }); } catch { throw new Error(/hei[cf]/i.test(ficheiro.name + ficheiro.type) ? 'Este browser não abre fotografias HEIC. No iPhone, escolha Definições, Câmara, Formatos, Mais compatível.' : 'Não foi possível abrir a imagem.'); }
  const id = uid(), pano = Math.abs(b.width / b.height - 2) < .03 && b.width >= 2000, m = medir(b), [g] = tela(b, pano ? 4096 : 2200), [p] = tela(b, 720), bg = await paraBlob(g, .82), bp = await paraBlob(p, .74);
  const f = { id, src: await guardarFicheiro(id, bg), mini: await guardarFicheiro(id + '-m', bp), w: g.width, h: g.height, wo: b.width, div: null, pano, nome: ficheiro.name || '', ...m }; b.close(); return f;
}
export function avisos(f, fotos) {
  const r = []; const i = fotos.indexOf(f), rep = fotos.find((g, j) => j < i && g.hash && f.hash && g.pano === f.pano && diferenca(g.hash, f.hash) <= LIMIAR.igual);
  if (rep) r.push(['repetida', 'Parece repetida']); if (f.nitidez != null && f.nitidez < LIMIAR.nitidez) r.push(['desfocada', 'Pode estar desfocada']);
  if (f.luz < LIMIAR.escuro) r.push(['escura', 'Muito escura']); if (f.luz > LIMIAR.claro) r.push(['clara', 'Muito clara']); if (f.wo && f.wo < 1200) r.push(['pequena', 'Resolução baixa']); return r;
}
const PESO = { piscina: 9, fachada: 8, terraco: 8, vista: 7, sala: 7, jardim: 5, cozinha: 5, varanda: 4, suite: 3, quarto: 2 };
export function melhorCapa(fotos, divisoes) {
  const nota = f => { const t = divisoes.find(d => d.id === f.div)?.tipo; return (PESO[t] || 1) * 1.2 + (f.w > f.h * 1.2 ? 8 : 0) + Math.min(6, Math.log2(1 + (f.nitidez || 0) / 20)) - Math.abs((f.luz ?? 125) - 130) / 18 - avisos(f, fotos).length * 6; };
  return fotos.filter(f => !f.pano).reduce((a, b) => !a || nota(b) > nota(a) ? b : a, null);
}
const ORDEM = ['fachada', 'vista', 'hall', 'sala', 'cozinha', 'suite', 'quarto', 'wc', 'escritorio', 'varanda', 'terraco', 'piscina', 'jardim', 'corredor', 'escadas', 'lavandaria', 'despensa', 'garagem', 'outro'];
export function ordenar(d) { const p = v => ORDEM.indexOf(v.tipo); d.divisoes = [...d.divisoes].sort((a, b) => p(a) - p(b)); const q = f => { const i = d.divisoes.findIndex(v => v.id === f.div); return i < 0 ? 99 : i; }; d.fotos = [...d.fotos].sort((a, b) => q(a) - q(b) || (b.id === d.capa) - (a.id === d.capa)); }
// O que falta fotografar, pelas divisões que o próprio agente declarou.
export function emFalta(d, nQuartos) {
  const n = ts => d.divisoes.filter(v => ts.includes(v.tipo) && d.fotos.some(f => f.div === v.id)).length, r = [], falta = (tem, quer, um, varios) => { if (quer > tem) r.push(quer - tem === 1 ? um : `${quer - tem} ${varios}`); };
  falta(n(['sala']), 1, 'a sala'); falta(n(['cozinha']), 1, 'a cozinha'); falta(n(['quarto', 'suite']), nQuartos, 'um quarto', 'quartos'); falta(n(['wc']), +d.baths || 0, 'uma casa de banho', 'casas de banho');
  if (d.pool) falta(n(['piscina']), 1, 'a piscina'); if (d.garage) falta(n(['garagem']), 1, 'a garagem'); if (d.terraces > 0) falta(n(['terraco']), 1, 'o terraço'); if (d.balconies > 0) falta(n(['varanda']), 1, 'a varanda'); return r;
}
// Cor média do chão: terço central, na faixa inferior da fotografia.
export async function corDoChao(src) { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 200; c.height = 134; x.drawImage(i, 0, 0, 200, 134); const p = x.getImageData(67, 112, 66, 20).data, m = k => { const v = []; for (let j = k; j < p.length; j += 4) v.push(p[j]); return v.sort((a, b) => a - b)[v.length >> 1]; }; return '#' + [0, 1, 2].map(k => m(k).toString(16).padStart(2, '0')).join(''); }
export { TIPOS };
