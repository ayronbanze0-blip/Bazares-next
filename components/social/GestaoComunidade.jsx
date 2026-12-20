'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { perguntar } from '@/lib/camadas';

// Membros, funções e pedidos de entrada de uma comunidade. Porta de comunidade.html:
//  GET /groups/:g/members · PUT /groups/:g/members/:u/role { role } · DELETE /groups/:g/members/:u
//  GET /groups/:g/requests (só ADMIN/MODERADOR) · POST /groups/:g/requests/:u/approve|decline
// Regras do vanilla: o ADMIN gere todos menos o dono; o MODERADOR só remove membros simples.
const NOME = { ADMIN: 'Administrador', MODERATOR: 'Moderador', MEMBER: 'Membro' };
export const funcaoDe = (g, eu, membros) => (eu && g?.ownerId === eu ? 'ADMIN' : g?.myRole || g?.role || membros?.find((m) => m.id === eu)?.role || 'MEMBER');

export default function GestaoComunidade({ g, euId, aoMudar }) {
  const slug = g.slug || g.id, enc = encodeURIComponent(slug);
  const [m, setM] = useState(null), [pedidos, setPedidos] = useState(null), [q, setQ] = useState(''), [erro, setErro] = useState(''), [busy, setBusy] = useState(''), [aberto, setAberto] = useState(false);
  const minha = funcaoDe(g, euId, m || []);
  const gere = minha === 'ADMIN' || minha === 'MODERATOR';
  const carregar = useCallback(async () => {
    try { setM((await request('GET', `/groups/${enc}/members`, { params: { limit: 200 } }))?.data?.members || []); setErro(''); } catch (e) { setErro(e?.message || 'Não foi possível carregar os membros.'); setM([]); }
  }, [enc]);
  useEffect(() => { if (aberto && m === null) carregar(); }, [aberto, m, carregar]);
  useEffect(() => {
    if (!aberto || !gere) return;
    request('GET', `/groups/${enc}/requests`).then((r) => setPedidos(r?.data?.requests || [])).catch(() => setPedidos([]));
  }, [aberto, gere, enc]);

  async function correr(id, fn, ok) { if (busy) return; setBusy(id); setErro(''); try { await fn(); await carregar(); aoMudar?.(); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } setBusy(''); }
  const funcao = (u, role) => correr('f' + u.id, () => request('PUT', `/groups/${enc}/members/${encodeURIComponent(u.id)}/role`, { body: { role } }));
  const remover = async (u) => { if (await perguntar(`Remover ${u.name || 'este membro'} da comunidade?`)) correr('r' + u.id, () => request('DELETE', `/groups/${enc}/members/${encodeURIComponent(u.id)}`)); };
  const decidir = (p, aprovar) => { const uid = p.user?.id || p.userId; correr('p' + uid, async () => { await request('POST', `/groups/${enc}/requests/${encodeURIComponent(uid)}/${aprovar ? 'approve' : 'decline'}`, { body: {} }); setPedidos((l) => (l || []).filter((x) => (x.user?.id || x.userId) !== uid)); }); };

  const lista = (m || []).filter((u) => !q.trim() || (u.name || '').toLowerCase().includes(q.trim().toLowerCase()));
  const peso = (u) => (u.role === 'ADMIN' ? 0 : u.role === 'MODERATOR' ? 1 : 2);
  lista.sort((a, b) => peso(a) - peso(b));
  return (
    <section aria-label="Membros">
      <h2 className="nx-sec"><button type="button" className="btn btn-outline" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? 'Esconder membros' : 'Ver membros'}</button></h2>
      {aberto && (<>
        {erro && <p className="alert a-err" role="alert">{erro}</p>}
        {gere && pedidos?.length > 0 && (<>
          <h3 className="nx-sec">Pedidos de entrada · {pedidos.length}</h3>
          {pedidos.map((p) => { const u = p.user || {}, uid = u.id || p.userId; return (
            <div key={uid} className="nx-lin"><span><b>{u.name || 'Utilizador'}</b></span><span style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary" disabled={!!busy} onClick={() => decidir(p, true)}>Aprovar</button><button className="btn btn-outline" disabled={!!busy} onClick={() => decidir(p, false)}>Recusar</button></span></div>); })}
        </>)}
        <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar membros…" aria-label="Procurar membros" />
        {m === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !lista.length ? <div className="nx-empty"><h3>{q ? 'Ninguém encontrado' : 'Sem membros ainda'}</h3></div> : lista.map((u) => {
          const role = u.role || 'MEMBER', meu = u.id === euId;
          const pode = !meu && u.id !== g.ownerId && (minha === 'ADMIN' || (minha === 'MODERATOR' && role === 'MEMBER'));
          return (
            <div key={u.id} className="nx-lin">
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                {u.avatarUrl ? <img loading="lazy" decoding="async" className="nx-av" src={cld(u.avatarUrl, 96)} alt="" width="36" height="36" /> : <span className="nx-av" aria-hidden="true">{(u.name || '?').charAt(0).toUpperCase()}</span>}
                <span style={{ minWidth: 0 }}><Link href={`/pessoa/${u.id}`}><b style={{ overflowWrap: 'anywhere' }}>{u.name}{meu ? ' (você)' : ''}</b></Link><br /><small className="u-caption">{NOME[role] || 'Membro'}</small></span>
              </span>
              {pode && <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                {minha === 'ADMIN' && role !== 'ADMIN' && <button className="btn btn-outline" disabled={!!busy} onClick={() => funcao(u, 'ADMIN')}>Tornar administrador</button>}
                {minha === 'ADMIN' && role !== 'MODERATOR' && <button className="btn btn-outline" disabled={!!busy} onClick={() => funcao(u, 'MODERATOR')}>{role === 'ADMIN' ? 'Passar a moderador' : 'Tornar moderador'}</button>}
                {minha === 'ADMIN' && role !== 'MEMBER' && <button className="btn btn-outline" disabled={!!busy} onClick={() => funcao(u, 'MEMBER')}>Passar a membro</button>}
                <button className="btn btn-outline" disabled={!!busy} onClick={() => remover(u)}>Remover</button>
              </span>}
            </div>
          );
        })}
      </>)}
    </section>
  );
}
