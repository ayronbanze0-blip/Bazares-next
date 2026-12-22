'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useRequest } from '@/lib/useRequest';
import { cld, timeAgo } from '@/lib/format';
import { SkLista } from '@/components/Skeleton';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import { MAX_FIXADAS, definirPref, lerPrefs, prever } from '@/lib/chat-prefs';
import { avisar } from '@/lib/avisos';
import Camada from '@/components/ui/Camada';

export default function Conversas() {
  const { dados, erro, carregando } = useRequest('/chat', { poll: 15000, select: (d) => d?.chats || d?.conversations || (Array.isArray(d) ? d : []) });
  const { user } = useSession();
  const router = useRouter();
  const [bot, setBot] = useState(false);
  async function falarComBot() {
    if (bot) return;
    setBot(true);
    try { const c = (await request('GET', '/chat/bazarbot'))?.data?.chat; if (!c?.id) avisar('BazarBot indisponível de momento.', 'warn'); else router.push(`/conversas/${encodeURIComponent(c.id)}`); }
    catch (e) { avisar(e?.message || 'BazarBot indisponível de momento.', 'warn'); }
    setBot(false);
  }
  const [prefs, setPrefs] = useState({}), [filtro, setFiltro] = useState('all'), [menu, setMenu] = useState(null), [q, setQ] = useState('');
  const press = useRef(null);
  useEffect(() => { if (user?.id) setPrefs(lerPrefs(user.id)); }, [user?.id]);
  const l = dados;
  const [online, setOnline] = useState({});
  const ids = (l || []).map((c) => (c.other || c.user || c.participant || {}).id).filter(Boolean).join(',');
  useEffect(() => {
    if (!ids) return;
    let vivo = true;
    const ler = () => request('GET', '/users/presence', { params: { ids } }).then((r) => vivo && setOnline(r?.data?.online || {})).catch(() => {});
    ler(); const t = setInterval(() => { if (!document.hidden) ler(); }, 30000);
    return () => { vivo = false; clearInterval(t); };
  }, [ids]);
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
  const nomeDe = (c) => ((c.other || c.user || c.participant || {}).name || c.title || '').toLowerCase();
  const todas = l || [], nArq = todas.filter((c) => (prefs[c.id] || {}).arch).length;
  let vis = q.trim() ? todas.filter((c) => nomeDe(c).includes(q.trim().toLowerCase())) : todas;
  if (filtro === 'unread') vis = vis.filter((c) => nao(c) || (prefs[c.id] || {}).unread);
  else if (filtro === 'groups') vis = vis.filter((c) => c.isGroup);
  vis = filtro === 'arch' ? vis.filter((c) => (prefs[c.id] || {}).arch) : vis.filter((c) => !(prefs[c.id] || {}).arch);
  vis = vis.slice().sort((a, b) => ((prefs[b.id] || {}).pin ? 1 : 0) - ((prefs[a.id] || {}).pin ? 1 : 0));
  if (carregando && !l) return <SkLista />;
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {todas.length > 0 && <>
        <div className="chat-search"><input className="input" type="search" aria-label="Procurar conversas" placeholder="Pesquisar conversas..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="chat-filter-tabs" role="tablist">{[['all', 'Tudo'], ['unread', 'Não lidas'], ...(todas.some((c) => c.isGroup) ? [['groups', 'Grupos']] : [])].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={filtro === k} className={`chat-filter-tab ${filtro === k ? 'on' : ''}`} onClick={() => setFiltro(k)}>{t}</button>)}</div>
        {filtro === 'arch' ? <button type="button" className="chat-filter-tab on" onClick={() => setFiltro('all')}>← Voltar</button>
          : nArq > 0 && <button type="button" className="chat-filter-tab chat-arch-trigger" onClick={() => setFiltro('arch')}>Arquivadas ({nArq})</button>}
      </>}
      <div className="chat-list-inner">
      {!todas.length ? <div className="chat-empty-list"><h3>Sem conversas</h3><p>Fale com um vendedor a partir da página da loja.</p></div>
        : !vis.length ? <div className="chat-empty-list"><h3>{q ? 'Sem resultados' : filtro === 'arch' ? 'Sem conversas arquivadas' : filtro === 'unread' ? 'Sem conversas por ler' : filtro === 'groups' ? 'Ainda sem grupos' : 'Sem conversas'}</h3></div> : vis.map((c) => {
            const o = c.other || c.user || c.participant || {};
            const u = c.lastMessage || {}, pf = prefs[c.id] || {}, porLer = nao(c) || !!pf.unread;
            return (
              <div key={c.id} className={`ci${pf.mute ? ' ci-muted' : ''}`} style={{ position: 'relative' }}>
              <Link href={`/conversas/${c.id}`} className="ci-link" style={{ opacity: pf.mute ? 0.65 : 1, paddingRight: 38 }}
                onContextMenu={(e) => { e.preventDefault(); setMenu(c); }} onTouchStart={() => { clearTimeout(press.current); press.current = setTimeout(() => setMenu(c), 450); }} onTouchEnd={() => clearTimeout(press.current)} onTouchMove={() => clearTimeout(press.current)}>
                <span className="ci-avatar">{o.avatarUrl ? <img loading="lazy" decoding="async" src={cld(o.avatarUrl, 96)} alt="" width="42" height="42" /> : <span aria-hidden="true">{(o.name || c.title || '?').charAt(0).toUpperCase()}</span>}{online[o.id] && <i className="ci-online" aria-label="Online" />}</span>
                <span className="ci-body"><span className="ci-top"><b className="ci-name">{o.name || c.title || 'Conversa'}</b><span className="ci-time">{u.createdAt ? timeAgo(u.createdAt) : ''}</span></span><span className={`ci-preview${porLer ? ' unread' : ''}`}>{u.text ? prever(u.text) : 'Comece uma conversa'}</span></span>
                {(pf.pin || pf.mute) && <span className="ci-flags" aria-label={[pf.pin && 'Fixada', pf.mute && 'Silenciada'].filter(Boolean).join(', ')}>{pf.pin && <Icone n="pin" s={12} w={2} />}{pf.mute && <Icone n="volumeOff" s={12} w={2} />}</span>}
                {c.unread > 0 ? <span className="ci-badge">{c.unread}</span> : pf.unread ? <span className="ci-badge" aria-label="Marcada como não lida">●</span> : null}
              </Link>
              <button type="button" aria-label="Opções da conversa" onClick={() => setMenu(c)} style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, padding: 8, color: 'var(--t4)', cursor: 'pointer' }}><Icone n="more" s={16} w={2.4} /></button>
            </div>
            );
          })}
      </div>
      <button type="button" className="chat-bot-fab" onClick={falarComBot} disabled={bot} aria-label={bot ? 'A abrir o BazarBot' : 'Falar com o BazarBot'} title="Falar com o BazarBot"><Icone n="sparkle" s={22} w={2} /></button>
      {menu && (() => { const p = prefs[menu.id] || {}, un = nao(menu) || p.unread; return (
        <Camada variante="sheet" titulo={(menu.other || menu.user || menu.participant || {}).name || menu.title || 'Conversa'} fechar={() => setMenu(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'pin')}><Icone n="pin" s={19} w={1.8} /> {p.pin ? 'Desafixar' : 'Fixar no topo'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'mute')}><Icone n={p.mute ? 'volumeOn' : 'volumeOff'} s={19} w={1.8} /> {p.mute ? 'Reactivar sons' : 'Silenciar'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'arch')}><Icone n="folder" s={19} w={1.8} /> {p.arch ? 'Desarquivar' : 'Arquivar'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => alternar(menu, 'unread')}><Icone n="eye" s={19} w={1.8} /> {un ? 'Marcar como lida' : 'Marcar como não lida'}</button>
          </div></Camada>); })()}
    </>
  );
}
