'use client';
import { Reputacao } from '@/components/Extras';
import SeloSoko from '@/components/ecossistema/SeloSoko';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { confirmar } from '@/lib/camadas';
import Icone from '@/components/Icone';
import SeguirPessoa from '@/components/social/SeguirPessoa';
import ListaPessoas from '@/components/social/ListaPessoas';
import Visor from '@/components/ui/Visor';
import MenuFoto from '@/components/ui/MenuFoto';
import AnunciosLista from '@/components/social/AnunciosLista';
import EdicaoPerfil from './EdicaoPerfil';
import { ChatAvatar } from '@/components/social/chat-ui';
import AccoesUtilizador from '@/components/social/AccoesUtilizador';

// Pessoa = pessoa.html do www (ronda 208c): capa, cabeçalho (nome, @, seguidores · amigos, chips, bio), acções por relação
// e separadores Publicações / Sobre / Amigos (ou Em comum) / Fotos. CSS em pessoa.css (prefixo .pg-ps).
// Os dados do utilizador e as primeiras publicações chegam do servidor (SEO); amizade, amigos e restante carregam aqui.
const pick = (...v) => { for (const x of v) if (x !== undefined && x !== null && x !== '') return x; return null; };
const curto = (n) => { n = Number(n) || 0; return n >= 1000 ? (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : String(n); };
const onde = (u) => { const c = [pick(u.city), pick(u.province, u.state), pick(u.country)].filter(Boolean); return pick(u.location, c.length ? c.join(', ') : null); };
const dat = (d, o) => { try { return new Date(d).toLocaleDateString('pt-MZ', o); } catch { return ''; } };
const papel = (u) => (u.role === 'ADMIN' ? 'Administrador' : u.role === 'REVENDEDOR' ? 'Revendedor' : u.bazar ? 'Vendedor' : 'Membro');
const imgsDe = (p) => { const out = []; const add = (v) => { const u = typeof v === 'string' ? v : v && (v.url || v.imageUrl); if (u && !out.includes(u)) out.push(u); }; (p.images || []).forEach(add); (p.media || []).forEach(add); if (!out.length) { add(p.imageUrl); add(p.image); } return out; };

const Avatar = ({ nome, foto, size }) => (foto ? <img src={cld(foto, size * 2)} alt="" decoding="async" className="avatar" style={{ width: size, height: size, objectFit: 'cover' }} /> : <ChatAvatar nome={nome} size={size} />);
const Vazio = ({ ico, h, p }) => <div className="empty"><div className="empty-ico"><Icone n={ico} s={28} w={1.6} /></div><h3>{h}</h3><p>{p}</p></div>;
const Det = ({ ico, children }) => <div className="ps-det"><Icone n={ico} s={20} w={1.8} /><div>{children}</div></div>;

import TituloTopo from '@/components/TituloTopo';
export default function PessoaView({ u: dados, posts: iniciais }) {
  const { logado, user } = useSession();
  const router = useRouter();
  const meu = !!user && user.id === dados.id;
  const u = meu ? { ...dados, ...user } : dados;
  const [pedido, setPedido] = useState('');
  const [nSeg, setNSeg] = useState(null), [aSeguir, setASeguir] = useState(false);
  useEffect(() => { if (meu) request('GET', `/users/${encodeURIComponent(dados.id)}/follow`).then((r) => setNSeg(r?.data?.followers ?? null)).catch(() => {}); }, [meu, dados.id]);
  const [tab, setTab] = useState('posts'), [rel, setRel] = useState({ status: 'NONE' }), [fr, setFr] = useState(null), [frTotal, setFrTotal] = useState(0);
  const [busca, setBusca] = useState(''), [seg, setSeg] = useState(false), [foto, setFoto] = useState(null), [menuF, setMenuF] = useState(''), [busy, setBusy] = useState(false);
  const posts = iniciais || [];
  const ir = (h) => router.push(h);

  const estado = useCallback((r) => { const s = r?.status || r?.relation || (r?.isFriend ? 'FRIENDS' : r?.requestSent ? 'REQUEST_SENT' : r?.requestReceived ? 'REQUEST_RECEIVED' : 'NONE'); return { status: s === 'ACCEPTED' ? 'FRIENDS' : s === 'SENT' || s === 'PENDING' ? 'REQUEST_SENT' : s === 'RECEIVED' ? 'REQUEST_RECEIVED' : s, id: r?.friendshipId || r?.id }; }, []);
  useEffect(() => {
    if (!logado) return;
    if (!meu) request('GET', `/friends/status/${encodeURIComponent(u.id)}`).then((r) => setRel(estado(r?.data || {}))).catch(() => {});
    request('GET', meu ? '/friends' : `/friends/mutual/${encodeURIComponent(u.id)}`, meu ? { params: { limit: 50 } } : undefined)
      .then((r) => { const d = r?.data || {}, l = d.items || d.users || d.friends || d.mutual || []; setFr(l); setFrTotal(pick(d.count, d.total, l.length)); }).catch(() => { setFr([]); setFrTotal(0); });
  }, [logado, meu, u.id, estado]);

  async function acao(fn) {
    if (busy) return; setBusy(true);
    try { await fn(); const r = await request('GET', `/friends/status/${encodeURIComponent(u.id)}`); setRel(estado(r?.data || {})); }
    catch (e) { avisar(e?.message || 'Não foi possível concluir.', 'err'); }
    setBusy(false);
  }
  const adicionar = () => acao(() => request('POST', `/friends/request/${encodeURIComponent(u.id)}`, { body: {} }));
  const aceitar = () => acao(() => request('POST', `/friends/${rel.id}/accept`, { body: {} }));
  async function remover(amigo) {
    if (!(await confirmar(amigo ? `Remover ${u.name} dos seus amigos?` : 'Cancelar o pedido de amizade?', { perigo: true }))) return;
    acao(() => request('DELETE', `/friends/with/${encodeURIComponent(u.id)}`));
  }
  async function partilhar() {
    const url = `${window.location.origin}/pessoa/${u.username || u.id}`;
    try { if (navigator.share) await navigator.share({ title: u.name, url }); else { await navigator.clipboard.writeText(url); avisar('Ligação copiada.', 'ok'); } } catch {}
  }

  const cover = pick(u.coverUrl, u.cover, u.coverImage), avatarUrl = u.avatarUrl || u.photoUrl;
  const verif = u.verified || u.isVerified, primeiro = String(u.name || '').split(' ')[0], local = onde(u), emprego = pick(u.occupation, u.jobTitle, u.profession);
  const nFo = nSeg ?? pick(u.followersCount, u.counts?.followers, u._count?.followers, u.followerCount, u.bazar && u.bazar.followersCount);
  const nFr = pick(u.friendsCount, u.counts?.friends, u._count?.friends, meu && fr ? frTotal : null);
  const lojaHref = u.bazar ? `/loja/${u.bazar.slug || u.bazar.id}` : '';
  const fotos = posts.flatMap(imgsDe);
  const btn = (c, t, fn, extra) => <button className={`btn ${c} btn-sm`} onClick={fn} disabled={busy} {...extra}>{t}</button>;
  const msg = btn('btn-ghost', 'Mensagem', () => ir(`/conversas/com/${u.id}`));
  const mais = <>{u.bazar ? btn('btn-ghost', 'Ver loja', () => ir(lojaHref)) : null}{btn('btn-ghost', 'Partilhar', partilhar)}</>;
  let acts;
  if (meu) acts = <><button className="btn btn-primary btn-sm" onClick={() => ir('/ecossistema/painel')}><Icone n="bars" s={15} w={2.2} />Painel</button><button className="btn btn-ghost btn-sm" onClick={() => setPedido('editar')}><Icone n="pencil" s={15} w={2} />Editar perfil</button>{u.bazar ? <button className="btn btn-ghost btn-sm" onClick={() => ir(lojaHref)}><Icone n="store" s={15} w={2} />Loja</button> : null}<button className="btn btn-ghost btn-sm ps-so-icone" onClick={partilhar} aria-label="Partilhar" title="Partilhar"><Icone n="share" s={15} w={2} /></button></>;
  else if (!logado) acts = <><button className="btn btn-primary btn-sm" onClick={() => ir(`/entrar?next=${encodeURIComponent('/pessoa/' + (u.username || u.id))}`)}>Adicionar amigo</button>{mais}</>;
  else if (rel.status === 'FRIENDS') acts = <>{msg}{btn('btn-ghost', 'Enviar dinheiro', () => ir(`/carteira?enviar=${encodeURIComponent(u.id)}&nome=${encodeURIComponent(u.name || '')}&u=${encodeURIComponent(u.username || '')}`))}{mais}{btn('btn-ghost', 'Remover amigo', () => remover(true))}</>;
  else if (rel.status === 'REQUEST_RECEIVED') acts = <>{btn('btn-primary', 'Aceitar pedido', aceitar)}{msg}{mais}</>;
  else if (rel.status === 'REQUEST_SENT') acts = <>{btn('btn-ghost', 'Cancelar pedido', () => remover(false))}{msg}{mais}</>;
  else acts = <>{btn('btn-primary', 'Adicionar amigo', adicionar)}{msg}{mais}</>;

  const editar = meu ? () => setPedido('editar') : undefined;
  const add = (ico, l) => (meu ? <Det ico={ico}><button className="ps-add" onClick={editar}>+ {l}</button></Det> : null);
  const linhas = (slim) => {
    const r = [], co = pick(u.company, u.workplace), edu = pick(u.education, u.school, u.university), nat = pick(u.hometown, u.birthplace), bd = pick(u.birthDate, u.birthday, u.dateOfBirth), web = pick(u.website, u.site);
    if (u.bazar && !slim) r.push(<Det key="v" ico="store">Vendedor{u.bazar.name ? <> em <b><a href={lojaHref} onClick={(e) => { e.preventDefault(); ir(lojaHref); }}>{u.bazar.name}</a></b></> : null}</Det>);
    if ((emprego || co) && !slim) r.push(<Det key="e" ico="box">{emprego || 'Trabalha'}{co ? <> em <b>{co}</b></> : null}</Det>);
    if (edu) r.push(<Det key="ed" ico="clipboard">Estudou em <b>{edu}</b></Det>);
    if (local) { if (!slim) r.push(<Det key="l" ico="pin">Vive em <b>{local}</b></Det>); } else r.push(<span key="al">{add('pin', 'Adicionar localização')}</span>);
    if (nat) r.push(<Det key="n" ico="home">Natural de <b>{nat}</b></Det>);
    if (bd) r.push(<Det key="b" ico="clock">Nasceu a <b>{dat(bd, { day: 'numeric', month: 'long', year: 'numeric' })}</b></Det>);
    if (web) { const href = /^https?:/i.test(web) ? web : 'https://' + web; r.push(<Det key="w" ico="link"><a href={href} target="_blank" rel="noopener noreferrer">{String(web).replace(/^https?:\/\//i, '')}</a></Det>); }
    if (u.createdAt) r.push(<Det key="c" ico="clock">No Sokofy desde <b>{dat(u.createdAt, { month: 'long', year: 'numeric' })}</b></Det>);
    return r;
  };

  const intro = linhas(true);
  const lista = (fr || []).filter((p) => !busca.trim() || `${p.name || ''} ${p.username || ''}`.toLowerCase().includes(busca.trim().toLowerCase()));
  const abas = [['posts', 'Publicações', 'grid'], ['about', 'Sobre', 'user'], ['friends', meu ? 'Amigos' : 'Em comum', 'users'], ['photos', 'Fotos', 'image']];

  let corpo;
  if (tab === 'about') {
    corpo = (
      <>
        <div className="ps-box"><h3>Visão geral{meu ? <button onClick={editar}>Editar</button> : null}</h3>{linhas(false)}</div>
        <div className="ps-box"><h3>Informação básica</h3>
          <Det ico="user"><b>{u.name}</b>{u.username ? <><br /><small style={{ color: 'var(--t3)' }}>@{u.username}</small></> : null}</Det>
          {u.bio ? <Det ico="clipboard">{u.bio}</Det> : add('clipboard', 'Adicionar apresentação')}
          <Det ico={u.bazar ? 'store' : 'users'}>Conta de <b>{papel(u)}</b>{u.bazar?.name ? <> · <a href={lojaHref} onClick={(e) => { e.preventDefault(); ir(lojaHref); }}>{u.bazar.name}</a></> : null}</Det>
          {verif ? <Det ico="check">Conta verificada</Det> : null}{u.isPremium ? <Det ico="star">Membro <b>Premium</b></Det> : null}
        </div>
        {meu && <div className="ps-box"><h3>Contacto <small style={{ font: '500 12px var(--f-body)', color: 'var(--t4)' }}>só tu vês</small></h3>{u.email ? <Det ico="envelope">{u.email}</Det> : null}{u.phone ? <Det ico="chat">{u.phone}</Det> : add('chat', 'Adicionar telefone')}</div>}
      </>
    );
  } else if (tab === 'friends') {
    corpo = fr === null && logado ? <div className="ps-box"><div className="skel" style={{ height: 120, borderRadius: 14 }} /></div> : (fr || []).length ? (
      <div className="ps-box"><h3>{meu ? 'Amigos' : 'Amigos em comum'} <small style={{ font: '600 13px var(--f-body)', color: 'var(--t3)' }}>{frTotal || fr.length}</small></h3>
        <input className="ps-frfind" type="search" placeholder="Procurar amigos" aria-label="Procurar amigos" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div id="ps-frlist">{lista.length ? lista.map((p) => <div key={p.id} className="ps-fr" role="link" tabIndex={0} onClick={() => ir(`/pessoa/${p.username || p.id}`)} onKeyDown={(e) => { if (e.key === 'Enter') ir(`/pessoa/${p.username || p.id}`); }}><Avatar nome={p.name} foto={p.avatarUrl} size={52} /><div style={{ minWidth: 0 }}><b>{p.name}</b>{p.username ? <small>@{p.username}</small> : null}</div></div>) : <p style={{ textAlign: 'center', color: 'var(--t3)', padding: '22px 0', fontSize: 14 }}>Ninguém encontrado.</p>}</div>
        {meu ? <button className="btn btn-ghost ps-btn-wide" onClick={() => ir('/amigos')}>Encontrar mais pessoas</button> : null}
      </div>
    ) : <div className="ps-box"><Vazio ico="users" h={meu ? 'Ainda sem amigos' : 'Sem amigos em comum'} p={meu ? 'Adicione pessoas para as ver aqui.' : 'Quando tiverem amigos em comum, aparecem aqui.'} />{meu ? <button className="btn btn-primary ps-btn-wide" onClick={() => ir('/amigos')}>Encontrar pessoas</button> : null}</div>;
  } else if (tab === 'photos') {
    corpo = fotos.length ? <div className="ps-photos">{fotos.map((x, i) => <button key={x + i} type="button" onClick={() => setFoto({ imgs: fotos.map((y) => cld(y, 1600)), i })} aria-label={`Abrir foto ${i + 1}`}><img loading="lazy" decoding="async" src={cld(x, 400)} alt="" /></button>)}</div>
      : <div className="ps-box"><Vazio ico="image" h={meu ? 'Ainda sem fotos' : 'Sem fotos'} p={meu ? 'As fotos que publicar aparecem aqui.' : 'Esta pessoa ainda não publicou fotos.'} /></div>;
  } else {
    corpo = (
      <>
        {meu && <div className="ps-box"><div className="ps-comp"><Avatar nome={u.name} foto={avatarUrl} size={40} /><button className="ps-comp-pill" onClick={() => ir('/anuncios/novo')}>Em que está a pensar, {primeiro}?</button></div>
          <div className="ps-comp-acts"><button onClick={() => ir('/anuncios/novo')}><Icone n="image" s={18} w={2} /> Foto</button><button onClick={() => ir('/reels/novo')}><Icone n="play" s={18} w={2} /> Reel</button><button onClick={() => ir('/historias/nova')}><Icone n="camera" s={18} w={2} /> História</button></div></div>}
        {intro.length ? <div className="ps-box"><h3>Intro{meu ? <button onClick={editar}>Editar</button> : null}</h3>{intro}</div> : null}
        {(fr || []).length ? <div className="ps-box"><h3>{meu ? 'Amigos' : 'Amigos em comum'}<button onClick={() => setTab('friends')}>Ver todos</button></h3>
          <div style={{ fontSize: 13, color: 'var(--t3)', margin: '-6px 0 10px' }}>{frTotal || fr.length} {meu ? (frTotal === 1 ? 'amigo' : 'amigos') : 'em comum'}</div>
          <div className="ps-fgrid">{fr.slice(0, 6).map((p) => <button key={p.id} onClick={() => ir(`/pessoa/${p.username || p.id}`)}><div className="ps-fav"><Avatar nome={p.name} foto={p.avatarUrl} size={110} /></div><small>{p.name}</small></button>)}</div>
          <button className="btn btn-ghost ps-btn-wide" onClick={() => setTab('friends')}>Ver todos os amigos</button></div> : null}
        {posts.length ? <div className="ps-list"><AnunciosLista lista={posts} autor={{ id: u.id, name: u.name, username: u.username, foto: avatarUrl }} /></div> : <div className="ps-box"><Vazio ico="edit" h={meu ? 'Ainda sem publicações' : 'Sem publicações'} p={meu ? 'O que publicar aparece aqui, no seu perfil pessoal.' : 'Esta pessoa ainda não publicou nada.'} /></div>}
      </>
    );
  }

  return (
    <>
    <TituloTopo nome={u.name} />
    <div className="pg-ps">
      <div className="pg-body ps" id="ps-root">
        <div className={`ps-cover${cover ? ' has-img' : ''}`} {...(meu ? { role: 'button', 'aria-label': 'Foto de capa', onClick: () => setPedido('capa') } : cover ? { role: 'button', 'aria-label': 'Foto de capa', onClick: () => setMenuF('capa') } : {})}>
          {cover ? <img src={cld(cover, 1200)} alt="" decoding="async" fetchPriority="high" onError={(e) => { e.currentTarget.parentNode.classList.remove('has-img'); e.currentTarget.remove(); }} /> : null}
          {meu ? <button type="button" className="cover-edit-btn" aria-label="Alterar foto de capa" onClick={(e) => { e.stopPropagation(); setPedido('capa'); }}><Icone n="camera" s={16} w={2} /><span>{cover ? 'Alterar capa' : 'Adicionar capa'}</span></button> : null}
        </div>
        <div className="ps-head">
          <div className="ps-av" role="button" aria-label="Foto de perfil" onClick={() => (meu ? setPedido('avatar') : avatarUrl && setMenuF('avatar'))}>
            <Avatar nome={u.name} foto={avatarUrl} size={120} />{verif ? <span className="ps-av-vf" aria-hidden="true"><Icone n="check" s={10} w={3} /></span> : null}
          </div>
          <div className="ps-name">{u.name}<SeloSoko id={u.id} />{verif ? <span className="ps-vf" title="Verificado"><Icone n="check" s={10} w={2.6} /></span> : null}</div>
          <div className="ps-handle">@{u.username || (u.email || '').split('@')[0] || 'utilizador'}</div>
          {(nFo !== null || nFr !== null) && <div className="ps-statline">
            {nFo !== null && <button type="button" onClick={() => setSeg(true)}><b>{curto(nFo)}</b> {Number(nFo) === 1 ? 'seguidor' : 'seguidores'}</button>}
            {nFo !== null && nFr !== null && <span aria-hidden="true">·</span>}
            {nFr !== null && <button type="button" onClick={() => setTab('friends')}><b>{curto(nFr)}</b> {Number(nFr) === 1 ? 'amigo' : 'amigos'}</button>}
          </div>}
          {u.bazar ? <Reputacao id={u.id} /> : null}
          {emprego ? <div className="ps-sub">{emprego}</div> : null}
          {local ? <div className="ps-where"><Icone n="pin" s={14} w={2} /><span>Vive em {local}</span></div> : null}
          {(u.bazar || u.isPremium) && <div className="ps-chips">{u.bazar ? <span className="ps-chip"><Icone n="store" s={12} w={2} />{u.bazar.name || 'Vendedor'}</span> : null}{u.isPremium ? <span className="ps-chip prem"><Icone n="star" s={13} w={2.2} />Premium</span> : null}</div>}
          {u.bio ? <div className="ps-bio">{u.bio}</div> : meu ? <button className="btn btn-ghost btn-sm u-mt-8" onClick={editar}>Adicionar apresentação</button> : null}
          <div className="ps-acts">{meu && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setASeguir(true)}>A seguir</button>}{!meu && <SeguirPessoa userId={u.id} className="btn-sm" aoMudar={setNSeg} />}{acts}</div>
          {logado && !meu ? <div style={{ marginTop: 8 }}><AccoesUtilizador userId={u.id} /></div> : null}
        </div>
        <div className="ps-tabs" role="tablist">
          {abas.map(([k, l, ic]) => <button key={k} className={`ps-tab${tab === k ? ' on' : ''}`} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Icone n={ic} s={15} w={1.9} /><span>{l}</span></button>)}
        </div>
        <div id="ps-body">{corpo}</div>
      </div>
      {meu && <Suspense fallback={null}><EdicaoPerfil pedido={pedido} pedir={setPedido} ver={(url) => setFoto({ imgs: [url], i: 0 })} /></Suspense>}
      {aSeguir && <ListaPessoas url={`/users/${encodeURIComponent(u.id)}/following`} titulo="Pessoas que segue" vazio="Ainda não segue ninguém." fechar={() => setASeguir(false)} />}
      {seg && <ListaPessoas url={`/users/${encodeURIComponent(u.id)}/followers`} titulo="Seguidores" vazio="Ainda sem seguidores." fechar={() => setSeg(false)} />}
      {menuF && <MenuFoto tipo={menuF} aoVer={() => setFoto({ imgs: [cld(menuF === 'capa' ? cover : avatarUrl, 1600)], i: 0 })} fechar={() => setMenuF('')} />}
      {foto && <Visor imagens={foto.imgs} inicio={foto.i} nome={u.name} fechar={() => setFoto(null)} />}
    </div>
    </>
  );
}
