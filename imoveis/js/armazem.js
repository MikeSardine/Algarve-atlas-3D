// Rascunhos no próprio browser (IndexedDB): fichas em "imoveis", ficheiros em "ficheiros", dados da imobiliária em "geral".
let bd;
const abrir = () => bd ??= new Promise((ok, ko) => {
  const p = indexedDB.open('imoveis-premium', 1);
  p.onupgradeneeded = () => { for (const n of ['imoveis', 'ficheiros', 'geral']) p.result.createObjectStore(n); };
  p.onsuccess = () => { p.result.onversionchange = () => { p.result.close(); bd = null; }; ok(p.result); };
  p.onerror = () => { bd = null; ko(p.error); };
});
async function op(loja, modo, f) {
  const b = await abrir();
  return new Promise((ok, ko) => { const t = b.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error); });
}
export const ler = (loja, k) => op(loja, 'readonly', l => l.get(k));
export const guardar = (loja, k, v) => op(loja, 'readwrite', l => l.put(v, k));
export const apagar = (loja, k) => op(loja, 'readwrite', l => l.delete(k));
export const todos = loja => op(loja, 'readonly', l => l.getAll());

// Safari antigo não guarda Blob de forma fiável: guarda-se o conteúdo e o tipo.
export async function guardarFicheiro(k, blob) { await guardar('ficheiros', k, { tipo: blob.type, dados: await blob.arrayBuffer() }); return 'ficheiro:' + k; }
export async function lerFicheiro(ref) { const f = await ler('ficheiros', ref.slice(9)); return f && new Blob([f.dados], { type: f.tipo }); }
const urls = new Map();
export async function resolver(ref) {
  if (!ref?.startsWith?.('ficheiro:')) return ref || '';
  if (!urls.has(ref)) { const b = await lerFicheiro(ref); if (!b) return ''; urls.set(ref, URL.createObjectURL(b)); }
  return urls.get(ref);
}
// Todas as referências a ficheiros dentro de uma ficha.
export function referencias(o, r = []) { if (typeof o === 'string') { if (o.startsWith('ficheiro:')) r.push(o); } else if (o && typeof o === 'object') Object.values(o).forEach(v => referencias(v, r)); return r; }
export async function resolverTudo(o) {
  if (typeof o === 'string') return o.startsWith('ficheiro:') ? resolver(o) : o;
  if (Array.isArray(o)) return Promise.all(o.map(resolverTudo));
  if (o && typeof o === 'object') return Object.fromEntries(await Promise.all(Object.entries(o).map(async ([k, v]) => [k, await resolverTudo(v)])));
  return o;
}
export async function apagarImovel(id) {
  const d = await ler('imoveis', id), outros = new Set(referencias((await todos('imoveis')).filter(x => x.id !== id)).concat(referencias(await todos('geral'))));
  for (const r of referencias(d)) if (!outros.has(r)) await apagar('ficheiros', r.slice(9));
  await apagar('imoveis', id);
}
