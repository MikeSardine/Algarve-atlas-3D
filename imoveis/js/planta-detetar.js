// Leitura automática de uma planta desenhada: separa traço grosso (paredes) de traço fino, fecha os vãos e procura espaços fechados.
// É visão por computador clássica, sem IA. Devolve sugestões em pixéis da imagem original, sempre para o agente corrigir.
// Dilatação quadrada de raio r, em duas passagens com contagem deslizante.
function dilatar(m, w, h, r) {
  const linha = (src, n, L, st, sl) => { const dst = new Uint8Array(w * h); for (let l = 0; l < L; l++) { const o = l * sl; let c = 0; for (let i = 0; i < Math.min(r, n); i++) c += src[o + i * st]; for (let i = 0; i < n; i++) { if (i + r < n) c += src[o + (i + r) * st]; if (i - r - 1 >= 0) c -= src[o + (i - r - 1) * st]; dst[o + i * st] = c > 0 ? 1 : 0; } } return dst; };
  return linha(linha(m, w, h, 1, w), h, w, w, 1);
}
const erodir = (m, w, h, r) => dilatar(m.map(v => 1 - v), w, h, r).map(v => 1 - v);
export function otsu(g) { const H = new Uint32Array(256); for (const v of g) H[v | 0]++; const N = g.length; let s = 0, sb = 0, wb = 0, m = 0, t = 128; H.forEach((n, i) => s += i * n); for (let i = 0; i < 256; i++) { wb += H[i]; if (!wb || wb === N) continue; sb += i * H[i]; const d = wb * (N - wb) * (sb / wb - (s - sb) / (N - wb)) ** 2; if (d > m) { m = d; t = i; } } return t; }

