// Ligação ao servidor (Supabase). Só é usada quando js/config.js tem o endereço. A chave pública não dá acesso a nada sem sessão e regras.
import { CONFIG } from './config.js';
const B = CONFIG.servidor.replace(/\/$/, ''), K = 'sessao-imoveis';
export const ligado = !!CONFIG.servidor;
const sessao = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };
async function pedir(c, { metodo = 'POST', corpo, tipo = 'application/json', extra, publico } = {}) {
  let s = publico ? null : sessao(); if (s && s.fim < Date.now() + 60000) s = await renovar(s);
  if (!publico && !s) throw new Error('a sessão terminou. Entre outra vez.');
  const r = await fetch(B + c, { method: metodo, headers: { apikey: CONFIG.chavePublica, Authorization: 'Bearer ' + (s?.token || CONFIG.chavePublica), ...(corpo != null && { 'Content-Type': tipo }), ...extra }, body: corpo == null ? undefined : tipo === 'application/json' ? JSON.stringify(corpo) : corpo });
  const t = await r.text(); let j; try { j = t ? JSON.parse(t) : null; } catch { j = t; } if (!r.ok) throw Object.assign(new Error(j?.message || j?.error || j?.msg || 'O servidor respondeu com o erro ' + r.status), { estado: r.status }); return j;
}
const guardar = j => { const s = { token: j.access_token, renova: j.refresh_token, fim: Date.now() + j.expires_in * 1000 }; localStorage.setItem(K, JSON.stringify(s)); return s; };
async function renovar(s) { try { return guardar(await pedir('/auth/v1/token?grant_type=refresh_token', { corpo: { refresh_token: s.renova }, publico: true })); } catch { localStorage.removeItem(K); return null; } }
export const temSessao = () => !!sessao();
// shortcut: entrada por palavra-passe criada no painel do Supabase; recuperar por email só quando houver serviço de email próprio.
export const entrar = async (email, password) => guardar(await pedir('/auth/v1/token?grant_type=password', { corpo: { email, password }, publico: true }).catch(e => { throw e.estado === 400 ? new Error('O email ou a palavra-passe não estão certos.') : e; }));
export const sair = () => localStorage.removeItem(K);
export const imovelPublico = async slug => { const r = await pedir('/rest/v1/rpc/imovel_publico', { corpo: { p_slug: slug }, publico: true }); if (!r) throw new Error('imóvel não encontrado'); return r; };
export const agencia = async () => { const r = await pedir('/rest/v1/membros?select=agencia_id&limit=1', { metodo: 'GET' }); if (!r?.[0]) throw new Error('Esta conta ainda não está associada a uma imobiliária.'); return r[0].agencia_id; };
export async function publicar(ficha, ficheiros, progresso) {
  if (ficheiros.some(([, b]) => b.size > CONFIG.maxFicheiroMB * 1e6)) throw new Error(`há um ficheiro com mais de ${CONFIG.maxFicheiroMB} MB. Use uma versão mais pequena.`);
  const ag = await agencia(), mapa = {}; let i = 0;
  for (const [ref, blob] of ficheiros) { const p = `${ag}/${ficha.id}/${ref.slice(9)}`; await pedir('/storage/v1/object/imoveis/' + p, { corpo: blob, tipo: blob.type || 'application/octet-stream', extra: { 'x-upsert': 'true' } }); mapa[ref] = `${B}/storage/v1/object/public/imoveis/${p}`; progresso?.(++i, ficheiros.length); }
  const troca = o => typeof o === 'string' ? mapa[o] || o : Array.isArray(o) ? o.map(troca) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, troca(v)])) : o;
  return pedir('/rest/v1/rpc/publicar_imovel', { corpo: { p_id: ficha.id, p_slug: ficha.slug, p_ficha: troca(ficha) } }); // devolve o endereço final, que pode ter um número se já existir
}
export const retirar = id => pedir('/rest/v1/imoveis?id=eq.' + encodeURIComponent(id), { metodo: 'PATCH', corpo: { publicado: false } });
export const analisar = corpo => pedir('/functions/v1/analisar-fotos', { corpo });
