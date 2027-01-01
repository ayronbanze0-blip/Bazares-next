'use client';
import Cadeia from '@/components/descoberta/Cadeia';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { confirmar } from '@/lib/camadas';
import Camada from '@/components/ui/Camada';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import Icone from '@/components/Icone';

// Amigos = amigos.html do www (ronda 208c): separadores Amigos / Pedidos (Recebidos·Enviados) / Descobrir, pesquisa de pessoas,
// linhas com acções por estado, "amigos em comum", menu ⋯ e "Remover" nas sugestões (guardado em bz_fr_hide). CSS em app/amigos/amigos.css (.pg-fr).
const enc = encodeURIComponent;
const lerOcultos = () => { try { return JSON.parse(localStorage.getItem('bz_fr_hide') || '[]'); } catch { return []; } };
const Esq = () => [0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 66, borderRadius: 'var(--r)' }} />);

export default function Amigos() {
  const router = useRouter();
  const [tab, setTab] = useState('amigos'), [caixa, setCaixa] = useState('received'), [ordem, setOrdem] = useState(''), [consulta, setConsulta] = useState(''), [texto, setTexto] = useState('');
  const [soma, setSoma] = useState({ friends: 0, received: 0, sent: 0 }), [itens, setItens] = useState(null), [erro, setErro] = useState('');
  const [cad, setCad] = useState(null);
  const [comum, setComum] = useState(null), [menu, setMenu] = useState(null);
  const seq = useRef(0), timer = useRef(null);
  const ir = (h) => router.push(h);

  const resumo = useCallback(async () => { try { const r = await request('GET', '/friends/summary'); if (r?.data) setSoma(r.data); } catch {} }, []);
  const carregar = useCallback(async (t, cx, q) => {
    const n = ++seq.current; setErro('');
    try {
      let l = [];
      if (q.length >= 2) { const r = await request('GET', '/friends/search', { params: { q } }); l = (r?.data?.items || []).map((p) => ({ ...p, rel: p.relation || { status: 'NONE' } })); }
      else if (t === 'amigos') { const r = await request('GET', '/friends', { params: { limit: 50 } }); l = (r?.data?.items || []).map((p) => ({ ...p, rel: { status: 'FRIENDS', friendshipId: p.friendshipId } })); }
      else if (t === 'pedidos') { const r = await request('GET', '/friends/requests', { params: { box: cx, limit: 50 } }); const st = cx === 'sent' ? 'REQUEST_SENT' : 'REQUEST_RECEIVED'; l = (r?.data?.items || []).map((p) => ({ ...p, rel: { status: st, friendshipId: p.friendshipId } })); }
      else { const r = await request('GET', '/friends/suggestions', { params: { limit: 20 } }); const h = lerOcultos(); l = (r?.data?.items || []).filter((p) => !h.includes(p.id)).map((p) => ({ ...p, rel: { status: 'NONE' } })); }
      if (n === seq.current) setItens(l);
    } catch (e) { if (n === seq.current) setErro(e?.message || 'Não foi possível carregar.'); }
  }, []);
  useEffect(() => {
    let t = 'amigos'; try { const x = new URLSearchParams(window.location.search).get('tab'); if (['amigos', 'pedidos', 'descobrir'].includes(x)) t = x; } catch {}
    setTab(t); resumo(); carregar(t, 'received', '');
    return () => clearTimeout(timer.current);
  }, [resumo, carregar]);

  const mudaTab = (k) => { setTab(k); setConsulta(''); setTexto(''); setItens(null); carregar(k, caixa, ''); };
  const mudaCaixa = (b) => { setCaixa(b); setItens(null); carregar('pedidos', b, consulta); };
  const escrever = (v) => { setTexto(v); clearTimeout(timer.current); timer.current = setTimeout(() => { const q = v.trim(); setConsulta(q); setItens(null); carregar(tab, caixa, q); }, 350); };

  const pesq = consulta.length >= 2;
  const sai = !pesq && (tab === 'pedidos' || tab === 'amigos');
  function definir(id, rel, largar) { setItens((l) => (largar ? l.filter((x) => x.id !== id) : l.map((x) => (x.id === id ? { ...x, rel } : x)))); resumo(); }
  const falha = (e) => avisar(e?.message || 'Não foi possível concluir.', 'err');
  const adicionar = async (id) => { try { const r = await request('POST', `/friends/request/${enc(id)}`, { body: {} }); const rel = r?.data || { status: 'REQUEST_SENT' }; avisar(rel.status === 'FRIENDS' ? 'Agora são amigos.' : 'Pedido enviado.', 'ok'); definir(id, rel); } catch (e) { falha(e); } };
  const aceitar = async (fid, id) => { try { await request('POST', `/friends/${enc(fid)}/accept`, { body: {} }); avisar('Pedido aceite.', 'ok'); definir(id, { status: 'FRIENDS', friendshipId: fid }, sai); } catch (e) { falha(e); } };
  const apagar = async (fid, id) => { try { await request('POST', `/friends/${enc(fid)}/decline`, { body: {} }); definir(id, { status: 'NONE' }, sai); } catch (e) { falha(e); } };
  const cancelar = async (id) => { try { await request('DELETE', `/friends/with/${enc(id)}`); definir(id, { status: 'NONE' }, sai); } catch (e) { falha(e); } };
  async function remover(id, nome) {
    if (!(await confirmar(`Remover ${nome} dos seus amigos?`, { titulo: 'Remover amigo', confirmar: 'Remover' }))) return;
    try { await request('DELETE', `/friends/with/${enc(id)}`); definir(id, { status: 'NONE' }, sai); } catch (e) { falha(e); }
  }
  const esconder = (id) => { try { const h = lerOcultos(); if (!h.includes(id)) { h.push(id); localStorage.setItem('bz_fr_hide', JSON.stringify(h.slice(-300))); } } catch {} setItens((l) => l.filter((x) => x.id !== id)); };
  async function mensagem(id) { try { const r = await request('GET', `/chat/with/${enc(id)}`); ir(`/conversas/${r?.data?.chat?.id || id}`); } catch (e) { falha(e); } }
  async function abrirComum(p) {
    setComum({ p, carrega: true });
    try { const r = await request('GET', `/friends/mutual/${enc(p.id)}`); setComum({ p, lista: r?.data?.items || [], total: r?.data?.count }); } catch (e) { setComum({ p, erro: e?.message || 'Erro.' }); }
  }

  const acoes = (p) => {
    const id = p.id, fid = p.rel.friendshipId || '';
    switch (p.rel.status) {
      case 'FRIENDS': return <><button className="btn btn-soft btn-sm" onClick={() => mensagem(id)}>Mensagem</button><button className="btn btn-ghost btn-sm fr-more" aria-label="Mais opções" onClick={() => setMenu(p)}><Icone n="more" s={18} w={2} /></button></>;
      case 'REQUEST_RECEIVED': return <><button className="btn btn-primary btn-sm" onClick={() => aceitar(fid, id)}>Confirmar</button><button className="btn btn-ghost btn-sm" onClick={() => apagar(fid, id)}>Apagar</button></>;
      case 'REQUEST_SENT': return <button className="btn btn-ghost btn-sm" onClick={() => cancelar(id)}>Cancelar pedido</button>;
      default: return <><button className="btn btn-primary btn-sm" onClick={() => adicionar(id)}>Adicionar amigo</button>{tab === 'descobrir' && !pesq ? <button className="btn btn-ghost btn-sm" onClick={() => esconder(id)}>Remover</button> : null}</>;
    }
  };
  const linha = (p) => {
    const grande = !pesq && (tab === 'pedidos' || tab === 'descobrir');
    const quando = tab === 'pedidos' && !pesq && (p.requestedAt || p.createdAt) ? <div className="fr-when">{timeAgo(p.requestedAt || p.createdAt)}</div> : null;
    const sub = p.mutual > 0 ? <a href="#" className="fr-mutual" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }} onClick={(e) => { e.preventDefault(); e.stopPropagation(); abrirComum(p); }}>{p.mutual} {p.mutual === 1 ? 'amigo' : 'amigos'} em comum</a> : p.bazar ? p.bazar.name : p.username ? `@${p.username}` : '';
    return (
      <div key={p.id} className={`fr-row${grande ? ' big' : ''}`} id={`fr-${p.id}`}>
        <div className="fr-who" role="link" tabIndex={0} onClick={() => setCad(p)} onKeyDown={(e) => { if (e.key === 'Enter') setCad(p); }}>
          <AvatarLoja nome={p.name} size={grande ? 64 : 46} foto={p.avatarUrl} />
          <div className="fr-txt"><div className="fr-name">{p.name}{p.verified ? <span className="fr-badge">Verificado</span> : null}{p.isPremium ? <span className="fr-badge pr">Premium</span> : null}</div><div className="fr-sub2">{sub}</div>{p.bazar && p.mutual > 0 ? <span className="fr-shop">{p.bazar.name}</span> : null}{quando}</div>
        </div>
        <div className="fr-act">{acoes(p)}</div>
      </div>
    );
  };
  const vazio = () => {
    if (pesq) return <div className="empty"><h3>Sem resultados</h3><p>Ninguém encontrado para “{consulta}”.</p></div>;
    if (tab === 'amigos') return <div className="empty"><div className="empty-ico"><Icone n="users" s={28} w={1.6} /></div><h3>Ainda sem amigos</h3><p>Adicione pessoas para ver as publicações delas no separador Amigos da Home.</p><button className="btn btn-primary btn-sm u-mt-16" onClick={() => mudaTab('descobrir')}>Descobrir pessoas</button></div>;
    if (tab === 'pedidos') return <div className="empty"><div className="empty-ico"><Icone n="users" s={28} w={1.6} /></div><h3>{caixa === 'sent' ? 'Nenhum pedido enviado' : 'Sem pedidos pendentes'}</h3><p>{caixa === 'sent' ? 'Os pedidos que enviar aparecem aqui até serem aceites.' : 'Quando alguém lhe pedir amizade, aparece aqui.'}</p></div>;
    return <div className="empty"><div className="empty-ico"><Icone n="users" s={28} w={1.6} /></div><h3>Sem sugestões por agora</h3><p>Use a pesquisa para encontrar pessoas pelo nome.</p></div>;
  };
  const tabBtn = (k, rot, n, quente) => <button key={k} className={`fr-tab${tab === k && !pesq ? ' on' : ''}`} role="tab" onClick={() => mudaTab(k)}>{rot}{n > 0 ? <small className={quente ? 'hot' : ''}>{n}</small> : null}</button>;
  let lista = itens || [];
  if (!pesq && tab === 'amigos' && ordem === 'az') lista = lista.slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt'));
  const cab = pesq ? null : tab === 'amigos' && lista.length ? <><div className="fr-hd"><h2>{lista.length} {lista.length === 1 ? 'amigo' : 'amigos'}</h2></div><div className="fr-sub"><button className={`fr-chip${ordem === '' ? ' on' : ''}`} onClick={() => setOrdem('')}>Recentes</button><button className={`fr-chip${ordem === 'az' ? ' on' : ''}`} onClick={() => setOrdem('az')}>A–Z</button></div></>
    : tab === 'descobrir' && lista.length ? <div className="fr-hd"><h2>Pessoas que talvez conheça</h2></div>
    : tab === 'pedidos' && lista.length ? <div className="fr-hd"><h2>{caixa === 'sent' ? 'Pedidos enviados' : 'Pedidos de amizade'}</h2><small>{lista.length}</small></div> : null;

  return (
    <div className="pg-fr">
      <div className="pg-body hm">
        <header className="hm-head"><h1>Amigos</h1><p>As pessoas que conhece no Sokofy</p></header>
        <div className="fr-search"><input id="fr-q" type="search" placeholder="Procurar pessoas por nome ou @utilizador" autoComplete="off" aria-label="Procurar pessoas" value={texto} onChange={(e) => escrever(e.target.value)} /></div>
        <div className="fr-tabs" id="fr-tabs" role="tablist">{tabBtn('amigos', 'Amigos', soma.friends, false)}{tabBtn('pedidos', 'Pedidos', soma.received, true)}{tabBtn('descobrir', 'Descobrir', 0, false)}</div>
        <div id="fr-body">
          {erro ? <div className="empty"><h3>Não foi possível carregar</h3><p>{erro}</p><button className="btn btn-primary btn-sm u-mt-16" onClick={() => carregar(tab, caixa, consulta)}>Tentar novamente</button></div>
            : itens === null ? <div className="fr-list"><Esq /></div>
              : <>
                {tab === 'pedidos' && !pesq ? <div className="fr-sub"><button className={`fr-chip${caixa === 'received' ? ' on' : ''}`} onClick={() => mudaCaixa('received')}>Recebidos{soma.received ? ` (${soma.received})` : ''}</button><button className={`fr-chip${caixa === 'sent' ? ' on' : ''}`} onClick={() => mudaCaixa('sent')}>Enviados{soma.sent ? ` (${soma.sent})` : ''}</button></div> : null}
                {cab}
                {lista.length ? <div className="fr-list">{lista.map(linha)}</div> : vazio()}
              </>}
        </div>
      </div>
      {cad && <Cadeia inicio={{ t: 'pessoa', id: cad.id, nome: cad.name, acao: cad.status === 'REQUEST_RECEIVED' && cad.friendshipId ? { rotulo: 'Aceitar pedido', feito: 'Pedido aceite', run: () => request('POST', `/friends/${encodeURIComponent(cad.friendshipId)}/accept`, { body: {} }).then(() => definir(cad.id, { status: 'FRIENDS' })) } : undefined }} fechar={() => setCad(null)} />}
      {menu && (
        <Camada fechar={() => setMenu(null)} titulo={menu.name}>
          <div className="fr-menu">
            <button className="cs-item" onClick={() => { const p = menu; setMenu(null); ir(`/pessoa/${p.username || p.id}`); }}><Icone n="user" s={18} w={2} /> Ver perfil</button>
            <button className="cs-item" onClick={() => { const p = menu; setMenu(null); ir(`/carteira?enviar=${encodeURIComponent(p.id)}&nome=${encodeURIComponent(p.name || '')}&u=${encodeURIComponent(p.username || '')}`); }}><Icone n="send" s={18} w={2} /> Enviar dinheiro</button>
            <button className="cs-item" style={{ color: 'var(--red)' }} onClick={() => { const p = menu; setMenu(null); remover(p.id, p.name); }}><Icone n="userMinus" s={18} w={2} /> Remover amigo</button>
          </div>
        </Camada>
      )}
      {comum && (
        <Camada fechar={() => setComum(null)} titulo="Amigos em comum">
          <div style={{ padding: '6px 0 4px' }}>
            {comum.carrega ? <div className="loading-state-lg"><span className="spinner spinner-dark" /></div> : comum.erro ? <div className="empty"><h3>{comum.erro}</h3></div> : comum.lista.length ? (
              <><div style={{ fontSize: 13, color: 'var(--t4)', marginBottom: 8 }}>Tu e {comum.p.name || 'esta pessoa'} têm {comum.total || comum.lista.length} {(comum.total || comum.lista.length) === 1 ? 'amigo' : 'amigos'} em comum.</div>
                {comum.lista.map((u) => <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}><AvatarLoja nome={u.name} size={40} foto={u.avatarUrl} /><div className="u-flex1-min0"><div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>{u.username ? <div style={{ fontSize: 12, color: 'var(--t4)' }}>@{u.username}</div> : null}</div></div>)}</>
            ) : <div className="empty"><h3>Sem amigos em comum</h3></div>}
          </div>
        </Camada>
      )}
    </div>
  );
}
