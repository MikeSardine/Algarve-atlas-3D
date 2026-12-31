// Galeria por divisões e visualizador em ecrã completo com deslizar, beliscar e duplo toque.
import { h, icone, $ } from './comum.js';
export function abrirFoto(fotos, i, T, legenda) {
  const area = h('div', { class: 'area' }), conta = h('span', { 'aria-live': 'polite' }), img = h('img', { draggable: 'false' });
  const dl = h('dialog', { class: 'luz', 'aria-label': T.galH }, h('div', { class: 'barra' }, conta, h('button', { class: 'ib', 'aria-label': T.fechar, onclick: () => dl.close() }, icone('fechar'))), area,
    h('div', { class: 'setas' }, h('button', { class: 'ib', 'aria-label': T.ant, onclick: () => ir(-1) }, icone('esq')), h('button', { class: 'ib', 'aria-label': T.seg, onclick: () => ir(1) }, icone('dir'))));
  let z = 1, x = 0, y = 0, toques = new Map(), ini = null, ult = 0; area.append(img);
  const pinta = (suave) => { img.style.transition = suave ? 'transform .25s' : 'none'; img.style.transform = `translate(${x}px,${y}px) scale(${z})`; };
  const prende = () => { const mx = area.clientWidth * (z - 1) / 2, my = area.clientHeight * (z - 1) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
  function mostrar() { const f = fotos[i]; z = 1; x = y = 0; pinta(); img.src = f.mini || f.src; img.alt = legenda(f); const g = new Image(); g.src = f.src; g.decode?.().then(() => { if (fotos[i] === f) img.src = f.src; }, () => {}); conta.textContent = `${legenda(f)}, ${f.render ? `${i + 1} / ${fotos.length}` : T.foto(i + 1, fotos.length)}`; for (const n of [1, -1]) new Image().src = fotos[(i + n + fotos.length) % fotos.length].src; }
  const ir = n => { i = (i + n + fotos.length) % fotos.length; mostrar(); };
  const lupa = (nz, cx, cy) => { const b = area.getBoundingClientRect(), px = cx - b.left - b.width / 2, py = cy - b.top - b.height / 2; nz = Math.max(1, Math.min(5, nz)); x = px - (px - x) * nz / z; y = py - (py - y) * nz / z; z = nz; prende(); };
  area.addEventListener('pointerdown', e => { area.setPointerCapture(e.pointerId); toques.set(e.pointerId, e); const t = [...toques.values()]; ini = { x, y, z, a: t[0], d: t[1] && Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), dois: !!t[1] }; });
  area.addEventListener('pointermove', e => { if (!toques.has(e.pointerId) || !ini) return; toques.set(e.pointerId, e); const t = [...toques.values()]; if (t[1] && ini.d) { lupa(ini.z * Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) / ini.d, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2); pinta(); return; } if (ini.dois) return; x = ini.x + e.clientX - ini.a.clientX; if (z > 1) { y = ini.y + e.clientY - ini.a.clientY; prende(); } pinta(); });
  const larga = e => { if (!toques.delete(e.pointerId) || toques.size || !ini) return; const dx = e.clientX - ini.a.clientX, dy = e.clientY - ini.a.clientY, parado = Math.hypot(dx, dy) < 8; const dois = ini.dois; ini = null;
    if (!dois && parado) { const t = performance.now(); if (t - ult < 320) { if (z > 1) { z = 1; x = y = 0; } else lupa(2.6, e.clientX, e.clientY); pinta(true); ult = 0; } else ult = t; return; }
    if (z <= 1.02) { if (!dois && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) return ir(dx < 0 ? 1 : -1); if (!dois && dy > 110) return dl.close(); z = 1; x = y = 0; pinta(true); } };
  area.addEventListener('pointerup', larga); area.addEventListener('pointercancel', e => { toques.delete(e.pointerId); ini = null; });
  area.addEventListener('wheel', e => { e.preventDefault(); lupa(z * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); pinta(); }, { passive: false });
  dl.addEventListener('keydown', e => { if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); }); dl.addEventListener('close', () => dl.remove());
  document.body.append(dl); mostrar(); dl.showModal(); return dl;
}
export function abrirTodas(grupos, T, nome, legenda) {
  const fotos = grupos.flatMap(g => g.fotos), sec = grupos.map(g => h('div', { class: 'grupo' }, h('h3', {}, nome(g.div)), h('div', { class: 'fs' }, g.fotos.map(f => h('button', { 'aria-label': legenda(f), onclick: () => abrirFoto(fotos, fotos.indexOf(f), T, legenda) }, h('img', { src: f.src, alt: '', loading: 'lazy' }))))));
  const dl = h('dialog', { class: 'todas', 'aria-label': T.galH }, h('header', {}, h('button', { class: 'ib', 'aria-label': T.fechar, onclick: () => dl.close() }, icone('fechar')), h('nav', {}, grupos.map((g, i) => h('button', { onclick: () => sec[i].scrollIntoView({ behavior: 'smooth' }) }, nome(g.div))))), sec);
  dl.addEventListener('close', () => { dl.remove(); document.documentElement.style.overflow = ''; }); document.documentElement.style.overflow = 'hidden'; document.body.append(dl); dl.showModal();
}
