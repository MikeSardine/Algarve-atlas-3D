// Visita panorâmica: imagem equirretangular numa esfera, com pontos para outras divisões.
import * as THREE from '../vendor/three.js';
import { h, calmo } from './comum.js';
export async function criar(el, { foto, pontos = [], T, nome, aoIr, aoRodar, aoTocar }) {
  const R = new THREE.WebGLRenderer({ antialias: true }), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, .1, 50); R.setPixelRatio(Math.min(2, devicePixelRatio)); const tela = R.domElement;
  const t = await new THREE.TextureLoader().loadAsync(foto.src); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const g = new THREE.SphereGeometry(10, 64, 40); g.scale(-1, 1, 1); cena.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })));
  let yaw = 0, pitch = 0, vy = calmo() ? 0 : .04, vivo = true, auto = !calmo(), arr = null, dist = 0; const dedos = new Map(); tela.tabIndex = 0; tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', T.tPano + ': ' + nome(foto.div) + '. ' + T.panoDica);
  const vec = (y, p) => new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); // yaw 0 = centro da imagem
  g.rotateY(-Math.PI / 2);
  const bts = pontos.map(p => { const b = h('button', { class: 'bt claro ponto', style: 'position:absolute;left:0;top:0;min-height:44px;padding:0 16px;z-index:2', onclick: () => aoIr(p.div) }, nome(p.div)); el.append(b); return { b, v: vec(p.yaw, p.pitch) }; });
  tela.addEventListener('pointerdown', e => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, e); auto = false; vy = 0; arr = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; dist = 0; });
  tela.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, e); const q = [...dedos.values()]; if (q[1]) { const d = Math.hypot(q[0].clientX - q[1].clientX, q[0].clientY - q[1].clientY); if (dist) zoom(cam.fov * dist / d); dist = d; return; } const k = cam.fov / tela.clientHeight * Math.PI / 180; yaw -= (e.clientX - arr.x) * k; pitch = Math.max(-1.35, Math.min(1.35, pitch + (e.clientY - arr.y) * k)); arr.x = e.clientX; arr.y = e.clientY; });
  tela.addEventListener('pointerup', e => { dedos.delete(e.pointerId); if (aoTocar && arr && Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 5) { const b = tela.getBoundingClientRect(), v = new THREE.Vector3((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, .5).unproject(cam).normalize(); aoTocar({ yaw: Math.atan2(v.x, -v.z), pitch: Math.asin(v.y) }); } });
  tela.addEventListener('pointercancel', e => dedos.delete(e.pointerId));
  const zoom = f => { cam.fov = Math.max(35, Math.min(85, f)); cam.updateProjectionMatrix(); };
  tela.addEventListener('wheel', e => { if (!e.ctrlKey && document.fullscreenElement == null) return; e.preventDefault(); zoom(cam.fov + e.deltaY * .04); }, { passive: false });
  tela.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); auto = false; yaw += k[0]; pitch = Math.max(-1.35, Math.min(1.35, pitch + k[1])); } if (e.key === '+') zoom(cam.fov - 6); if (e.key === '-') zoom(cam.fov + 6); });
  const ro = new ResizeObserver(() => { const w = el.clientWidth, a = el.clientHeight; if (!w || !a) return; R.setSize(w, a, false); cam.aspect = w / a; cam.updateProjectionMatrix(); }); ro.observe(el); el.append(tela);
  let ant = 0, ry; (function ciclo(t2 = 0) { if (!vivo) return; requestAnimationFrame(ciclo); const dt = Math.min(.05, (t2 - ant) / 1000); ant = t2; if (document.hidden) return; if (auto) yaw += vy * dt; cam.lookAt(vec(yaw, pitch)); R.render(cena, cam); if (ry !== yaw) { ry = yaw; aoRodar?.(yaw); }
    for (const { b, v } of bts) { const q = v.clone().project(cam), on = q.z < 1; b.style.visibility = on ? 'visible' : 'hidden'; b.style.transform = `translate(${(q.x + 1) / 2 * el.clientWidth}px,${(1 - q.y) / 2 * el.clientHeight}px) translate(-50%,-50%)`; } })();
  return { destruir() { vivo = false; ro.disconnect(); t.dispose(); g.dispose(); R.dispose(); tela.remove(); bts.forEach(x => x.b.remove()); } };
}
