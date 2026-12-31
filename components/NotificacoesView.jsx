'use client';
import Folha from '@/components/financeiro/Folha';
import PrefsNotificacoes from '@/components/auth/PrefsNotificacoes';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icone from '@/components/Icone';
import { abrirMenuPagina, registarMenuPagina } from '@/lib/menu-pagina';
import { request } from '@/lib/api';
import { destino, grupo, lida } from '@/lib/notificacoes';
import { MODULOS, moduloDe } from '@/lib/notificacoes-modulos';
import NotifLead from '@/components/NotifLead';
import { timeAgo } from '@/lib/format';
import { useTempoReal } from '@/lib/realtime';


export default function NotificacoesView() {
  const [prefs, setPrefs] = useState(false);
  const router = useRouter();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [soNovas, setSoNovas] = useState(false);
  const carregar = useCallback(async () => {
    try { setLista((await request('GET', '/notifications', { params: { limit: 100 }, offline: true }))?.data?.notifications || []); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar as notificações.'); setLista([]); }
  }, []);
  // Tempo real: evento 'notification' por WebSocket (se NEXT_PUBLIC_WS_URL existir) actualiza logo; sem socket, polling de 30 s com o separador visível.
  const { ligado } = useTempoReal((ev) => { if (ev.type === 'notification') carregar(); });
  useEffect(() => { carregar(); const t = setInterval(() => { if (!document.hidden) carregar(); }, ligado ? 120000 : 30000); return () => clearInterval(t); }, [carregar, ligado]);

  async function abrir(n) {
    const d = destino(n);
    if (!lida(n)) { setLista((l) => l.map((x) => (x.id === n.id ? { ...x, read: true, isRead: true } : x))); try { await request('PATCH', `/notifications/${encodeURIComponent(n.id)}/read`); } catch {} }
    if (d) router.push(d);
  }
  async function apagar(n) { setLista((l) => l.filter((x) => x.id !== n.id)); try { await request('DELETE', `/notifications/${encodeURIComponent(n.id)}`); } catch { carregar(); } }
  async function todas() { setLista((l) => l.map((x) => ({ ...x, read: true, isRead: true }))); try { await request('PATCH', '/notifications/read-all'); } catch { carregar(); } }

  // Acções do menu ⋮ (PageMenu.register do notifications.html). `todas` é lida por referência para estar sempre actual.
  const marcarTodas = useRef(null); marcarTodas.current = todas;
  useEffect(() => registarMenuPagina(() => [
    { ico: 'check', label: 'Marcar todas como lidas', run: () => marcarTodas.current?.() },
    { ico: 'eye', label: 'Mostrar só as não lidas', run: () => setSoNovas(true) },
  ]), []);
  const [modulo, setModulo] = useState('');
  if (lista === null) return <div className="empty" aria-busy="true">A carregar…</div>;
  const novas = lista.filter((n) => !lida(n)).length;
  const grupos = [];
  const presentes = MODULOS.filter(([k]) => lista.some((n) => moduloDe(destino(n)) === k));
  const activo = presentes.some(([k]) => k === modulo) ? modulo : '';
  lista.filter((n) => (!soNovas || !lida(n)) && (!activo || moduloDe(destino(n)) === activo)).forEach((n) => { const g = grupo(n.createdAt); let o = grupos.find((x) => x.g === g); if (!o) grupos.push((o = { g, l: [] })); o.l.push(n); });
  return (
    <>
      <div className="np-header">
        <button type="button" className="np-header-btn" onClick={() => router.back()} aria-label="Voltar"><Icone n="arrowLeft" s={18} w={2} /></button>
        <h1>Notificações</h1>
        <button type="button" className="np-header-btn" onClick={todas} disabled={!novas} aria-label="Marcar todas como lidas"><Icone n="check" s={16} w={2.4} /></button>
        <button type="button" className="np-header-btn" onClick={abrirMenuPagina} aria-label="Mais opções"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="12" cy="19" r="1.9" /></svg></button>
      </div>
      <div className="sh-row" id="np-desktop-title" style={{ alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>Notificações</h1><button type="button" className="btn btn-soft btn-sm" onClick={() => setPrefs(true)}>Preferências</button>{prefs && <Folha titulo="Preferências de notificações" fechar={() => setPrefs(false)}><PrefsNotificacoes /></Folha>}
        {novas > 0 && <button type="button" className="btn btn-ghost btn-xs" onClick={todas}>Marcar todas como lidas</button>}
      </div>
      <div className="np-filters" role="group" aria-label="Filtrar notificações">
        {[[false, 'Todas'], [true, 'Não lidas']].map(([val, t]) => <button type="button" key={t} className={`btn btn-xs ${soNovas === val ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={soNovas === val} onClick={() => setSoNovas(val)}>{t}</button>)}
      </div>
      {presentes.length > 0 && <div className="np-filters" role="group" aria-label="Filtrar por módulo" style={{ overflowX: 'auto' }}>
        {[['', 'Tudo'], ...presentes].map(([k, t]) => <button type="button" key={k} className={`btn btn-xs ${activo === k ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={activo === k} onClick={() => setModulo(k)}>{t}</button>)}
      </div>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <div id="np-list" className="np-list" aria-live="polite">
        {!grupos.length ? <div className="empty"><div className="empty-ico"><Icone n="bell" s={24} w={2} /></div><h3>{soNovas ? 'Sem notificações por ler' : 'Ainda sem notificações'}</h3><p>Alertas de pedidos, mensagens e seguidores aparecerão aqui.</p><a className="btn btn-primary" href="/produtos">Explorar produtos</a></div> : grupos.map(({ g, l }) => (
          <section key={g}>
            <div className="ni-group" role="heading" aria-level="2">{g}</div>
            {l.map((n) => (
              <div key={n.id} className={`ni${lida(n) ? '' : ' unread'}`}>
                <div className={`ni-main${destino(n) ? ' is-link' : ''}`} role="button" tabIndex={0} onClick={() => abrir(n)} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(n); } }}>
                  <div className="ni-ico ni-ico--lead"><NotifLead n={n} /></div>
                  <div className="u-flex1-min0">
                    <div className="ni-title">{n.title}</div>
                    <div className="ni-msg">{n.message}</div>
                    <div className="ni-time">{timeAgo(n.createdAt)}</div>
                  </div>
                  {!lida(n) && <span className="ni-dot" role="img" aria-label="Não lida" />}
                </div>
                <button type="button" className="btn-icon btn-xs" onClick={() => apagar(n)} aria-label={`Apagar notificação: ${n.title}`}><Icone n="trash" s={17} w={2} /></button>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