export function detetar(g, w, h) {
  const t = Math.min(170, otsu(g)), tinta = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) tinta[i] = g[i] <= t ? 1 : 0;
  // Espessura das paredes: percentil alto dos troços curtos de tinta.
  const esp = []; for (let y = 0; y < h; y += 3) { let c = 0; for (let x = 0; x <= w; x++) { if (x < w && tinta[y * w + x]) c++; else { if (c >= 3 && c < w * .06) esp.push(c); c = 0; } } } for (let x = 0; x < w; x += 3) { let c = 0; for (let y = 0; y <= h; y++) { if (y < h && tinta[y * w + x]) c++; else { if (c >= 3 && c < w * .06) esp.push(c); c = 0; } } }
  if (esp.length < 20) return null; esp.sort((a, b) => a - b); const grossa = esp[Math.floor(esp.length * .8)];
  const r = Math.max(1, Math.floor(grossa * .2)), par = dilatar(erodir(tinta, w, h, r), w, h, r), T = Math.max(4, grossa);
  // Fecha portas e janelas: só liga dois troços de parede que continuam na mesma direção.
  const fecho = par.slice(), G = Math.round(Math.max(w, h) * .42), liga = (n, L, idx) => { for (let l = 0; l < L; l++) { const tr = []; let i0 = -1; for (let i = 0; i <= n; i++) { const v = i < n && par[idx(l, i)]; if (v && i0 < 0) i0 = i; if (!v && i0 >= 0) { if (i - i0 >= T * 1.4) tr.push([i0, i]); i0 = -1; } } for (let k = 1; k < tr.length; k++) { const a = tr[k - 1][1], b = tr[k][0]; if (b - a > G) continue; let fina = 0; for (let i = a; i < b; i++) fina += tinta[idx(l, i)]; if (b - a < Math.max(w, h) * .115 || fina > (b - a) * .8) for (let i = a; i < b; i++) fecho[idx(l, i)] = 1; } } };
  liga(w, h, (l, i) => l * w + i); liga(h, w, (l, i) => i * w + l);
  const M = dilatar(fecho, w, h, 1), rot = new Int32Array(w * h), comps = []; let nr = 0; const pilha = [];
  for (let i = 0; i < w * h; i++) { if (M[i] || rot[i]) continue; nr++; let n = 0, borda = false, x0 = w, x1 = 0, y0 = h, y1 = 0; pilha.push(i); rot[i] = nr; while (pilha.length) { const p = pilha.pop(), x = p % w, y = (p - x) / w; n++; if (!x || !y || x === w - 1 || y === h - 1) borda = true; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x && !M[p - 1] && !rot[p - 1]) { rot[p - 1] = nr; pilha.push(p - 1); } if (x < w - 1 && !M[p + 1] && !rot[p + 1]) { rot[p + 1] = nr; pilha.push(p + 1); } if (y && !M[p - w] && !rot[p - w]) { rot[p - w] = nr; pilha.push(p - w); } if (y < h - 1 && !M[p + w] && !rot[p + w]) { rot[p + w] = nr; pilha.push(p + w); } }
    if (!borda && n > w * h * .004 && Math.min(x1 - x0, y1 - y0) > T * 2) comps.push({ r: nr, x0, x1, y0, y1, n }); }
  if (!comps.length) return null;
  // Contorno em ângulos retos: percorre a fronteira de pixéis e junta degraus mais pequenos do que uma parede.
  const pol = comps.map(c => { const q = simplificar(contorno(rot, w, h, c), T * 1.1); return q.length > 3 ? q : [[c.x0, c.y0], [c.x1 + 1, c.y0], [c.x1 + 1, c.y1 + 1], [c.x0, c.y1 + 1]]; });
  // Leva cada lado até ao eixo da parede e alinha lados vizinhos entre divisões.
  const eixo = pol.map(p => expandir(p, T / 2 + 1)); for (const k of [0, 1]) { const v = eixo.flatMap(p => p.map(q => q[k])).sort((a, b) => a - b), gr = []; for (const x of v) { const u = gr.at(-1); if (u && x - u.s / u.n < T * 1.2) { u.s += x; u.n++; u.v.push(x); } else gr.push({ s: x, n: 1, v: [x] }); } const mp = new Map(gr.flatMap(u => u.v.map(x => [x, u.s / u.n]))); for (const p of eixo) for (const q of p) q[k] = mp.get(q[k]); }
  return { poligonos: eixo.map(limpar).filter(p => p.length > 3), espessura: T, par, tinta, w, h };
}
function contorno(rot, w, h, c) {
  const d = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rot[y * w + x] === c.r; let x = c.x0, y = c.y0; while (!d(x, y)) x++; const p = [], x0 = x, y0 = y; let dir = 0; // anda pelas arestas com o interior à direita
  for (let n = 0; n < 4 * (w + h) * 4; n++) { p.push([x, y]); const [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir]; x += a; y += b; if (x === x0 && y === y0) break; const fr = [[x, y], [x - 1, y], [x - 1, y - 1], [x, y - 1]], es = [[x, y - 1], [x, y], [x - 1, y], [x - 1, y - 1]]; if (d(...es[dir])) dir = (dir + 3) % 4; else if (!d(...fr[dir])) dir = (dir + 1) % 4; }
  return limpar(p);
}
export const limpar = p => { let q = p.filter((a, i) => { const b = p[(i + p.length - 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > .5; }); return q.filter((b, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > .5; }); };
function simplificar(p, min) { // elimina o lado mais curto enquanto for menor do que o mínimo
  p = p.map(q => [...q]); while (p.length > 4) { let m = 1e9, k = -1; p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (L < m) { m = L; k = i; } }); if (m >= min) break; const n = p.length, a = p[k], b = p[(k + 1) % n], z = p[(k + n - 1) % n], y = p[(k + 2) % n], ei = a[0] === b[0] ? 1 : 0; const l1 = Math.abs(z[1 - ei] - a[1 - ei]), l2 = Math.abs(y[1 - ei] - b[1 - ei]); const v = l1 > l2 ? a[ei] : b[ei]; z[ei] = v; y[ei] = v; p = p.filter((_, i) => i !== k && i !== (k + 1) % n); p = limpar(p); if (p.length < 4) break; } return p;
}
function expandir(p, d) { const n = p.length, s = Math.sign(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % n]; return a + x * v - u * y; }, 0)); return p.map((b, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], nm = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L * s, -(b[0] - a[0]) / L * s]; }, u = nm(a, b), v = nm(b, c); return [b[0] + (u[0] + v[0]) * d, b[1] + (u[1] + v[1]) * d]; }); }
// Vãos: buracos na parede. Com traço fino a atravessar é janela; sem traço é porta.
export function vaos(det, paredes, ppm) {
  const { par, tinta, w, h, espessura: T } = det, r = [];
  for (const q of paredes) { if (q.tipo === 'guarda') continue; const L = q.comprimento * ppm, ux = (q.b[0] - q.a[0]) / q.comprimento, uy = (q.b[1] - q.a[1]) / q.comprimento; let i0 = -1, fina = 0; const ver = i => { let g = 0, f = 0; for (let k = -Math.ceil(T * .6); k <= T * .6; k++) { const x = Math.round(q.a[0] * ppm + ux * i - uy * k), y = Math.round(q.a[1] * ppm + uy * i + ux * k); if (x < 0 || y < 0 || x >= w || y >= h) continue; g |= par[y * w + x]; f |= tinta[y * w + x]; } return [g, f]; };
    for (let i = Math.round(T * .6); i <= L - T * .6 + 1; i++) { const [g, f] = i <= L - T * .6 ? ver(i) : [1, 0]; if (!g) { if (i0 < 0) { i0 = i; fina = 0; } fina += f; } else if (i0 >= 0) { const m = (i - i0) / ppm; if (m > .5 && m < 7) { const c = (i + i0) / 2 / ppm, tipo = fina > (i - i0) * .7 ? (m > 1.9 && q.tipo === 'exterior' ? 'envidracado' : 'janela') : m > 1.15 ? 'passagem' : 'porta'; r.push({ tipo: tipo === 'janela' && q.tipo === 'interior' ? 'porta' : tipo, x: q.a[0] + ux * c, y: q.a[1] + uy * c, largura: Math.round(m * 20) / 20 }); } i0 = -1; } } }
  return r;
}
