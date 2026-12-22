'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { refreshSession, getRefresh, request, accessExpira, limparCache } from './api';
import { log } from './log';
import { limparFila } from './fila-acoes';
import { limparTudo as limparOffline } from './cache-offline';

const VAZIA = { pronto: false, logado: false, user: null };
const Ctx = createContext({ ...VAZIA, entrar: async () => {}, entrarGoogle: async () => {}, entrarSocial: async () => {}, registar: async () => {}, sair: async () => {}, recarregar: async () => {}, definirUser: () => {} });
export const useSession = () => useContext(Ctx);

// Conta única (regra do projecto): quem era BUYER passa a SELLER, como o bzNormUser do vanilla.
const norm = (u) => { if (u && u.role === 'BUYER') u.role = 'SELLER'; return u || null; };

// Só caminhos internos: bloqueia "//sitio.com", "https://..." e "\\" (redireccionamento aberto via ?next=).
export const caminhoSeguro = (n, fallback = '/') => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.includes('\\') ? n : fallback);

export function SessionProvider({ children }) {
  const [s, setS] = useState(VAZIA);

  // Restaura a sessão ao abrir o site (refresh silencioso) e lê o utilizador em /auth/me (o endpoint real do vanilla).
  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!getRefresh()) return vivo && setS({ pronto: true, logado: false, user: null });
      const t = await refreshSession();
      let user = null;
      if (t) { try { user = norm((await request('GET', '/auth/me'))?.data?.user); } catch {} }
      vivo && setS({ pronto: true, logado: !!t, user });
    })();
    const fora = () => setS({ pronto: true, logado: false, user: null });
    window.addEventListener('sokofy:unauthorized', fora);
    return () => { vivo = false; window.removeEventListener('sokofy:unauthorized', fora); };
  }, []);

  // Renovação automática: renova o token ~1 min antes de expirar (lido do JWT), ao voltar ao separador e ao recuperar a ligação.
  // Falha de rede não termina a sessão: tenta de novo com espera crescente (5 s … 60 s). Só um 401/403 do servidor expulsa (ver api.js).
  useEffect(() => {
    if (!s.logado) return;
    let t, falhas = 0, vivo = true;
    const folga = 60000;
    const agendar = () => {
      clearTimeout(t);
      const exp = accessExpira();
      const espera = falhas ? Math.min(60000, 5000 * 2 ** (falhas - 1)) : exp ? Math.max(5000, exp - Date.now() - folga) : 10 * 60000;
      t = setTimeout(renovar, espera);
    };
    const renovar = async () => {
      if (!vivo) return;
      const ok = await refreshSession();
      if (ok) { if (falhas) log.info('sessao.renovada', { aposFalhas: falhas }); falhas = 0; } else if (getRefresh()) { falhas++; log.warn('sessao.renovacao_falhou', { tentativa: falhas }); }
      vivo && getRefresh() && agendar();
    };
    const acordar = () => { if (document.hidden) return; const exp = accessExpira(); if (!exp || exp - Date.now() < folga) renovar(); else agendar(); };
    agendar();
    document.addEventListener('visibilitychange', acordar); addEventListener('online', acordar);
    return () => { vivo = false; clearTimeout(t); document.removeEventListener('visibilitychange', acordar); removeEventListener('online', acordar); };
  }, [s.logado]);

  // /auth/login já devolve o utilizador: usa-o logo, sem esperar por outro pedido.
  const entrar = useCallback(async (email, password) => {
    const r = await request('POST', '/auth/login', { body: { email, password } });
    const user = norm(r?.data?.user);
    setS({ pronto: true, logado: true, user });
    return user;
  }, []);

  const entrarGoogle = useCallback(async (idToken) => {
    const r = await request('POST', '/auth/google', { body: { idToken } });
    const user = norm(r?.data?.user);
    setS({ pronto: true, logado: true, user });
    return user;
  }, []);

  const entrarSocial = useCallback(async (via, body) => {
    const r = await request('POST', `/auth/${via}`, { body });
    const user = norm(r?.data?.user);
    setS({ pronto: true, logado: true, user });
    return user;
  }, []);

  const registar = useCallback(async ({ name, email, password }) => {
    await request('POST', '/auth/register', { body: { name, email, password, role: 'SELLER' } });
    return entrar(email, password); // login automático, como o vanilla
  }, [entrar]);

  const sair = useCallback(async () => {
    try { await request('POST', '/auth/logout'); } catch {}
    limparCache(); limparFila(); limparOffline(); // nada privado (acções pendentes, dados guardados) fica no aparelho depois de sair
    setS({ pronto: true, logado: false, user: null });
  }, []);

  const recarregar = useCallback(async () => {
    try { const user = norm((await request('GET', '/auth/me'))?.data?.user); setS((o) => ({ ...o, user })); return user; } catch { return null; }
  }, []);

  const definirUser = useCallback((user) => setS((o) => ({ ...o, logado: !!user, user: norm(user) })), []);

  const valor = useMemo(() => ({ ...s, entrar, entrarGoogle, entrarSocial, registar, sair, recarregar, definirUser }), [s, entrar, entrarGoogle, entrarSocial, registar, sair, recarregar, definirUser]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
