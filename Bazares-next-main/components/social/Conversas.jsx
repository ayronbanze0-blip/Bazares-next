'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useRequest } from '@/lib/useRequest';
import { ChatAvatar, fmtChatTime, outroDe } from './chat-ui';
import { abrirMenuPagina } from '@/lib/menu-pagina';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import { MAX_FIXADAS, definirPref, lerPrefs, prever } from '@/lib/chat-prefs';
import { avisar } from '@/lib/avisos';
import { haptico } from '@/lib/haptico';
import Camada from '@/components/ui/Camada';

const Pontos = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="12" cy="19" r="1.9" /></svg>;

export default function Conversas({ ativo = null }) {
  const { dados, erro, carregando } = useRequest('/chat', { poll: 15000, select: (d) => d?.chats || d?.conversations || (Array.isArray(d) ? d : []) });
  const { user } = useSession();
  const [prefs, setPrefs] = useState({}), [filtro, setFiltro] = useState('all'), [menu, setMenu] = useState(null), [q, setQ] = useState('');
  const press = useRef(null), desl = useRef(null), deslizou = useRef(0);
  useEffect(() => { if (user?.id) setPrefs(lerPrefs(user.id)); }, [user?.id]);
  const l = dados;
  const [online, setOnline] = useState({});
  const ids = (l || []).map((c) => (outroDe(c, user?.id) || {}).id).filter(Boolean).join(',');
  useEffect(() => {
    if (!ids) return;
    let vivo = true;
    const ler = () => request('GET', '/users/presence', { params: { ids } }).then((r) => vivo && setOnline(r?.data?.online || {})).catch(() => {});
    ler(); const t = setInterval(() => { if (!document.hidden) ler(); }, 30000);
    return () => { vivo = false; clearInterval(t); };
  }, [ids]);
  // Abrir uma conversa tira-lhe a marca "não lida" (como o openChat do vanilla).
  useEffect(() => { if (ativo && user?.id && (prefs[ativo] || {}).unread) setPrefs(definirPref(user.id, ativo, { unread: false })); }, [ativo, user?.id, prefs]);
  const nao = (c) => (c.unread ?? c.unreadCount ?? 0) > 0;
  function alternar(c, k) {
    const p = prefs[c.id] || {};
    if (k === 'unread') setPrefs(definirPref(user?.id, c.id, { unread: !(nao(c) || p.unread) }));
    else if (k === 'pin') {
      if (!p.pin && Object.values(prefs).filter((x) => x.pin).length >= MAX_FIXADAS) return avisar(`Pode fixar até ${MAX_FIXADAS} conversas.`, 'err');
      setPrefs(definirPref(user?.id, c.id, { pin: !p.pin }));
    } else setPrefs(definirPref(user?.id, c.id, { [k]: !p[k] }));
    setMenu(null);
  }
  const nomeDe = (c) => ((outroDe(c, user?.id) || {}).name || c.title || '').toLowerCase();
  const todas = l || [], nArq = todas.filter((c) => (prefs[c.id] || {}).arch).length;
  let vis = q.trim() ? todas.filter((c) => nomeDe(c).includes(q.trim().toLowerCase())) : todas;
  if (filtro === 'unread') vis = vis.filter((c) => nao(c) || (prefs[c.id] || {}).unread);
  else if (filtro === 'groups') vis = vis.filter((c) => c.isGroup);
  vis = filtro === 'arch' ? vis.filter((c) => (prefs[c.id] || {}).arch) : vis.filter((c) => !(prefs[c.id] || {}).arch);
  vis = vis.slice().sort((a, b) => ((prefs[b.id] || {}).pin ? 1 : 0) - ((prefs[a.id] || {}).pin ? 1 : 0));
  const totalNao = todas.reduce((n, c) => n + (c.unread ?? c.unreadCount ?? 0), 0);
  const nomeVazio = q ? 'Sem resultados' : filtro === 'arch' ? 'Sem conversas arquivadas' : filtro === 'unread' ? 'Sem conversas por ler' : filtro === 'groups' ? 'Ainda sem grupos' : 'Sem conversas';
  const aoPressionar = (c) => ({ onContextMenu: (e) => { e.preventDefault(); setMenu(c); }, onTouchStart: () => { clearTimeout(press.current); press.current = setTimeout(() => setMenu(c), 450); }, onTouchEnd: () => clearTimeout(press.current), onTouchMove: () => clearTimeout(press.current) });
  // WhatsApp: para a esquerda arquiva (com Anular); para a direita marca lida / não lida. Premir abre o menu.
  const gestosConversa = (c) => {
    const base = aoPressionar(c);
    const fim = (e) => {
      base.onTouchEnd();
      const a = desl.current; desl.current = null; if (!a || a.modo !== 'lado') return;
      a.el.style.transition = 'transform .18s ease'; a.el.style.transform = '';
      deslizou.current = Date.now();
      if (e.type !== 'touchend' || Math.abs(a.dx) < 80) return;
      haptico();
      if (a.dx < 0) {
        const antes = !!(prefs[c.id] || {}).arch;
        setPrefs(definirPref(user?.id, c.id, { arch: !antes }));
        avisar(antes ? 'Conversa desarquivada.' : 'Conversa arquivada.', 'info', 5000, { acao: { rotulo: 'Anular', aoClicar: () => setPrefs(definirPref(user?.id, c.id, { arch: antes })) } });
      } else alternar(c, 'unread');
    };
    return {
      onContextMenu: base.onContextMenu,
      onTouchStart: (e) => { base.onTouchStart(); const t = e.touches[0]; desl.current = { x: t.clientX, y: t.clientY, dx: 0, modo: '', el: e.currentTarget }; },
      onTouchMove: (e) => {
        const a = desl.current; if (!a) return;
        const dx = e.touches[0].clientX - a.x, dy = e.touches[0].clientY - a.y;
        if (!a.modo) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; base.onTouchMove(); a.modo = Math.abs(dx) > Math.abs(dy) * 1.3 && a.x > 22 ? 'lado' : 'scroll'; }
        if (a.modo !== 'lado') return;
        a.dx = dx; a.el.style.transition = 'none'; a.el.style.transform = `translateX(${Math.max(-110, Math.min(110, dx))}px)`;
      },
      onTouchEnd: fim, onTouchCancel: fim,
      onClick: (e) => { if (Date.now() - deslizou.current < 500) e.preventDefault(); },
    };
  };
  return (
    <>
      <div className="chat-sidebar-hd">
        <h3><Icone n="chat" s={18} w={2} /> Conversas</h3>
        <span id="chat-unread-total" style={{ fontSize: 12, color: 'var(--t4)' }}>{totalNao > 0 ? `${totalNao} não lida${totalNao > 1 ? 's' : ''}` : ''}</span>
        <button type="button" className="btn-icon" style={{ marginLeft: 'auto' }} onClick={abrirMenuPagina} aria-label="Mais opções"><Pontos /></button>
      </div>
      <div className="chat-search u-relative">
        <span style={{ position: 'absolute', left: 26, top: '50%', transform: 'translateY(-50%)', color: 'var(--t4)', display: 'flex' }}><Icone n="search" s={18} w={2} /></span>
        <input id="chat-search-inp" type="search" aria-label="Procurar conversas" placeholder="Pesquisar conversas..." style={{ paddingLeft: 40 }} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="chat-filter-tabs" id="chat-filter-tabs" role="tablist">
        {[['all', 'Tudo'], ['unread', 'Não lidas'], ['groups', 'Grupos']].map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={filtro === k} className={`chat-filter-tab${filtro === k ? ' on' : ''}`} data-filter={k} onClick={() => setFiltro(k)}>{t}{k === 'unread' && totalNao > 0 && <span className="cft-count"> {totalNao}</span>}</button>
        ))}
      </div>
      <div className="chat-list-inner" id="chat-list">
        {erro && <p className="alert a-err" role="alert" style={{ margin: 12 }}>{erro}</p>}
        {carregando && !l && <div style={{ textAlign: 'center', padding: 30 }}><span className="spinner spinner-dark" role="status" aria-label="A carregar" /></div>}
        {filtro === 'arch' ? <div className="ci ci-arch-row" role="button" tabIndex={0} onClick={() => setFiltro('all')} onKeyDown={(e) => e.key === 'Enter' && setFiltro('all')}><div className="ci-body"><div className="ci-name">← Voltar às conversas</div></div></div>
          : nArq > 0 && <div className="ci ci-arch-row" role="button" tabIndex={0} onClick={() => setFiltro('arch')} onKeyDown={(e) => e.key === 'Enter' && setFiltro('arch')}><div className="ci-body"><div className="ci-name">Arquivadas ({nArq})</div></div></div>}
        {(l || !carregando) && !vis.length && <div className="empty" style={{ padding: 40 }}><div className="empty-ico"><Icone n="chat" s={36} w={2} /></div><h3>{nomeVazio}</h3>{!todas.length && !q && <p>Fale com um vendedor a partir da página da loja.</p>}</div>}
        {vis.map((c) => {
          const o = outroDe(c, user?.id) || {};
          const u = c.lastMessage || {}, pf = prefs[c.id] || {}, nUn = c.unread ?? c.unreadCount ?? 0, porLer = nUn > 0 || !!pf.unread;
          const previa = u.text ? (u.senderId === user?.id ? `Você: ${prever(u.text)}` : prever(u.text)) : 'Sem mensagens';
          return (
            <Link key={c.id} id={`ci-${c.id}`} href={`/conversas/${c.id}`} className={`ci${ativo === c.id ? ' active' : ''}${pf.mute ? ' ci-muted' : ''}`} {...gestosConversa(c)}>
              <div className="ci-avatar">
                <ChatAvatar nome={o.name || c.title || '?'} size={42} foto={o.avatarUrl} />
                <span className={`online-dot${online[o.id] ? ' is-online' : ''}`} data-online-user={o.id || ''} role={online[o.id] ? 'img' : undefined} aria-label={online[o.id] ? 'Online' : undefined} />
              </div>
              <div className="ci-body">
                <div className="ci-top">
                  <div className="ci-name">{o.name || c.title || 'Utilizador'}</div>
                  <div className="ci-time">{u.createdAt ? fmtChatTime(u.createdAt) : ''}{(pf.pin || pf.mute) && <span className="ci-flags" aria-label={[pf.pin && 'Fixada', pf.mute && 'Silenciada'].filter(Boolean).join(', ')}>{pf.pin && <Icone n="pin" s={12} w={2} />}{pf.mute && <Icone n="volumeOff" s={12} w={2} />}</span>}</div>
                </div>
                <div className={`ci-preview${porLer ? ' unread' : ''}`}>{previa}</div>
              </div>
              {porLer && <div className="ci-badge" aria-label={nUn > 0 ? `${nUn} por ler` : 'Marcada como não lida'}>{nUn > 0 ? nUn : '\u00a0'}</div>}
              <button type="button" className="ci-more" aria-label="Opções da conversa" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenu(c); }}><Icone n="more" s={16} w={2.4} /></button>
            </Link>
          );
        })}
      </div>
      {menu && (() => { const p = prefs[menu.id] || {}, un = nao(menu) || p.unread; return (
        <Camada variante="sheet" titulo={(outroDe(menu, user?.id) || {}).name || menu.title || 'Conversa'} fechar={() => setMenu(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'pin')}><Icone n="pin" s={19} w={1.8} /> {p.pin ? 'Desafixar' : 'Fixar no topo'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'mute')}><Icone n={p.mute ? 'volumeOn' : 'volumeOff'} s={19} w={1.8} /> {p.mute ? 'Reactivar sons' : 'Silenciar'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'arch')}><Icone n="folder" s={19} w={1.8} /> {p.arch ? 'Desarquivar' : 'Arquivar'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'unread')}><Icone n="eye" s={19} w={1.8} /> {un ? 'Marcar como lida' : 'Marcar como não lida'}</button>
          </div></Camada>); })()}
    </>
  );
}
