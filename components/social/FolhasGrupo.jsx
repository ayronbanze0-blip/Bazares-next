'use client';
import ItemFolha from '@/components/ui/ItemFolha';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import Folha from '@/components/financeiro/Folha';
import { FolhaDenuncia } from './Moderacao';

const linha = { width: '100%', justifyContent: 'flex-start', marginBottom: 8 };
const texto = { whiteSpace: 'pre-line', overflowWrap: 'anywhere' };

// Menu do grupo e folhas encadeadas. Usa apenas endpoints que o backend já tem.
export default function FolhasGrupo({ inicio, g, slug, staff, admin, euId, fechar, aoMudar, abrir }) {
  const [v, setV] = useState(inicio), [aceito, setAceito] = useState(false), [busy, setBusy] = useState(false);
  const [n, setN] = useState(null);
  const url = `/groups/${encodeURIComponent(slug)}`;

  useEffect(() => {
    if (v !== 'painel' && v !== 'admins') return;
    const ler = (p, k) => request('GET', `${url}/${p}`, { params: { limit: 100 } }).then((r) => r?.data?.[k] || []).catch(() => null);
    Promise.all([ler('members', 'members'), staff ? ler('requests', 'requests') : [], staff ? ler('bans', 'bans') : []])
      .then(([m, p, b]) => setN({ m, p, b }));
  }, [v, url, staff]);

  const [lista, setLista] = useState(null), [meus, setMeus] = useState([]);
  const lerLista = () => request('GET', `${url}/${v === 'pendentes' ? 'pending' : 'products'}`).then((r) => setLista(r?.data?.[v === 'pendentes' ? 'posts' : 'products'] || [])).catch((e) => { setLista([]); avisar(e?.message || 'Não foi possível carregar.', 'err'); });
  useEffect(() => {
    if (v !== 'pendentes' && v !== 'produtos') return;
    setLista(null); lerLista();
    if (v === 'produtos' && g.isMember) request('GET', '/products/mine').then((r) => setMeus(r?.data?.products || [])).catch(() => setMeus([]));
  }, [v]);
  async function mudar(metodo, caminho, corpo) {
    setBusy(true);
    try { await request(metodo, `${url}${caminho}`, { body: corpo || {} }); if (v === 'painel') await aoMudar(); else { await lerLista(); if (v === 'pendentes') await aoMudar(); } }
    catch (e) { avisar(e?.message || 'Não foi possível concluir.', 'err'); }
    setBusy(false);
  }

  async function accao(caminho, ok) {
    setBusy(true);
    try { await request('POST', `${url}/${caminho}`, { body: {} }); avisar(ok, 'ok'); await aoMudar(); fechar(); }
    catch (e) { avisar(e?.message || 'Não foi possível concluir. Tente de novo.', 'err'); setBusy(false); }
  }
  const Item = ({ para, fazer, ico, texto: t, perigo, children }) => <ItemFolha ico={ico} titulo={children} texto={t} perigo={perigo} onClick={fazer || (() => setV(para))} />;

  if (v === 'denunciar') return <FolhaDenuncia tipo="COMMUNITY" id={g.id} fechar={fechar} />;

  if (v === 'entrar') return (
    <Folha titulo={`Entrar em ${g.name}`} sub={g.joinApproval ? 'Um administrador analisa o pedido' : 'Entrada imediata'} fechar={fechar}
      rodape={<button type="button" className="btn btn-primary" style={{ width: '100%' }} disabled={busy || (!!g.rules && !aceito)} onClick={() => accao('join', g.joinApproval ? 'Pedido enviado.' : 'Entrou no grupo.')}>{g.joinApproval ? 'Pedir para entrar' : 'Entrar no grupo'}</button>}>
      {g.rules ? <><p style={texto}>{g.rules}</p><label><input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} /> Aceito as regras do grupo</label></> : <p>{g.description || 'Este grupo não definiu regras.'}</p>}
    </Folha>
  );

  if (v === 'sair') return (
    <Folha titulo="Sair do grupo" fechar={fechar} rodape={<button type="button" className="btn btn-primary" style={{ width: '100%' }} disabled={busy} onClick={() => accao('leave', 'Saiu do grupo.')}>Sair do grupo</button>}>
      <p>Deixa de poder publicar em {g.name}. {g.joinApproval ? 'Para voltar, precisa de nova aprovação.' : 'Pode voltar a entrar quando quiser.'}</p>
    </Folha>
  );

  if (v === 'pendentes') return (
    <Folha titulo="Publicações pendentes" fechar={fechar}>
      {!lista ? <p aria-busy="true">A carregar…</p> : !lista.length ? <p>Não há publicações à espera.</p> : lista.map((p) => (
        <div key={p.id} className="card" style={{ padding: 12, marginBottom: 8 }}>
          <b>{p.author?.name || 'Membro'}</b><p style={texto}>{p.text}</p>
          {p.images.map((i) => <img key={i.url} src={i.url} alt="" style={{ width: 80, height: 80, objectFit: 'cover', marginRight: 4 }} />)}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => mudar('POST', `/pending/${p.id}/approve`)}>Aprovar</button>
            <button type="button" className="btn btn-soft btn-sm" disabled={busy} onClick={() => mudar('POST', `/pending/${p.id}/decline`)}>Recusar</button>
          </div>
        </div>
      ))}
    </Folha>
  );

  if (v === 'produtos') return (
    <Folha titulo="Produtos do grupo" fechar={fechar}>
      {!lista ? <p aria-busy="true">A carregar…</p> : !lista.length ? <p>Ainda não há produtos partilhados.</p> : lista.map((p) => (
        <div key={p.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <a href={`/produtos/${p.slug || p.id}`} style={{ flex: 1 }}><b>{p.name}</b> <span className="u-caption">{p.price} MT</span></a>
          {(staff || p.sellerId === euId) && <button type="button" className="btn btn-soft btn-sm" disabled={busy} onClick={() => mudar('DELETE', `/products/${p.id}`)}>Retirar</button>}
        </div>
      ))}
      {meus.filter((m) => !lista?.some((p) => p.id === m.id)).map((m) => <button key={m.id} type="button" className="btn btn-soft" style={linha} disabled={busy} onClick={() => mudar('POST', `/products/${m.id}`)}>Partilhar {m.name}</button>)}
    </Folha>
  );

  if (v === 'regras') return <Folha titulo="Regras do grupo" fechar={fechar}><p style={texto}>{g.rules || 'Este grupo ainda não definiu regras.'}</p></Folha>;

  if (v === 'admins') {
    const lista = (n?.m || []).filter((m) => ['ADMIN', 'MODERATOR'].includes(m.role));
    return (
      <Folha titulo="Administradores e moderadores" fechar={fechar}>
        {!n ? <p aria-busy="true">A carregar…</p> : !n.m ? <p>Não foi possível carregar a lista.</p> : lista.map((m) => <p key={m.id || m.userId || m.user?.id}><b>{m.user?.name || m.name}</b> <span className="u-caption">{m.role === 'ADMIN' ? 'Administrador' : 'Moderador'}</span></p>)}
      </Folha>
    );
  }

  if (v === 'painel') {
    const conta = (l) => (!n ? '…' : !l ? '—' : l.length >= 100 ? '100+' : l.length);
    return (
      <Folha titulo="Painel do grupo" sub={g.name} fechar={fechar}>
        <div className="fbg-stats">
          <div><b>{g.memberCount ?? conta(n?.m)}</b><span>Membros</span></div>
          <div><b>{conta(n?.p)}</b><span>Pedidos</span></div>
          <div><b>{conta(n?.b)}</b><span>Bloqueados</span></div>
        </div>
        <Item para="pendentes" ico="clipboard" texto="Aprovar ou recusar">Publicações pendentes</Item>
        {admin && <label style={{ display: 'block', margin: '8px 0' }}><input type="checkbox" disabled={busy} checked={!!g.requirePostApproval} onChange={(e) => mudar('PUT', '', { requirePostApproval: e.target.checked })} /> Aprovar publicações antes de aparecerem</label>}
        <Item fazer={() => { fechar(); abrir.membros(); }} ico="users" texto="Funções, entradas e bloqueios">Gerir membros, pedidos e bloqueios</Item>
        <Item fazer={() => { fechar(); abrir.convidar(); }} ico="plus" texto="Partilhar o grupo">Convidar membros</Item>
        {admin && <Item fazer={() => { fechar(); abrir.editar(); }} ico="tools" texto="Nome, capa e regras">Editar informações</Item>}
      </Folha>
    );
  }

  return (
    <Folha titulo={g.name} fechar={fechar}>
      {staff && <Item para="painel" ico="settings" texto="Pedidos, membros e aprovação">Painel administrativo</Item>}
      <Item para="produtos" ico="box" texto="Partilhados pelos membros">Produtos</Item>
      <Item para="admins" ico="users" texto="Quem gere o grupo">Administradores</Item>
      <Item para="regras" ico="lock" texto="O que é permitido">Regras</Item>
      {g.isMember && <Item fazer={() => { fechar(); abrir.convidar(); }} ico="plus" texto="Partilhar o grupo">Convidar membro</Item>}
      <Item para="denunciar" ico="bell" texto="Avisar a moderação" perigo>Denunciar grupo</Item>
      {g.isMember && <Item para="sair" ico="close" texto="Deixa de poder publicar" perigo>Sair do grupo</Item>}
    </Folha>
  );
}
