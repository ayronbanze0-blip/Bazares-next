'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import Folha from '@/components/financeiro/Folha';
import { perguntar } from '@/lib/camadas';

const ABAS = [['amigos', 'Amigos'], ['pedidos', 'Pedidos'], ['sugestoes', 'Sugestões']];
const enc = encodeURIComponent;
const pessoa = (x) => x.user || x.friend || x.requester || x.sender || x;
// Aceita as duas formas da API: utilizadores com friendshipId (como no vanilla) ou amizades com o utilizador dentro.
const normalizar = (x, estado) => {
  const u = pessoa(x);
  return { ...u, fid: x.friendshipId || u.friendshipId || (u !== x ? x.id : undefined), estado, mutual: Number(u.mutual ?? x.mutual ?? 0) };
};
const lista = (d, chave) => (Array.isArray(d) ? d : d?.items || d?.[chave] || []);

export default function Amigos() {
  const [aba, setAba] = useState('amigos'), [caixa, setCaixa] = useState('received'), [q, setQ] = useState(''), [busca, setBusca] = useState('');
  const [l, setL] = useState(null), [resumo, setResumo] = useState({ friends: 0, received: 0 }), [erro, setErro] = useState(''), [busy, setBusy] = useState(''), [comuns, setComuns] = useState(null);

  useEffect(() => { const t = setTimeout(() => setBusca(q.trim().length >= 2 ? q.trim() : ''), 300); return () => clearTimeout(t); }, [q]);
  const resumir = useCallback(() => { request('GET', '/friends/summary').then((r) => r?.data && setResumo({ friends: Number(r.data.friends) || 0, received: Number(r.data.received) || 0 })).catch(() => {}); }, []);
  useEffect(resumir, [resumir]);

  const carregar = useCallback(async () => {
    try {
      let itens;
      if (busca) { const d = (await request('GET', '/friends/search', { params: { q: busca } }))?.data; itens = lista(d, 'users').map((p) => ({ ...p, fid: p.relation?.friendshipId, estado: p.relation?.status || 'NONE', mutual: Number(p.mutual || 0) })); }
      else if (aba === 'amigos') itens = lista((await request('GET', '/friends', { params: { limit: 50 } }))?.data, 'friends').map((x) => normalizar(x, 'FRIENDS'));
      else if (aba === 'pedidos') itens = lista((await request('GET', '/friends/requests', { params: { box: caixa, limit: 50 } }))?.data, 'requests').map((x) => normalizar(x, caixa === 'sent' ? 'REQUEST_SENT' : 'REQUEST_RECEIVED'));
      else itens = lista((await request('GET', '/friends/suggestions', { params: { limit: 20 } }))?.data, 'suggestions').map((x) => normalizar(x, 'NONE'));
      setL(itens); setErro('');
    } catch (e) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); }
  }, [aba, caixa, busca]);
  useEffect(() => { setL(null); carregar(); }, [carregar]);

  async function acao(chave, metodo, url, confirmar) {
    if (busy) return;
    if (confirmar && !await perguntar(confirmar)) return;
    setBusy(chave); setErro('');
    try { await request(metodo, url, metodo === 'DELETE' ? undefined : { body: {} }); await carregar(); resumir(); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    setBusy('');
  }
  async function verComuns(u) {
    setComuns({ nome: u.name, itens: null });
    try { const d = (await request('GET', `/friends/mutual/${enc(u.id)}`))?.data; setComuns({ nome: u.name, itens: lista(d, 'mutual').map(pessoa) }); }
    catch (e) { setComuns({ nome: u.name, itens: [], erro: e?.message || 'Não foi possível carregar.' }); }
  }
  const n = { amigos: resumo.friends, pedidos: resumo.received };
  return (
    <>
      <div className="fg"><label htmlFor="am-q" className="u-caption">Procurar pessoas pelo nome</label><input id="am-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome (mín. 2 letras)" autoComplete="off" /></div>
      {!busca && <div className="nx-chips" role="tablist">{ABAS.map(([k, t]) => <a key={k} href="#" role="tab" aria-current={aba === k} onClick={(e) => { e.preventDefault(); setAba(k); }}>{t}{n[k] > 0 ? ` (${n[k]})` : ''}</a>)}</div>}
      {!busca && aba === 'pedidos' && <div className="nx-chips">{[['received', 'Recebidos'], ['sent', 'Enviados']].map(([k, t]) => <a key={k} href="#" aria-current={caixa === k} onClick={(e) => { e.preventDefault(); setCaixa(k); }}>{t}</a>)}</div>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {l === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !l.length ? <div className="nx-empty"><h3>{busca ? 'Sem resultados' : aba === 'amigos' ? 'Ainda sem amigos' : aba === 'pedidos' ? (caixa === 'sent' ? 'Nenhum pedido enviado' : 'Sem pedidos pendentes') : 'Sem sugestões por agora'}</h3>{busca && <p>Ninguém encontrado para “{busca}”.</p>}{!busca && aba === 'sugestoes' && <p>Use a pesquisa para encontrar pessoas pelo nome.</p>}</div> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {l.map((u) => (
            <div key={u.id} className="nx-loja" style={{ justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
                {u.avatarUrl ? <img loading="lazy" decoding="async" className="nx-av" src={cld(u.avatarUrl, 96)} alt="" width="42" height="42" /> : <span className="nx-av" aria-hidden="true">{(u.name || '?').charAt(0).toUpperCase()}</span>}
                <span style={{ minWidth: 0 }}>
                  <Link href={`/pessoa/${enc(u.id)}`} style={{ color: 'inherit', fontWeight: 700, overflowWrap: 'anywhere' }}>{u.name}</Link>
                  {u.mutual > 0 && <button type="button" className="u-caption" style={{ display: 'block', textDecoration: 'underline', background: 'none', border: 0, padding: 0, color: 'inherit' }} onClick={() => verComuns(u)}>{u.mutual} {u.mutual === 1 ? 'amigo em comum' : 'amigos em comum'}</button>}
                </span>
              </span>
              <span style={{ display: 'flex', gap: 6, flex: 'none' }}>
                {u.estado === 'REQUEST_RECEIVED' && <><button className="btn btn-primary" type="button" disabled={!!busy} onClick={() => acao('a' + u.id, 'POST', `/friends/${enc(u.fid || u.id)}/accept`)}>Confirmar</button><button className="btn btn-outline" type="button" disabled={!!busy} onClick={() => acao('d' + u.id, 'POST', `/friends/${enc(u.fid || u.id)}/decline`)}>Apagar</button></>}
                {u.estado === 'REQUEST_SENT' && <button className="btn btn-outline" type="button" disabled={!!busy} onClick={() => acao('c' + u.id, 'DELETE', `/friends/with/${enc(u.id)}`)}>Cancelar pedido</button>}
                {u.estado === 'FRIENDS' && <><Link className="btn btn-outline" href={`/conversas/com/${enc(u.id)}`}>Mensagem</Link><button className="btn btn-outline" type="button" disabled={!!busy} onClick={() => acao('r' + u.id, 'DELETE', `/friends/with/${enc(u.id)}`, `Remover ${u.name} dos amigos?`)}>Remover</button></>}
                {u.estado === 'NONE' && <button className="btn btn-primary" type="button" disabled={!!busy} onClick={() => acao('s' + u.id, 'POST', `/friends/request/${enc(u.id)}`)}>Adicionar amigo</button>}
              </span>
            </div>
          ))}
        </div>
      )}
      {comuns && (
        <Folha titulo="Amigos em comum" sub={comuns.nome} fechar={() => setComuns(null)}>
          {comuns.itens === null ? <p className="u-caption" aria-busy="true">A carregar…</p> : comuns.erro ? <p className="alert a-err" role="alert">{comuns.erro}</p> : !comuns.itens.length ? <p className="u-caption">Sem amigos em comum.</p> : (
            <div style={{ display: 'grid', gap: 8 }}>{comuns.itens.map((p) => <Link key={p.id} className="nx-loja" href={`/pessoa/${enc(p.id)}`} onClick={() => setComuns(null)}><b style={{ overflowWrap: 'anywhere' }}>{p.name}</b></Link>)}</div>
          )}
        </Folha>
      )}
    </>
  );
}
