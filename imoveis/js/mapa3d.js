// Mapa 3D da envolvente: edifícios e relevo de dados abertos. Só descarrega quando é pedido. Rejeita se não houver WebGL ou mapa.
import { h, icone, calmo } from './comum.js';

const ESTILO = 'https://tiles.openfreemap.org/styles/liberty', RELEVO = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
let motor; const carregarMotor = () => motor ||= new Promise((ok, mau) => {
  document.head.append(h('link', { rel: 'stylesheet', href: 'vendor/maplibre-gl.css' }), h('script', { src: 'vendor/maplibre-gl.js', onload: () => ok(window.maplibregl), onerror: () => { motor = null; mau(new Error('mapa indisponível')); } }));
});

export async function criar(el, { centro, exata, pontos, T, aoEscolher }) {
  const G = await carregarMotor(), c = [centro.lng, centro.lat], frente = { pitch: 62, bearing: -20 };
  const m = new G.Map({ container: el, style: ESTILO, center: c, zoom: exata ? 16 : 14.6, ...frente, maxPitch: 75, cooperativeGestures: true, attributionControl: { compact: true },
    locale: { 'CooperativeGesturesHandler.WindowsHelpText': T.gestoRodaW, 'CooperativeGesturesHandler.MacHelpText': T.gestoRodaM, 'CooperativeGesturesHandler.MobileHelpText': T.gestoMapa } });
  await new Promise((ok, mau) => { const t = setTimeout(() => mau(new Error('mapa sem resposta')), 20000); m.once('style.load', () => { clearTimeout(t); ok(); }); m.once('error', e => { if (!m.isStyleLoaded()) { clearTimeout(t); mau(e.error); } }); }).catch(e => { m.remove(); throw e; });
  m.addSource('relevo', { type: 'raster-dem', tiles: [RELEVO], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Tilezen Joerd</a>' }); m.setTerrain({ source: 'relevo', exaggeration: 1.15 });
  const raio = exata ? 40 : 600, R = Array.from({ length: 65 }, (_, i) => { const a = i / 32 * Math.PI; return [c[0] + raio / 111320 / Math.cos(centro.lat * Math.PI / 180) * Math.cos(a), c[1] + raio / 110540 * Math.sin(a)]; });
  m.addSource('zona', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [R] } } }); m.addLayer({ id: 'zona', type: 'fill', source: 'zona', paint: { 'fill-color': '#b69a68', 'fill-opacity': .28 } }); m.addLayer({ id: 'zona-fio', type: 'line', source: 'zona', paint: { 'line-color': '#7d6434', 'line-width': 2 } });
  new G.Marker({ element: h('div', { class: 'm-casa' }, icone('casa'), h('span', {}, T.aqui)), anchor: 'bottom' }).setLngLat(c).addTo(m);
  const marcas = pontos.map(p => { const b = h('button', { class: 'm-pt', 'data-c': p.cat, 'aria-label': p.nome, onclick: () => aoEscolher(p) }, h('i'), h('span', {}, p.nome)); return { p, b, m: new G.Marker({ element: b, anchor: 'bottom' }).setLngLat([p.lng, p.lat]) }; });
  const ir = o => calmo() ? m.jumpTo(o) : m.easeTo({ duration: 1600, ...o });
  return {
    // Mostra as categorias pedidas e enquadra-as juntamente com o imóvel.
    filtrar(cat) { const v = []; for (const k of marcas) { k.b.classList.remove('at'); if (!cat || k.p.cat === cat) { k.m.addTo(m); v.push(k.p); } else k.m.remove(); } if (cat && v.length) this.enquadrar(v.slice(0, 5)); else ir({ center: c, zoom: exata ? 16 : 14.6, ...frente }); },
    enquadrar(ps) { const b = new G.LngLatBounds(c, c); for (const p of ps) b.extend([p.lng, p.lat]); const o = m.cameraForBounds(b, { padding: { top: 90, bottom: 50, left: 60, right: 60 }, maxZoom: 16, bearing: m.getBearing() }); if (o) ir({ ...o, zoom: o.zoom - .3, pitch: 50 }); },
    escolher(p) { for (const k of marcas) k.b.classList.toggle('at', k.p === p); this.enquadrar([p]); },
    inclinar(v) { ir({ pitch: v ? 62 : 0, bearing: v ? -20 : 0 }); }, girar() { ir({ bearing: m.getBearing() + 60 }); }, zoom(n) { ir({ zoom: m.getZoom() + n, duration: 500 }); },
    destruir() { m.remove(); }, mapa: m,
  };
}
