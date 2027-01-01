// Porta de js/api.js: token de acesso em memória, refresh token em localStorage (Safari/iOS bloqueia cookie de terceiros),
// refresh silencioso com fila, e retry só em falha de rede e só em leituras ou envios com chave (ver repeticao.js).
import { pedePremium, mostrarPremium } from './premium';
import { log } from './log';
import { politica } from './repeticao';
import { guardar as guardarOffline, carregar as carregarOffline, quando } from './cache-offline';
import { avisar } from './avisos';
const BASE = (process.env.NEXT_PUBLIC_API_URL || 'https://bazare-s.onrender.com').replace(/\/$/, '') + '/api';
const RT = 'bazares_rt';
const browser = typeof window !== 'undefined';
let access = null, refreshing = null;

export const getAccess = () => access;
export const apiBase = () => BASE;
// Momento (ms) em que o token de acesso expira, lido do próprio JWT; null se não der para ler.
export const accessExpira = () => { try { const p = JSON.parse(atob(access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return p.exp ? p.exp * 1000 : null; } catch { return null; } };
export const getRefresh = () => { try { return browser ? localStorage.getItem(RT) : null; } catch { return null; } };
const setRefresh = (t) => { try { if (browser) t ? localStorage.setItem(RT, t) : localStorage.removeItem(RT); } catch {} };

async function fetchRetry(url, init, tries = 3, ms = 20000) {
  let err;
  for (let i = 0; i < tries; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try { return await fetch(url, { ...init, signal: c.signal }); }
    catch (e) { err = e; await new Promise((r) => setTimeout(r, 600 * (i + 1))); }
    finally { clearTimeout(t); }
  }
  throw { ok: false, networkError: true, message: 'Sem ligação ao servidor. Verifica a internet e tenta novamente.', cause: err };
}

// Renova o token. Só termina a sessão quando o SERVIDOR diz 401/403; falha de rede nunca expulsa o utilizador.
export function refreshSession() {
  if (!browser || !getRefresh()) return Promise.resolve(null);
  refreshing ||= (async () => {
    try {
      const r = await fetch(BASE + '/auth/refresh', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: getRefresh() }) });
      const d = await r.json().catch(() => null);
      if (r.ok && d?.data?.accessToken) { access = d.data.accessToken; if (d.data.refreshToken) setRefresh(d.data.refreshToken); return access; }
      if (r.status === 401 || r.status === 403) { access = null; setRefresh(null); window.dispatchEvent(new CustomEvent('sokofy:unauthorized')); }
    } catch {}
    return null;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

// `timeout` (ms) e `tries` só se mudam em envios grandes (vídeo); a omissão está em repeticao.js.
async function executar(method, path, { body, params, next, retried, timeout, tries } = {}) {
  let url = BASE + path;
  if (params) { const qs = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v != null && v !== '' && qs.append(k, v)); if ([...qs].length) url += '?' + qs; }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = {};
  if (access) headers.Authorization = 'Bearer ' + access;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (path === '/auth/logout') body = { ...(body || {}), refreshToken: getRefresh() };

  const p = politica(method, body, { tries, timeout });
  const res = await fetchRetry(url, { method, headers, body: body === undefined ? undefined : isForm ? body : JSON.stringify(body), credentials: 'include', ...(next ? { next } : {}) }, p.tries, p.timeout);
  const data = await res.json().catch(() => null);
  if (data?.data?.refreshToken) setRefresh(data.data.refreshToken);
  if (data?.data?.accessToken && /^\/auth\/(login|register|google|facebook|apple|verify-email)$/.test(path)) access = data.data.accessToken;
  if (path === '/auth/logout') { access = null; setRefresh(null); }
  if (/^\/auth\//.test(path) && method !== 'GET') memoria.clear();

  if (res.status === 401 && !retried && browser && !path.startsWith('/auth/')) {
    if (await refreshSession()) return executar(method, path, { body, params, retried: true, timeout, tries });
  }
  if (res.status >= 500) log.warn('api.5xx', { metodo: method, caminho: path, estado: res.status });
  if (!res.ok && browser && method !== 'GET' && pedePremium(data)) mostrarPremium(data.message);
  if (!res.ok) throw { ok: false, status: res.status, message: data?.message || data?.error || `Erro ${res.status}`, data };
  return data;
}

// Pedidos de leitura (GET) no browser: o mesmo pedido em curso é partilhado (menos requisições duplicadas) e, com { ttl: ms },
// a resposta fica em cache curto. Qualquer escrita (POST/PUT/PATCH/DELETE) bem-sucedida limpa a cache, por isso nada fica velho depois de uma acção.
// No servidor (SSR) não há partilha nem cache: cada pedido é isolado, para nunca misturar dados entre utilizadores.
const emCurso = new Map(), memoria = new Map();
export function request(method, path, opts = {}) {
  if (!browser) return executar(method, path, opts);
  if (method !== 'GET' || opts.body !== undefined) return executar(method, path, opts).then((r) => { memoria.clear(); return r; });
  const chave = JSON.stringify([path, opts.params || null, access ? 1 : 0]);
  if (opts.ttl) { const h = memoria.get(chave); if (h && h.fim > Date.now()) return Promise.resolve(h.dados); }
  if (emCurso.has(chave)) return emCurso.get(chave);
  // `offline: true` (só GET): guarda a última resposta boa e, se falhar por falta de rede, devolve-a com { fromCache, savedAt } e avisa (nunca em silêncio).
  const ck = opts.offline ? `${path}?${JSON.stringify(opts.params || {})}` : null;
  const p = executar(method, path, opts).then((d) => { if (opts.ttl) memoria.set(chave, { fim: Date.now() + opts.ttl, dados: d }); if (ck) guardarOffline(ck, d); return d; })
    .catch(async (e) => { if (ck && e?.networkError) { const c = await carregarOffline(ck); if (c) { avisar(`Sem ligação — a mostrar dados guardados (${quando(c.savedAt)}).`, 'warn', 5000); return { ...c.data, fromCache: true, savedAt: c.savedAt }; } } throw e; })
    .finally(() => emCurso.delete(chave));
  emCurso.set(chave, p);
  return p;
}
export const limparCache = () => memoria.clear();

// Descarrega um ficheiro autenticado (ex.: extrato CSV). Renova o token se tiver expirado.
export async function descarregar(path, params, nome) {
  if (!browser) return;
  const url = () => { const qs = new URLSearchParams(); Object.entries(params || {}).forEach(([k, v]) => v != null && v !== '' && qs.append(k, v)); return BASE + path + ([...qs].length ? '?' + qs : ''); };
  const pedir = () => fetch(url(), { headers: access ? { Authorization: 'Bearer ' + access } : {}, credentials: 'include' });
  let r = await pedir();
  if (r.status === 401 && (await refreshSession())) r = await pedir();
  if (!r.ok) { const d = await r.json().catch(() => null); throw { ok: false, status: r.status, message: d?.message || `Erro ${r.status}` }; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = nome || 'ficheiro'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
